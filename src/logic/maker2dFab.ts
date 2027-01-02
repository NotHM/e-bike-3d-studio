import type * as MakerJsTypes from 'makerjs';
import { BIKE_FRAME_SPECS, type BikeFrameGeometrySpec } from './frameGeometry';
import { extractStructuralStrainHotspots } from './engineeringAnalysis';
import type { BikeModelId, FrameStructuralReport } from '../types/studio';

export type Maker2dPartKind = 'dropouts' | 'jig' | 'gussets' | 'led_rings' | 'sheet';

export interface Maker2dExportOptions {
  /** Which 2D flat pack part(s) to generate (default: 'sheet' = all parts nested cleanly) */
  part?: Maker2dPartKind;
  /** Laser / plasma / waterjet kerf width in mm (0 = nominal geometry; typical CO2/fiber laser = 0.15 mm) */
  kerfMm?: number;
  /** CNC router endmill diameter in mm for automatic inside-corner dogbone reliefs on jig slots (default: 3.175 mm = 1/8") */
  cncBitDiaMm?: number;
  /** Plate thickness in mm referenced in the companion OpenSCAD 2.5D linear_extrude wrapper (default: 6 mm) */
  plateThicknessMm?: number;
  /** Optional target sheet width in mm for shelf nesting (default: 600 mm) */
  sheetWidthMm?: number;
  /** Optional live DSM structural report to add targeted reinforcement gussets for overloaded joints */
  structuralReport?: FrameStructuralReport | null;
}

export interface Maker2dPartSummary {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
  materialHint: string;
  thicknessMm: number;
}

export interface Maker2dFabResult {
  modelId: Exclude<BikeModelId, 'wheel_00'>;
  part: Maker2dPartKind;
  units: 'mm';
  kerfMm: number;
  cncBitDiaMm: number;
  dxf: string;
  svg: string;
  scad25dWrapper: string;
  parts: Maker2dPartSummary[];
  boundingMm: { width: number; height: number };
  sheetUtilizationPct: number;
}

type MakerModule = typeof MakerJsTypes;

let cachedMaker: MakerModule | null = null;

/**
 * Dynamically lazy-loads `makerjs` on demand so the initial 3D studio bundle stays 0 KB heavier.
 */
async function loadMakerJs(): Promise<MakerModule> {
  if (cachedMaker) return cachedMaker;
  const raw = (await import('makerjs')) as unknown as MakerModule & { default?: MakerModule };
  cachedMaker = raw.default ?? raw;
  return cachedMaker;
}

function setLayerDeep(model: MakerJsTypes.IModel, layer: string): MakerJsTypes.IModel {
  model.layer = layer;
  if (model.paths) {
    for (const p of Object.values(model.paths)) {
      if (p) p.layer = layer;
    }
  }
  if (model.models) {
    for (const child of Object.values(model.models)) {
      if (child) setLayerDeep(child, layer);
    }
  }
  return model;
}

function normalizeToOrigin(m: MakerModule, model: MakerJsTypes.IModel): MakerJsTypes.IModel {
  const ext = m.measure.modelExtents(model);
  if (ext && Number.isFinite(ext.low[0]) && Number.isFinite(ext.low[1])) {
    m.model.move(model, [-ext.low[0], -ext.low[1]]);
  }
  return model;
}

function applyOuterKerf(
  m: MakerModule,
  outerModel: MakerJsTypes.IModel,
  kerfMm: number
): MakerJsTypes.IModel {
  if (kerfMm <= 0.001) return outerModel;
  try {
    // 4th arg `inside = false` expands OUTWARD by +kerf/2 per side so laser/plasma burn lands on exact nominal dimensions
    const expanded = m.model.outline(outerModel, kerfMm * 0.5, 0, false);
    if (expanded && (expanded.models || expanded.paths)) {
      return expanded;
    }
  } catch {
    // Fallback to nominal geometry if a degenerate outline fails
  }
  return outerModel;
}

/**
 * 1. Laser/Waterjet Rear & Fork Dropout Plate Pair (6 mm 4130 CrMo / 7075-T6)
 * True mathematical ARCs & CIRCLEs: 10 mm slotted rear axle dropout, IS 51 mm disc caliper ears,
 * M5 rack/fender eyelets, and weight-relief pocket.
 */
