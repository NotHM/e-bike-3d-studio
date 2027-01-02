import * as THREE from 'three';
import {
  buildAdjustedStructuralModel,
  extractStructuralStrainHotspots,
  solveVehicleFrameStructure,
  type StructuralSolveContext,
} from './engineeringAnalysis';
import { BIKE_FRAME_SPECS } from './frameGeometry';
import type {
  BikeModelId,
  FrameStructuralReport,
  StructuralLoadCase,
  StructuralStrainHotspot,
} from '../types/studio';

export interface CenterlineSegmentMm {
  id: string;
  label: string;
  layer: 'FRAME_CENTERLINES' | 'CABLE_ROUTING' | 'DATUM_AXLES' | 'STRESS_HOTSPOTS';
  aMm: [number, number, number];
  bMm: [number, number, number];
  odMm: number;
  wallMm: number;
  lengthMm: number;
  fos?: number;
  vonMisesMpa?: number;
  isHotspot?: boolean;
}

export interface PrintPathPass {
  id: string;
  sourceTubeId: string;
  role: 'centerline_rib' | 'stress_reinforcement' | 'cable_channel_guide';
  layerIndex: number;
  widthMm: number;
  layerHeightMm: number;
  pointsMm: Array<[number, number, number]>;
  fos?: number;
}

export interface EditablePathBundle {
  schema: 'sparky-editable-paths/v1';
  modelId: Exclude<BikeModelId, 'wheel_00'>;
  displayName: string;
  units: 'mm';
  coordinateSystem: 'X_forward_Y_up_Z_right';
  frameMaterialId: string;
  loadCase: StructuralLoadCase;
  riderMassKg: number;
  minFos: number;
  iso4210Pass: boolean;
  manufacturingNote: string;
  frameCenterlines: CenterlineSegmentMm[];
  cablePaths: CenterlineSegmentMm[];
  datumAxes: CenterlineSegmentMm[];
  stressHotspots: StructuralStrainHotspot[];
  printPasses: PrintPathPass[];
}

export interface CreaseWireframeExportResult {
  dxf: string;
  segmentCount: number;
  layerCount: number;
  thresholdDeg: number;
}

export interface GCodeExportOptions {
  /** Target print bed XY size in mm (default 220 mm standard Ender/Prusa/Bambu bed) */
  bedSizeMm?: number;
  /** Layer height in mm (default 0.24 mm structural draft) */
  layerHeightMm?: number;
  /** Extrusion nozzle width in mm (default 0.45 mm) */
  lineWidthMm?: number;
  /** Filament diameter in mm (default 1.75 mm) */
  filamentDiaMm?: number;
  /** Print speed in mm/min (default 1800 mm/min = 30 mm/s) */
  feedrateMmMin?: number;
  /** Travel speed in mm/min (default 6000 mm/min) */
  travelFeedMmMin?: number;
  /** Number of stacked structural rib layers (default 4) */
  ribLayers?: number;
  /** Auto-fit XY onto print bed when true (default true) */
  fitToBed?: boolean;
}

function toMm(p: [number, number, number]): [number, number, number] {
  return [
    Math.round(p[0] * 10000) / 10,
    Math.round(p[1] * 10000) / 10,
    Math.round(p[2] * 10000) / 10,
  ];
}

function distMm(a: [number, number, number], b: [number, number, number]): number {
  return Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 10) / 10;
}

function sanitizeDxfLayer(name: string): string {
  const clean = name.toUpperCase().replace(/[^A-Z0-9_-]/g, '_');
  return clean.slice(0, 31) || 'LAYER_0';
}

function formatDxfNum(n: number): string {
  return Number.isFinite(n) ? n.toFixed(3) : '0.000';
}

/**
 * Builds the structured, clean parametric centerline, cable-routing, datum-axis,
 * stress-hotspot, and editable reinforcement print-path bundle for any bike model.
 * Zero tessellated triangle soup — every line corresponds directly to an editable
 * tube axis, internal hose path, jig datum, or stress-reinforced extrusion path.
 */