function buildDropoutPlate2d(
  m: MakerModule,
  spec: BikeFrameGeometrySpec,
  kerfMm: number
): { model: MakerJsTypes.IModel; summary: Maker2dPartSummary } {
  const isHeavy = spec.modelId === 'cargo_05' || spec.modelId === 'scrambler_01' || spec.modelId === 'cruiser_02';
  const axleSlotR = isHeavy ? 6.1 : 5.1; // M12 heavy e-bike vs M10 classic/road axle

  // Outer plate body: main dropout lobe unioned with upper IS 51 mm brake mount ear
  const mainBody = new m.models.RoundRectangle(78, 54, 12);
  const caliperEar = m.model.move(new m.models.RoundRectangle(32, 68, 8), [6, 20]);
  const unionOuter = m.model.combineUnion(mainBody, caliperEar);

  // Open-bottom axle dropout slot cut cleanly via boolean subtraction
  const axleSlot = m.model.move(new m.models.Slot([0, -4], [0, 22], axleSlotR), [44, 0]);
  const plateWithSlot = m.model.combineSubtraction(unionOuter, axleSlot);
  const outerFinal = setLayerDeep(applyOuterKerf(m, plateWithSlot, kerfMm), 'CUT_OUTER');

  // True-circle internal bolt holes (IS 51 mm caliper bores Ø5.5 mm, M5 rack/fender eyelets Ø5.2 mm, derailleur bore Ø9.2 mm)
  const holes: MakerJsTypes.IModel = {
    paths: {
      is_caliper_lo: new m.paths.Circle([18, 34], Math.max(1.5, 2.75 - kerfMm * 0.5)),
      is_caliper_hi: new m.paths.Circle([18, 85], Math.max(1.5, 2.75 - kerfMm * 0.5)),
      rack_eyelet: new m.paths.Circle([64, 42], Math.max(1.5, 2.6 - kerfMm * 0.5)),
      fender_eyelet: new m.paths.Circle([66, 22], Math.max(1.5, 2.6 - kerfMm * 0.5)),
      derailleur_boss: new m.paths.Circle([58, 12], Math.max(2.0, 4.6 - kerfMm * 0.5)),
    },
    models: {
      relief_pocket: m.model.move(
        new m.models.RoundRectangle(18, 14, 4),
        [36, 33]
      ),
    },
  };
  setLayerDeep(holes, 'CUT_INNER');

  const combined: MakerJsTypes.IModel = {
    units: m.unitType.Millimeter,
    models: { outer: outerFinal, inner: holes },
  };
  normalizeToOrigin(m, combined);
  const ext = m.measure.modelExtents(combined);

  return {
    model: combined,
    summary: {
      id: 'dropout_plate',
      label: `Rear Dropout + IS 51 mm Brake Ear (Ø${(axleSlotR * 2).toFixed(0)} mm axle)`,
      widthMm: Math.round((ext?.width ?? 0) * 10) / 10,
      heightMm: Math.round((ext?.height ?? 0) * 10) / 10,
      materialHint: '6 mm 4130 CrMo steel or 7075-T6 aluminum (laser/waterjet)',
      thicknessMm: 6,
    },
  };
}

/**
 * 2. 1:1 CNC-Routed Plywood/MDF Frame Welding Jig Tower with Automatic Dogbone Fillets
 * Uses exact BB-to-axle height & headtube angle from `BIKE_FRAME_SPECS` and adds CNC router
 * dogbone relief slots so 18 mm birch-plywood tabs assemble flush with zero hand filing.
 */