export function buildEditablePathBundle(
  modelId: Exclude<BikeModelId, 'wheel_00'>,
  options: {
    loadCase?: StructuralLoadCase;
    riderMassKg?: number;
    solveContext?: StructuralSolveContext;
    existingReport?: FrameStructuralReport | null;
  } = {}
): EditablePathBundle {
  const loadCase = options.loadCase ?? 'iso_vertical';
  const riderMassKg = options.riderMassKg ?? 80;
  const spec = BIKE_FRAME_SPECS[modelId];
  const adjusted = buildAdjustedStructuralModel(modelId, options.solveContext);
  const report =
    options.existingReport ??
    solveVehicleFrameStructure(modelId, loadCase, riderMassKg, options.solveContext);

  const stressByTubeId = new Map<string, { fos: number; vm: number }>();
  for (const t of report.tubes) {
    stressByTubeId.set(t.id, { fos: t.fos, vm: t.vonMisesMpa });
  }
  const stressHotspots = extractStructuralStrainHotspots(report, 3);
  const hotspotIds = new Set(stressHotspots.map((h) => h.tubeId));

  // 1. Clean 3D Frame Centerlines (unfolding pair=true left/right stays cleanly)
  const frameCenterlines: CenterlineSegmentMm[] = [];
  for (const tube of adjusted.tubes) {
    const st = stressByTubeId.get(tube.id);
    const isHot = hotspotIds.has(tube.id) || (st !== undefined && st.fos < 1.75);
    const odMm = tube.odMm ?? 32;
    const wallMm = tube.wallMm;

    if (tube.pair) {
      for (const side of [-1, 1] as const) {
        const suffix = side < 0 ? '_L' : '_R';
        const aMm = toMm([tube.a[0], tube.a[1], Math.abs(tube.a[2]) * side]);
        const bMm = toMm([tube.b[0], tube.b[1], Math.abs(tube.b[2]) * side]);
        frameCenterlines.push({
          id: `${tube.id}${suffix}`,
          label: `${tube.label} (${side < 0 ? 'L' : 'R'})`,
          layer: 'FRAME_CENTERLINES',
          aMm,
          bMm,
          odMm,
          wallMm,
          lengthMm: distMm(aMm, bMm),
          fos: st?.fos,
          vonMisesMpa: st?.vm,
          isHotspot: isHot,
        });
      }
    } else {
      const aMm = toMm(tube.a);
      const bMm = toMm(tube.b);
      frameCenterlines.push({
        id: tube.id,
        label: tube.label,
        layer: 'FRAME_CENTERLINES',
        aMm,
        bMm,
        odMm,
        wallMm,
        lengthMm: distMm(aMm, bMm),
        fos: st?.fos,
        vonMisesMpa: st?.vm,
        isHotspot: isHot,
      });
    }
  }

  // 2. Internal Hydraulic Brake & E-Bike Wiring Corridor Spline Segments
  const headTopMm = toMm(adjusted.headTop);
  const headBotMm = toMm(spec.headBot);
  const bbMm = toMm(adjusted.bbDatum);
  const rearAxleMm = toMm(adjusted.rearAxle);
  const frontAxleMm = toMm(adjusted.frontAxle);

  const rawCablePaths: CenterlineSegmentMm[] = [
    {
      id: 'cable_front_brake',
      label: 'Front hydraulic brake hose path',
      layer: 'CABLE_ROUTING',
      aMm: [headTopMm[0], headTopMm[1] + 25, -24],
      bMm: [
        frontAxleMm[0],
        frontAxleMm[1] + 35,
        -(adjusted.frontTrackHalfM ? adjusted.frontTrackHalfM * 1000 : 58),
      ],
      odMm: 5.0,
      wallMm: 1.0,
      lengthMm: 0,
    },
    {
      id: 'cable_rear_internal_down',
      label: 'Internal frame loom / rear brake (head -> BB)',
      layer: 'CABLE_ROUTING',
      aMm: [headBotMm[0], headBotMm[1] + 15, -14],
      bMm: [bbMm[0], bbMm[1] + 18, -14],
      odMm: 6.5,
      wallMm: 1.0,
      lengthMm: 0,
    },
    {
      id: 'cable_rear_internal_stay',
      label: 'Internal chainstay brake / phase line (BB -> rear caliper)',
      layer: 'CABLE_ROUTING',
      aMm: [bbMm[0], bbMm[1] + 18, -14],
      bMm: [rearAxleMm[0] + 25, rearAxleMm[1] + 22, -68],
      odMm: 6.5,
      wallMm: 1.0,
      lengthMm: 0,
    },
  ];
  const cablePaths: CenterlineSegmentMm[] = rawCablePaths.map((seg) => ({
    ...seg,
    lengthMm: distMm(seg.aMm, seg.bMm),
  }));

  // 3. Jig & Miter Datum Axes (front/rear axles, BB spindle, steerer axis)
  const axleHalfW = adjusted.frontTrackHalfM ? adjusted.frontTrackHalfM * 1000 + 60 : 85;
  const datumAxes: CenterlineSegmentMm[] = [
    {
      id: 'datum_front_axle',
      label: 'Front axle jig datum',
      layer: 'DATUM_AXLES',
      aMm: [frontAxleMm[0], frontAxleMm[1], -axleHalfW],
      bMm: [frontAxleMm[0], frontAxleMm[1], axleHalfW],
      odMm: 12,
      wallMm: 0,
      lengthMm: Math.round(axleHalfW * 20) / 10,
    },
    {
      id: 'datum_rear_axle',
      label: 'Rear axle jig datum',
      layer: 'DATUM_AXLES',
      aMm: [rearAxleMm[0], rearAxleMm[1], -90],
      bMm: [rearAxleMm[0], rearAxleMm[1], 90],
      odMm: 12,
      wallMm: 0,
      lengthMm: 180,
    },
    {
      id: 'datum_bb_spindle',
      label: 'Bottom bracket spindle axis',
      layer: 'DATUM_AXLES',
      aMm: [bbMm[0], bbMm[1], -65],
      bMm: [bbMm[0], bbMm[1], 65],
      odMm: 34.8,
      wallMm: 0,
      lengthMm: 130,
    },
    {
      id: 'datum_steerer_axis',
      label: 'Headtube steerer centerline',
      layer: 'DATUM_AXLES',
      aMm: headTopMm,
      bMm: headBotMm,
      odMm: 28.6,
      wallMm: 0,
      lengthMm: distMm(headTopMm, headBotMm),
    },
  ];

  // 4. Stress-Aware Editable Rib / Fiber Print Passes (base centerline + extra flanking reinforcement passes on hotspots)
  const printPasses: PrintPathPass[] = [];
  for (const seg of frameCenterlines) {
    printPasses.push({
      id: `pass_${seg.id}_core`,
      sourceTubeId: seg.id,
      role: 'centerline_rib',
      layerIndex: 0,
      widthMm: seg.isHotspot ? 0.6 : 0.45,
      layerHeightMm: 0.24,
      pointsMm: [seg.aMm, seg.bMm],
      fos: seg.fos,
    });

    // Automatically add twin offset reinforcement passes along any DSM hotspot tube!
    if (seg.isHotspot) {
      const dx = seg.bMm[0] - seg.aMm[0];
      const dy = seg.bMm[1] - seg.aMm[1];
      const lenXY = Math.hypot(dx, dy) || 1;
      const nx = -dy / lenXY;
      const ny = dx / lenXY;
      const offset = 3.2; // 3.2 mm flanking rib/carbon-tow pass
      for (const sgn of [-1, 1] as const) {
        printPasses.push({
          id: `pass_${seg.id}_reinf_${sgn < 0 ? 'lo' : 'hi'}`,
          sourceTubeId: seg.id,
          role: 'stress_reinforcement',
          layerIndex: 0,
          widthMm: 0.6,
          layerHeightMm: 0.24,
          pointsMm: [
            [
              Math.round((seg.aMm[0] + nx * offset * sgn) * 10) / 10,
              Math.round((seg.aMm[1] + ny * offset * sgn) * 10) / 10,
              seg.aMm[2],
            ],
            [
              Math.round((seg.bMm[0] + nx * offset * sgn) * 10) / 10,
              Math.round((seg.bMm[1] + ny * offset * sgn) * 10) / 10,
              seg.bMm[2],
            ],
          ],
          fos: seg.fos,
        });
      }
    }
  }

  return {
    schema: 'sparky-editable-paths/v1',
    modelId,
    displayName: spec.displayName,
    units: 'mm',
    coordinateSystem: 'X_forward_Y_up_Z_right',
    frameMaterialId: adjusted.frameMaterialId,
    loadCase,
    riderMassKg,
    minFos: report.minFos,
    iso4210Pass: report.iso4210Pass,
    manufacturingNote:
      'Use watertight STL -> OrcaSlicer/PrusaSlicer for solid shells & molds. Use these parametric centerlines/DXF/JSON/G-code paths for CAD frame editing, 1:1 welding/CNC jigs, continuous fiber tow placement, or custom FullControl/non-planar reinforcement ribs.',
    frameCenterlines,
    cablePaths,
    datumAxes,
    stressHotspots,
    printPasses,
  };
}

interface DxfLineEntity {
  layer: string;
  aciColor: number;
  a: [number, number, number];
  b: [number, number, number];
}

function buildR12Dxf(
  layers: Array<{ name: string; aciColor: number }>,
  lines: DxfLineEntity[]
): string {
  const out: string[] = [];
  const pushPair = (code: number, value: string | number) => {
    out.push(String(code), String(value));
  };

  // Minimal universal AutoCAD R12 DXF header (units = mm)
  pushPair(0, 'SECTION');
  pushPair(2, 'HEADER');
  pushPair(9, '$ACADVER');
  pushPair(1, 'AC1009');
  pushPair(9, '$INSUNITS');
  pushPair(70, 4); // Millimeters
  pushPair(0, 'ENDSEC');

  // Layer table
  pushPair(0, 'SECTION');
  pushPair(2, 'TABLES');
  pushPair(0, 'TABLE');
  pushPair(2, 'LAYER');
  pushPair(70, layers.length);
  for (const layer of layers) {
    pushPair(0, 'LAYER');
    pushPair(2, sanitizeDxfLayer(layer.name));
    pushPair(70, 0);
    pushPair(62, layer.aciColor);
    pushPair(6, 'CONTINUOUS');
  }
  pushPair(0, 'ENDTAB');
  pushPair(0, 'ENDSEC');

  // Entities
  pushPair(0, 'SECTION');
  pushPair(2, 'ENTITIES');
  for (const ln of lines) {
    pushPair(0, 'LINE');
    pushPair(8, sanitizeDxfLayer(ln.layer));
    pushPair(62, ln.aciColor);
    pushPair(10, formatDxfNum(ln.a[0]));
    pushPair(20, formatDxfNum(ln.a[1]));
    pushPair(30, formatDxfNum(ln.a[2]));
    pushPair(11, formatDxfNum(ln.b[0]));
    pushPair(21, formatDxfNum(ln.b[1]));
    pushPair(31, formatDxfNum(ln.b[2]));
  }
  pushPair(0, 'ENDSEC');
  pushPair(0, 'EOF');

  return `${out.join('\n')}\n`;
}