function buildFrameWeldJig2d(
  m: MakerModule,
  spec: BikeFrameGeometrySpec,
  kerfMm: number,
  cncBitDiaMm: number
): { model: MakerJsTypes.IModel; summary: Maker2dPartSummary } {
  const bitR = Math.max(0.8, cncBitDiaMm * 0.5);
  const plyThickMm = 18.0;
  const jigW = 140;
  const jigH = Math.round(Math.max(120, Math.min(220, spec.bbDatum[1] * 480)));

  // Outer tower plate with kerf option
  const baseTower = new m.models.RoundRectangle(jigW, jigH, 10);
  // V-notch cradle at top to hold BB shell (Ø44 mm) or headtube centered on datum
  const cradleCut = m.model.move(
    new m.models.Slot([0, 0], [0, 34], 22.5),
    [jigW * 0.5, jigH - 22]
  );
  const outerProfile = m.model.combineSubtraction(baseTower, cradleCut);
  const outerFinal = setLayerDeep(applyOuterKerf(m, outerProfile, kerfMm), 'CUT_OUTER');

  // Twin CNC Dogbone tab-and-slot baseboard pockets (true circular corner reliefs for round router bits!)
  const slotW = 36;
  const slotH = plyThickMm + 0.25;
  const dogboneLeft = m.model.move(
    new m.models.Dogbone(slotW, slotH, bitR, 0, false),
    [18, 16]
  );
  const dogboneRight = m.model.move(
    new m.models.Dogbone(slotW, slotH, bitR, 0, false),
    [jigW - 18 - slotW, 16]
  );
  setLayerDeep(dogboneLeft, 'DOGBONE_SLOT');
  setLayerDeep(dogboneRight, 'DOGBONE_SLOT');

  // Center alignment datum crosshair + clamping holes
  const clampHoles: MakerJsTypes.IModel = {
    paths: {
      clamp_l: new m.paths.Circle([24, jigH - 42], 4.2),
      clamp_r: new m.paths.Circle([jigW - 24, jigH - 42], 4.2),
      datum_v: new m.paths.Line([jigW * 0.5, 42], [jigW * 0.5, jigH - 52]),
    },
  };
  clampHoles.paths!.clamp_l.layer = 'CUT_INNER';
  clampHoles.paths!.clamp_r.layer = 'CUT_INNER';
  clampHoles.paths!.datum_v.layer = 'ENGRAVE_REF';

  const combined: MakerJsTypes.IModel = {
    units: m.unitType.Millimeter,
    models: {
      outer: outerFinal,
      dogbone_l: dogboneLeft,
      dogbone_r: dogboneRight,
      refs: clampHoles,
    },
  };
  normalizeToOrigin(m, combined);
  const ext = m.measure.modelExtents(combined);

  return {
    model: combined,
    summary: {
      id: 'weld_jig_tower',
      label: `1:1 BB/Headtube Weld-Jig Tower (Ø${cncBitDiaMm.toFixed(2)} mm CNC dogbones)`,
      widthMm: Math.round((ext?.width ?? 0) * 10) / 10,
      heightMm: Math.round((ext?.height ?? 0) * 10) / 10,
      materialHint: '18 mm Baltic birch plywood or MDF (CNC router)',
      thicknessMm: 18,
    },
  };
}

/**
 * 3. Motor Torque Arm + Stress-Targeted Frame Gusset Plate (4–6 mm Steel)
 * Features exact 10×14 mm double-D hub-motor axle boolean cutout + pinch clamp + DSM hotspot gusset.
 */
function buildGussetAndTorqueArm2d(
  m: MakerModule,
  spec: BikeFrameGeometrySpec,
  kerfMm: number,
  structuralReport?: FrameStructuralReport | null
): { model: MakerJsTypes.IModel; summary: Maker2dPartSummary } {
  // Part A: Double-D 10×14 mm hub-motor anti-rotation torque arm
  const armOuter = m.model.combineUnion(
    new m.models.RoundRectangle(94, 24, 10),
    m.model.move(new m.models.Ring(18, 0), [18, 12])
  );
  // Double-D hub-motor flat axle bore = intersection of Ø14 mm circle & 10 mm flat rectangle
  const axleCirc = new m.models.Ring(7.05, 0);
  const axleFlats = m.model.move(new m.models.Rectangle(10.1, 16), [-5.05, -8]);
  const doubleDBore = m.model.move(
    m.model.combineIntersection(axleCirc, axleFlats),
    [18, 12]
  );

  const torqueArm: MakerJsTypes.IModel = {
    models: {
      outer: setLayerDeep(applyOuterKerf(m, armOuter, kerfMm), 'CUT_OUTER'),
      double_d: setLayerDeep(doubleDBore, 'CUT_INNER'),
      tie_bolts: setLayerDeep(
        {
          paths: {
            m5_a: new m.paths.Circle([62, 12], Math.max(1.5, 2.6 - kerfMm * 0.5)),
            m5_b: new m.paths.Circle([80, 12], Math.max(1.5, 2.6 - kerfMm * 0.5)),
          },
        },
        'CUT_INNER'
      ),
    },
  };

  // Part B: Curved triangular frame-joint reinforcement gusset (sized up if DSM hotspot exists!)
  const hotspots = extractStructuralStrainHotspots(structuralReport ?? null, 1);
  const gussetSpan = hotspots.length > 0 ? 96 : 74;
  const gussetTri = new m.models.ConnectTheDots(true, [
    [0, 0],
    [gussetSpan, 0],
    [0, gussetSpan * 0.78],
  ]);
  const gussetLightHole = m.model.move(
    new m.models.Ring(gussetSpan * 0.14, 0),
    [gussetSpan * 0.28, gussetSpan * 0.24]
  );
  const gussetPlate = m.model.move(
    {
      models: {
        outer: setLayerDeep(applyOuterKerf(m, gussetTri, kerfMm), 'CUT_OUTER'),
        hole: setLayerDeep(gussetLightHole, 'CUT_INNER'),
      },
    },
    [0, 42]
  );

  const combined: MakerJsTypes.IModel = {
    units: m.unitType.Millimeter,
    models: { torque_arm: torqueArm, gusset: gussetPlate },
  };
  normalizeToOrigin(m, combined);
  const ext = m.measure.modelExtents(combined);

  return {
    model: combined,
    summary: {
      id: 'gusset_torque_arm',
      label:
        hotspots.length > 0
          ? `Torque Arm + ${gussetSpan} mm DSM Hotspot Gusset (${hotspots[0].tubeId})`
          : `Torque Arm (10×14 mm Double-D) + ${spec.displayName.split('—')[0].trim()} Gusset`,
      widthMm: Math.round((ext?.width ?? 0) * 10) / 10,
      heightMm: Math.round((ext?.height ?? 0) * 10) / 10,
      materialHint: '4–6 mm 4130 CrMo / 304 stainless steel (laser/waterjet)',
      thicknessMm: 5,
    },
  };
}

/**
 * 4. Laser-Cut LED Rim Diffuser Segment + Standardized `SPK-LED-C1` & 3-ft Laser Pod Stencils
 * True concentric ARC diffuser segments sized to the active bike's rim ERD + 60×12 mm R4 cartridge cutout
 * + 2× M5 @ 50 mm European rack laser-mount plate.
 */