/**
 * Exports clean parametric frame centerlines, internal cable paths, jig datum axes,
 * and DSM red stress-hotspot markers as a universal AutoCAD R12 3D `.dxf` (units: mm).
 */
export function exportSkeletonToDXF(bundle: EditablePathBundle): string {
  const layers = [
    { name: 'FRAME_CENTERLINES', aciColor: 7 },
    { name: 'CABLE_ROUTING', aciColor: 4 },
    { name: 'DATUM_AXLES', aciColor: 3 },
    { name: 'STRESS_HOTSPOTS', aciColor: 1 },
  ];

  const lines: DxfLineEntity[] = [];
  for (const seg of bundle.frameCenterlines) {
    lines.push({
      layer: seg.isHotspot ? 'STRESS_HOTSPOTS' : 'FRAME_CENTERLINES',
      aciColor: seg.isHotspot ? 1 : 7,
      a: seg.aMm,
      b: seg.bMm,
    });
  }
  for (const seg of bundle.cablePaths) {
    lines.push({ layer: 'CABLE_ROUTING', aciColor: 4, a: seg.aMm, b: seg.bMm });
  }
  for (const seg of bundle.datumAxes) {
    lines.push({ layer: 'DATUM_AXLES', aciColor: 3, a: seg.aMm, b: seg.bMm });
  }
  // Add small 3D X-cross markers at exact DSM hotspot coordinates
  for (const hs of bundle.stressHotspots) {
    const p = toMm(hs.position);
    const arm = 22;
    lines.push(
      { layer: 'STRESS_HOTSPOTS', aciColor: 1, a: [p[0] - arm, p[1] - arm, p[2]], b: [p[0] + arm, p[1] + arm, p[2]] },
      { layer: 'STRESS_HOTSPOTS', aciColor: 1, a: [p[0] - arm, p[1] + arm, p[2]], b: [p[0] + arm, p[1] - arm, p[2]] }
    );
  }

  return buildR12Dxf(layers, lines);
}