function buildLedRingAndStencil2d(
  m: MakerModule,
  spec: BikeFrameGeometrySpec,
  kerfMm: number
): { model: MakerJsTypes.IModel; summary: Maker2dPartSummary } {
  // Quarter-circumference rim LED diffuser arc segment (4 segments tile a full 360 deg wheel rim!)
  const rimInnerR = Math.round(Math.max(150, (spec.frontWheelR - 0.056) * 1000));
  const rimOuterR = rimInnerR + 14;
  const arcSeg: MakerJsTypes.IModel = {
    paths: {
      outer_arc: new m.paths.Arc([0, 0], rimOuterR + kerfMm * 0.5, 10, 80),
      inner_arc: new m.paths.Arc([0, 0], Math.max(20, rimInnerR - kerfMm * 0.5), 10, 80),
      cap_lo: new m.paths.Line(
        [Math.cos((10 * Math.PI) / 180) * rimInnerR, Math.sin((10 * Math.PI) / 180) * rimInnerR],
        [Math.cos((10 * Math.PI) / 180) * rimOuterR, Math.sin((10 * Math.PI) / 180) * rimOuterR]
      ),
      cap_hi: new m.paths.Line(
        [Math.cos((80 * Math.PI) / 180) * rimInnerR, Math.sin((80 * Math.PI) / 180) * rimInnerR],
        [Math.cos((80 * Math.PI) / 180) * rimOuterR, Math.sin((80 * Math.PI) / 180) * rimOuterR]
      ),
    },
  };
  setLayerDeep(arcSeg, 'CUT_OUTER');
  normalizeToOrigin(m, arcSeg);

  // SPK-LED-C1 flush cutout stencil (90×32 mm outer jig with exact 60×12 mm R4 cartridge pocket + 2× M3 holes)
  const c1Outer = new m.models.RoundRectangle(90, 32, 6);
  const c1Cutout = m.model.move(new m.models.RoundRectangle(60, 12, 4), [15, 10]);
  const c1Stencil: MakerJsTypes.IModel = {
    models: {
      outer: setLayerDeep(applyOuterKerf(m, c1Outer, kerfMm), 'CUT_OUTER'),
      pocket: setLayerDeep(c1Cutout, 'CUT_INNER'),
      holes: setLayerDeep(
        {
          paths: {
            m3_l: new m.paths.Circle([8, 16], 1.65),
            m3_r: new m.paths.Circle([82, 16], 1.65),
          },
        },
        'CUT_INNER'
      ),
    },
  };
  m.model.move(c1Stencil, [0, 0]);

  // 3-ft Rear Laser Pod mounting plate (2× M5 @ 50 mm European rack bolt pattern + central M5 cam lock bore)
  const laserPlate: MakerJsTypes.IModel = {
    models: {
      outer: setLayerDeep(applyOuterKerf(m, new m.models.RoundRectangle(72, 26, 6), kerfMm), 'CUT_OUTER'),
      bores: setLayerDeep(
        {
          paths: {
            rack_l: new m.paths.Circle([11, 13], 2.65),
            cam_center: new m.paths.Circle([36, 13], 2.65),
            rack_r: new m.paths.Circle([61, 13], 2.65),
          },
        },
        'CUT_INNER'
      ),
    },
  };
  m.model.move(laserPlate, [0, 40]);

  // Position rim arc cleanly beside stencils
  m.model.move(arcSeg, [104, 0]);

  const combined: MakerJsTypes.IModel = {
    units: m.unitType.Millimeter,
    models: {
      led_rim_arc: arcSeg,
      spk_led_c1_stencil: c1Stencil,
      laser_3ft_rack_plate: laserPlate,
    },
  };
  normalizeToOrigin(m, combined);
  const ext = m.measure.modelExtents(combined);

  return {
    model: combined,
    summary: {
      id: 'led_rings_stencils',
      label: `LED Rim Arc (R=${rimInnerR}–${rimOuterR} mm) + SPK-LED-C1 & 3-ft Laser Plates`,
      widthMm: Math.round((ext?.width ?? 0) * 10) / 10,
      heightMm: Math.round((ext?.height ?? 0) * 10) / 10,
      materialHint: '3 mm frosted polycarbonate / acrylic (diffuser) & 3 mm 6061-T6 (plates)',
      thicknessMm: 3,
    },
  };
}

/**
 * Generates clean 2D laser/waterjet/CNC fabrication DXF (true ARCs & CIRCLEs),
 * color-coded SVG preview, and an OpenSCAD 2.5D linear_extrude wrapper using Maker.js.
 */