/**
 * Extracts ONLY sharp structural feature-crease wireframe edges (default >= 28 deg dihedral)
 * from a live Three.js object hierarchy — stripping out smooth-face diagonal triangle soup,
 * deduplicating coincident segments on a 0.2 mm grid, and organizing into clean CAD layers.
 */
export function exportMeshCreaseWireframeToDXF(
  root: THREE.Object3D,
  options: {
    thresholdDeg?: number;
    maxSegments?: number;
    selectedPartId?: string | null;
  } = {}
): CreaseWireframeExportResult {
  const thresholdDeg = Math.max(5, Math.min(85, options.thresholdDeg ?? 28));
  const maxSegments = Math.max(500, options.maxSegments ?? 28000);
  const selectedPartId = options.selectedPartId ?? null;

  root.updateMatrixWorld(true);

  const seen = new Set<string>();
  const layerColors = new Map<string, number>();
  const lines: DxfLineEntity[] = [];
  const pA = new THREE.Vector3();
  const pB = new THREE.Vector3();

  const palette = [7, 2, 3, 4, 5, 6, 30, 40, 140];
  let colorCursor = 0;

  const quantKey = (v: THREE.Vector3) =>
    `${Math.round(v.x * 5000)},${Math.round(v.y * 5000)},${Math.round(v.z * 5000)}`;

  root.traverse((obj) => {
    if (lines.length >= maxSegments) return;
    if (!obj.visible) return;
    if (
      obj.userData?.isNonSolidHelper ||
      obj.userData?.isDecal ||
      obj.userData?.isVolumetricLight ||
      obj.userData?.isLaserProjection
    ) {
      return;
    }

    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;

    const partId = String(mesh.userData?.partId ?? mesh.name ?? 'CHASSIS');
    if (selectedPartId && partId !== selectedPartId) return;

    const layerName = sanitizeDxfLayer(`PART_${partId}`);
    let aci = layerColors.get(layerName);
    if (aci === undefined) {
      aci = palette[colorCursor % palette.length];
      colorCursor += 1;
      layerColors.set(layerName, aci);
    }

    const edgesGeo = new THREE.EdgesGeometry(mesh.geometry, thresholdDeg);
    const pos = edgesGeo.getAttribute('position');
    if (pos) {
      const mWorld = mesh.matrixWorld;
      for (let i = 0; i + 1 < pos.count && lines.length < maxSegments; i += 2) {
        pA.fromBufferAttribute(pos, i).applyMatrix4(mWorld);
        pB.fromBufferAttribute(pos, i + 1).applyMatrix4(mWorld);
        if (pA.distanceToSquared(pB) < 4e-6) continue; // skip sub-2mm micro-slivers

        const kA = quantKey(pA);
        const kB = quantKey(pB);
        const segKey = kA < kB ? `${kA}|${kB}` : `${kB}|${kA}`;
        if (seen.has(segKey)) continue;
        seen.add(segKey);

        lines.push({
          layer: layerName,
          aciColor: aci,
          a: toMm([pA.x, pA.y, pA.z]),
          b: toMm([pB.x, pB.y, pB.z]),
        });
      }
    }
    edgesGeo.dispose();
  });

  const layers = Array.from(layerColors.entries()).map(([name, aciColor]) => ({
    name,
    aciColor,
  }));
  if (layers.length === 0) {
    layers.push({ name: 'PART_CHASSIS', aciColor: 7 });
  }

  return {
    dxf: buildR12Dxf(layers, lines),
    segmentCount: lines.length,
    layerCount: layers.length,
    thresholdDeg,
  };
}