export async function generateMaker2dFabPack(
  modelId: Exclude<BikeModelId, 'wheel_00'>,
  options: Maker2dExportOptions = {}
): Promise<Maker2dFabResult> {
  const m = await loadMakerJs();
  const spec = BIKE_FRAME_SPECS[modelId];
  const part = options.part ?? 'sheet';
  const kerfMm = Math.max(0, Math.min(3.0, options.kerfMm ?? 0.15));
  const cncBitDiaMm = Math.max(1.0, Math.min(12.7, options.cncBitDiaMm ?? 3.175));
  const plateThicknessMm = Math.max(1, options.plateThicknessMm ?? 6);
  const sheetWidthMm = Math.max(250, options.sheetWidthMm ?? 600);

  const builtParts: Array<{ id: string; model: MakerJsTypes.IModel; summary: Maker2dPartSummary }> = [];
  if (part === 'dropouts' || part === 'sheet') {
    const res = buildDropoutPlate2d(m, spec, kerfMm);
    builtParts.push({ id: res.summary.id, ...res });
  }
  if (part === 'jig' || part === 'sheet') {
    const res = buildFrameWeldJig2d(m, spec, kerfMm, cncBitDiaMm);
    builtParts.push({ id: res.summary.id, ...res });
  }
  if (part === 'gussets' || part === 'sheet') {
    const res = buildGussetAndTorqueArm2d(m, spec, kerfMm, options.structuralReport);
    builtParts.push({ id: res.summary.id, ...res });
  }
  if (part === 'led_rings' || part === 'sheet') {
    const res = buildLedRingAndStencil2d(m, spec, kerfMm);
    builtParts.push({ id: res.summary.id, ...res });
  }

  // Shelf-nest all selected 2D parts onto a clean bed with 12 mm part spacing
  const gapMm = 12;
  let cursorX = gapMm;
  let cursorY = gapMm;
  let rowMaxH = 0;
  let usedAreaMm2 = 0;
  const sheetModels: Record<string, MakerJsTypes.IModel> = {};

  for (const item of builtParts) {
    normalizeToOrigin(m, item.model);
    const ext = m.measure.modelExtents(item.model);
    const w = ext?.width ?? 100;
    const h = ext?.height ?? 100;
    usedAreaMm2 += w * h;

    if (cursorX > gapMm && cursorX + w + gapMm > sheetWidthMm) {
      cursorX = gapMm;
      cursorY += rowMaxH + gapMm;
      rowMaxH = 0;
    }

    m.model.move(item.model, [cursorX, cursorY]);
    sheetModels[item.id] = item.model;
    cursorX += w + gapMm;
    rowMaxH = Math.max(rowMaxH, h);
  }

  const rootModel: MakerJsTypes.IModel = {
    units: m.unitType.Millimeter,
    models: sheetModels,
  };
  const totalExt = m.measure.modelExtents(rootModel);
  const boundW = Math.round(((totalExt?.width ?? 200) + gapMm * 2) * 10) / 10;
  const boundH = Math.round(((totalExt?.height ?? 200) + gapMm * 2) * 10) / 10;

  // Add dashed reference cut-sheet boundary on ENGRAVE_REF layer when nesting a full sheet
  if (part === 'sheet') {
    const border = new m.models.Rectangle(boundW, boundH);
    setLayerDeep(border, 'ENGRAVE_REF');
    rootModel.models!.sheet_bounds = border;
  }

  const dxf = m.exporter.toDXF(rootModel, {
    units: m.unitType.Millimeter,
    usePOLYLINE: false, // Preserve exact mathematical ARC & CIRCLE entities for laser/waterjet!
    layerOptions: {
      CUT_OUTER: { color: 1 }, // Red
      CUT_INNER: { color: 5 }, // Blue
      DOGBONE_SLOT: { color: 3 }, // Green
      ENGRAVE_REF: { color: 4 }, // Cyan
    },
  });

  const svg = m.exporter.toSVG(rootModel, {
    units: m.unitType.Millimeter,
    strokeWidth: '0.45mm',
    layerOptions: {
      CUT_OUTER: { stroke: '#ef4444' },
      CUT_INNER: { stroke: '#2563eb' },
      DOGBONE_SLOT: { stroke: '#16a34a' },
      ENGRAVE_REF: { stroke: '#0891b2', cssStyle: 'stroke-dasharray: 4 3;' },
    },
  });

  const dxfName = `sparky_${modelId}_2d_${part}.dxf`;
  const scad25dWrapper = [
    `// Sparky Maker.js -> OpenSCAD 2.5D Extrusion Bridge (${modelId} · ${part})`,
    `// Generated with kerf=${kerfMm.toFixed(2)} mm, CNC dogbone bit=Ø${cncBitDiaMm.toFixed(2)} mm`,
    `plate_thickness_mm = ${plateThicknessMm};`,
    ``,
    `linear_extrude(height = plate_thickness_mm, convexity = 8)`,
    `  import("${dxfName}", layer = "CUT_OUTER");`,
    ``,
  ].join('\n');

  const sheetArea = Math.max(1, boundW * boundH);
  const sheetUtilizationPct = Math.min(100, Math.round((usedAreaMm2 / sheetArea) * 1000) / 10);

  return {
    modelId,
    part,
    units: 'mm',
    kerfMm,
    cncBitDiaMm,
    dxf,
    svg,
    scad25dWrapper,
    parts: builtParts.map((p) => p.summary),
    boundingMm: { width: boundW, height: boundH },
    sheetUtilizationPct,
  };
}