/**
 * Serializes the editable path bundle to clean formatted JSON for Python,
 * FullControl GCode, Grasshopper, or custom CAM/fiber-winding pipelines.
 */
export function exportPrintPathsToJSON(bundle: EditablePathBundle): string {
  return `${JSON.stringify(bundle, null, 2)}\n`;
}

/**
 * Generates an editable, bed-safe planar 2.5D structural rib & reinforcement toolpath
 * in standard Marlin/Klipper/OrcaSlicer `.gcode` format (M83 relative extrusion, mm,
 * real volumetric extrusion E = width * layerH * dist / filamentArea).
 * Note: Intended for custom rib/fiber/jig path editing & preview; use STL -> slicer for solid parts.
 */
export function exportPrintPathsToGCode(
  bundle: EditablePathBundle,
  opts: GCodeExportOptions = {}
): string {
  const bedSizeMm = Math.max(100, opts.bedSizeMm ?? 220);
  const layerHeightMm = Math.max(0.12, opts.layerHeightMm ?? 0.24);
  const defaultWidthMm = Math.max(0.3, opts.lineWidthMm ?? 0.45);
  const filamentDiaMm = Math.max(1.0, opts.filamentDiaMm ?? 1.75);
  const feedrate = Math.max(300, opts.feedrateMmMin ?? 1800);
  const travelFeed = Math.max(1200, opts.travelFeedMmMin ?? 6000);
  const ribLayers = Math.max(1, Math.min(24, opts.ribLayers ?? 4));
  const fitToBed = opts.fitToBed ?? true;

  const filamentAreaMm2 = Math.PI * Math.pow(filamentDiaMm * 0.5, 2);

  // Project side-elevation X/Y centerlines cleanly onto the print bed XY plane
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pass of bundle.printPasses) {
    for (const pt of pass.pointsMm) {
      if (pt[0] < minX) minX = pt[0];
      if (pt[0] > maxX) maxX = pt[0];
      if (pt[1] < minY) minY = pt[1];
      if (pt[1] > maxY) maxY = pt[1];
    }
  }
  if (!Number.isFinite(minX)) {
    minX = 0;
    maxX = 100;
    minY = 0;
    maxY = 100;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const margin = 14;
  const usable = bedSizeMm - margin * 2;
  const scale = fitToBed ? Math.min(1, usable / Math.max(spanX, spanY)) : 1;
  const offX = (bedSizeMm - spanX * scale) * 0.5 - minX * scale;
  const offY = (bedSizeMm - spanY * scale) * 0.5 - minY * scale;

  const mapXY = (pt: [number, number, number]): [number, number] => [
    Math.round((pt[0] * scale + offX) * 1000) / 1000,
    Math.round((pt[1] * scale + offY) * 1000) / 1000,
  ];

  const lines: string[] = [
    `; Sparky Editable Structural Rib & Stress-Reinforcement Path`,
    `; Model: ${bundle.modelId} (${bundle.displayName})`,
    `; Material: ${bundle.frameMaterialId} | Load Case: ${bundle.loadCase} (${bundle.riderMassKg} kg) | Min FoS: ${bundle.minFos.toFixed(2)}`,
    `; Scale: ${(scale * 100).toFixed(2)}% (fit onto ${bedSizeMm}x${bedSizeMm} mm bed) | Layers: ${ribLayers} x ${layerHeightMm.toFixed(2)} mm`,
    `; NOTE: Editable reference/modifier path (side elevation XY). For full 3D solid parts/molds, slice exported STLs.`,
    `G21 ; millimeters`,
    `G90 ; absolute XYZ`,
    `M83 ; relative extrusion`,
    `G92 E0`,
    `G0 Z${(layerHeightMm + 2.0).toFixed(3)} F${travelFeed}`,
  ];

  for (let layer = 0; layer < ribLayers; layer++) {
    const z = (layer + 1) * layerHeightMm;
    const printedSegKeys = new Set<string>();
    lines.push(`;LAYER:${layer}`);
    lines.push(`G0 Z${z.toFixed(3)} F${travelFeed}`);

    for (const pass of bundle.printPasses) {
      if (pass.pointsMm.length < 2) continue;
      const [sx, sy] = mapXY(pass.pointsMm[0]);
      const [ex, ey] = mapXY(pass.pointsMm[pass.pointsMm.length - 1]);
      // Deduplicate symmetric L/R passes that project onto the exact same XY print track (avoids double-extrusion!)
      const k0 = `${Math.round(sx * 10)},${Math.round(sy * 10)}`;
      const k1 = `${Math.round(ex * 10)},${Math.round(ey * 10)}`;
      const trackKey = k0 < k1 ? `${k0}|${k1}` : `${k1}|${k0}`;
      if (printedSegKeys.has(trackKey)) continue;
      printedSegKeys.add(trackKey);

      const typeTag =
        pass.role === 'stress_reinforcement' ? 'STRESS_REINFORCEMENT' : 'CENTERLINE_RIB';
      const width = pass.widthMm || defaultWidthMm;
      lines.push(
        `;TYPE:${typeTag} (${pass.sourceTubeId}${pass.fos !== undefined ? ` FoS=${pass.fos.toFixed(2)}` : ''})`
      );

      lines.push(`G0 X${sx.toFixed(3)} Y${sy.toFixed(3)} F${travelFeed}`);

      for (let i = 1; i < pass.pointsMm.length; i++) {
        const [px, py] = mapXY(pass.pointsMm[i - 1]);
        const [nx, ny] = mapXY(pass.pointsMm[i]);
        const segLen = Math.hypot(nx - px, ny - py);
        if (segLen < 0.05) continue;
        const extrudeMm = (width * layerHeightMm * segLen) / filamentAreaMm2;
        lines.push(
          `G1 X${nx.toFixed(3)} Y${ny.toFixed(3)} E${extrudeMm.toFixed(5)} F${feedrate}`
        );
      }
    }
  }

  lines.push(`G0 Z${(ribLayers * layerHeightMm + 8).toFixed(3)} F${travelFeed}`);
  lines.push(`M84 ; disable motors`);
  return `${lines.join('\n')}\n`;
}
