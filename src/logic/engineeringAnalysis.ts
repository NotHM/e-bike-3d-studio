import { GENERATED_VEHICLE_PHYSICS } from '../data/generatedPhysics';
import { MODEL_META } from '../data/models';
import { BIKE_FRAME_SPECS, type TubeSegmentSpec } from './frameGeometry';
import type { FrameShellPresetId } from './frameShellPresets';
import { DEFAULT_FIT_ADJUSTMENTS, type FitAdjustments, type Vec3 } from './riderErgonomics';
import { computeVehicleMassWasm, solveFrameStructureWasm } from '../wasm/wasmBridge';
import type {
  BikeModelId,
  FrameMaterialOverride,
  FrameStructuralReport,
  ShellThicknessMode,
  StructuralLoadCase,
  StructuralStrainHotspot,
  TubeStressResult,
  VehicleMassReport,
  VisualEffectsConfig,
} from '../types/studio';

export const DEFAULT_VISUAL_EFFECTS: VisualEffectsConfig = {
  quality: 'balanced',
  reflections: true,
  bloom: true,
  volumetricLight: true,
  enrichedMeshes: false,
  showCogOverlay: false,
  showStressHeatmap: false,
  showStrainPop: true,
  showCollisionPop: true,
  zebraCurvature: false,
  loadCase: 'iso_vertical',
  riderMassKg: 80,
  tubeWallScale: 1.0,
  tubeOdScale: 1.0,
  frameMaterialOverride: 'auto',
};

export interface StructuralSolveContext {
  fitAdjustments?: FitAdjustments;
  twoSeaterMode?: boolean;
  passengerHeightCm?: number;
  frameShellPreset?: FrameShellPresetId;
  frameShellThickness?: ShellThicknessMode;
  tubeWallScale?: number;
  tubeOdScale?: number;
  frameMaterialOverride?: FrameMaterialOverride;
}

export interface AdjustedStructuralTube extends TubeSegmentSpec {
  wallMm: number;
  materialId?: string;
}

export function resolveFrameMaterialId(
  modelId: Exclude<BikeModelId, 'wheel_00'>,
  override: FrameMaterialOverride = 'auto'
): 'cfrp_ud_t800' | 'al_6061_t6' | 'steel_4130_crmo' {
  if (override !== 'auto') return override;
  if (modelId === 'road_aero_13' || modelId === 'model_y_14' || modelId === 'velomobile_10') {
    return 'cfrp_ud_t800';
  }
  if (modelId === 'cargo_05' || modelId === 'rtrike_08' || modelId === 'hubless_09') {
    return 'al_6061_t6';
  }
  return 'steel_4130_crmo';
}

export function defaultWallMmForMaterial(
  matId: 'cfrp_ud_t800' | 'al_6061_t6' | 'steel_4130_crmo'
): number {
  if (matId === 'cfrp_ud_t800') return 2.2;
  if (matId === 'steel_4130_crmo') return 1.65;
  return 2.4;
}

/**
 * Physical load-path struts that exist in the 3D bikes (rear suspension coilovers /
 * recumbent seat-back stays / upper wishbone links) so the 6-DOF DSM evaluates real
 * triangulated load paths instead of artificial unbraced diving boards.
 */
function physicalSuspensionAndBraceStruts(
  modelId: Exclude<BikeModelId, 'wheel_00'>
): TubeSegmentSpec[] {
  switch (modelId) {
    case 'scrambler_01':
      return [
        {
          id: 'rear_shock_strut',
          label: 'Rear coilover shock strut',
          category: 'rear',
          a: [-0.44, 0.81, 0.098],
          b: [-0.62, 0.33, 0.114],
          pair: true,
          odMm: 34,
        },
      ];
    case 'cruiser_02':
      return [
        {
          id: 'rear_shock_strut',
          label: 'Rear twin shock strut',
          category: 'rear',
          a: [-0.48, 0.72, 0.09],
          b: [-0.66, 0.32, 0.114],
          pair: true,
          odMm: 34,
        },
      ];
    case 'cargo_05':
      return [
        {
          id: 'rear_shock_strut',
          label: 'Rear dual-shock strut',
          category: 'rear',
          a: [-0.31, 0.72, 0.092],
          b: [-0.68, 0.305, 0.114],
          pair: true,
          odMm: 34,
        },
      ];
    case 'rtrike_07':
      return [
        {
          id: 'rear_shock_strut',
          label: 'Rear coil-shock link',
          category: 'rear',
          a: [-0.24, 0.64, 0.06],
          b: [-0.68, 0.32, 0.104],
          pair: true,
          odMm: 34,
        },
      ];
    case 'rtrike_08':
    case 'model_y_14':
      return [
        {
          id: 'seat_stay_brace',
          label: 'Seat-back triangulation strut',
          category: 'rear',
          a: [-0.28, 0.62, 0.095],
          b: [-0.52, 0.38, 0.095],
          pair: true,
          odMm: 26,
        },
      ];
    default:
      return [];
  }
}

/**
 * Builds the live fit-adjusted, shell-reinforced, and wall/OD-scaled tube geometry
 * fed into BOTH the real Rust/WASM 3D DSM solver AND the DXF/print-path exporter.
 */
export function buildAdjustedStructuralModel(
  modelId: Exclude<BikeModelId, 'wheel_00'>,
  context: StructuralSolveContext = {}
): {
  frameMaterialId: 'cfrp_ud_t800' | 'al_6061_t6' | 'steel_4130_crmo';
  frontAxle: Vec3;
  rearAxle: Vec3;
  bbDatum: Vec3;
  seatTop: Vec3;
  headTop: Vec3;
  frontTrackHalfM?: number;
  tubes: AdjustedStructuralTube[];
  effectiveMassOffsetKg: number;
} {
  const frame = BIKE_FRAME_SPECS[modelId];
  const adj = context.fitAdjustments ?? DEFAULT_FIT_ADJUSTMENTS;
  const frameMaterialId = resolveFrameMaterialId(modelId, context.frameMaterialOverride ?? 'auto');

  const wallScale = Math.max(0.5, Math.min(2.2, context.tubeWallScale ?? 1.0));
  const odScale = Math.max(0.7, Math.min(1.5, context.tubeOdScale ?? 1.0));

  // Reinforced Framebuilding Shells add real outer laminated wall thickness to chassis members
  const hasShell = Boolean(context.frameShellPreset && context.frameShellPreset !== 'off');
  const shellWallBoost = hasShell
    ? context.frameShellThickness === 'thick'
      ? 1.32
      : 1.15
    : 1.0;
  const shellOdBoost = hasShell
    ? context.frameShellThickness === 'thick'
      ? 1.09
      : 1.04
    : 1.0;

  const baseWall = defaultWallMmForMaterial(frameMaterialId);

  const seatDy = (adj.seatHeightMm ?? 0) / 1000;
  const seatDx = (adj.saddleForeAftMm ?? 0) / 1000;
  const barDx = (adj.barReachMm ?? 0) / 1000;
  const barDy = (adj.barRiseMm ?? 0) / 1000;
  const barHalfW = (adj.barWidthMm ?? 0) / 2000;
  const boomDx = (adj.boomLengthMm ?? 0) / 1000;

  const seatTop: Vec3 = [
    frame.seatTop[0] + seatDx,
    Math.max(0.28, frame.seatTop[1] + seatDy),
    frame.seatTop[2],
  ];
  const headTop: Vec3 = [
    frame.headTop[0] + barDx * 0.45,
    Math.max(0.35, frame.headTop[1] + barDy * 0.45),
    frame.headTop[2],
  ];
  const bbDatum: Vec3 = [
    frame.bbDatum[0] + boomDx,
    frame.bbDatum[1],
    frame.bbDatum[2],
  ];

  const sourceTubes = [...frame.tubes, ...physicalSuspensionAndBraceStruts(modelId)];
  const tubes: AdjustedStructuralTube[] = sourceTubes.map((t) => {
    let a: Vec3 = [t.a[0], t.a[1], t.a[2]];
    let b: Vec3 = [t.b[0], t.b[1], t.b[2]];

    if (t.id === 'handlebar') {
      a = [a[0] + barDx, a[1] + barDy, a[2] - barHalfW];
      b = [b[0] + barDx, b[1] + barDy, b[2] + barHalfW];
    } else if (
      Math.abs(boomDx) > 0.002 &&
      (t.id.includes('boom') || t.id.includes('keel') || t.id === 'front_spine')
    ) {
      // Shift the forward-most endpoint of the boom with boomLengthMm
      if (b[0] >= a[0]) {
        b = [b[0] + boomDx, b[1], b[2]];
      } else {
        a = [a[0] + boomDx, a[1], a[2]];
      }
    }

    const isChassis = t.category !== 'cockpit';
    const rawOd = t.odMm ?? 32;
    const odMm = Math.round(rawOd * odScale * (isChassis ? shellOdBoost : 1.0) * 10) / 10;
    const wallMm =
      Math.round(baseWall * wallScale * (isChassis ? shellWallBoost : 1.0) * 100) / 100;

    return {
      ...t,
      a,
      b,
      odMm,
      wallMm,
      materialId: frameMaterialId,
    };
  });

  // Add real cantilevered seatpost extension member when rider raises/shifts saddle significantly
  const seatExtLen = Math.hypot(seatTop[0] - frame.seatTop[0], seatTop[1] - frame.seatTop[1]);
  if (seatExtLen > 0.018) {
    tubes.push({
      id: 'seatpost_ext',
      label: 'Extended seatpost cantilever',
      category: 'main',
      a: [frame.seatTop[0], frame.seatTop[1], frame.seatTop[2]],
      b: seatTop,
      pair: false,
      odMm: Math.round(31.6 * odScale * 10) / 10,
      wallMm: Math.round(Math.max(1.2, baseWall * 0.85 * wallScale) * 100) / 100,
      materialId: frameMaterialId,
    });
  }

  // Add real cantilevered stem/steerer riser member when rider extends bar reach/rise significantly
  const barShiftLen = Math.hypot(barDx, barDy);
  if (barShiftLen > 0.02) {
    const barEnd: Vec3 = [
      frame.headTop[0] + barDx,
      frame.headTop[1] + barDy,
      frame.headTop[2],
    ];
    tubes.push({
      id: 'stem_riser_ext',
      label: 'Extended stem / steerer riser',
      category: 'cockpit',
      a: [frame.headTop[0], frame.headTop[1], frame.headTop[2]],
      b: barEnd,
      pair: false,
      odMm: Math.round(28.6 * odScale * 10) / 10,
      wallMm: Math.round(Math.max(1.3, baseWall * 0.88 * wallScale) * 100) / 100,
      materialId: frameMaterialId,
    });
  }

  // 2P passenger adds realistic seated passenger mass scaled by height
  let effectiveMassOffsetKg = 0;
  if (context.twoSeaterMode && frame.ergo.passengerSeatAnchor) {
    const paxH = context.passengerHeightCm ?? adj.passengerHeightCm ?? 170;
    effectiveMassOffsetKg = Math.round(Math.max(42, Math.min(95, (paxH - 100) * 0.88)));
  }

  return {
    frameMaterialId,
    frontAxle: frame.frontAxle,
    rearAxle: frame.rearAxle,
    bbDatum,
    seatTop,
    headTop,
    frontTrackHalfM: frame.frontTrackHalfM,
    tubes,
    effectiveMassOffsetKg,
  };
}

/**
 * Computes vehicle mass, 3D world Center of Gravity, front/rear weight split, and diagonal
 * inertia tensor via Rust/WASM (`sparky-core`) with transparent TS fallback before WASM init.
 * Enriches payload with `BIKE_FRAME_SPECS`, `MODEL_META`, and `GENERATED_VEHICLE_PHYSICS`.
 */
export function computeVehicleMassReport(
  modelId: BikeModelId,
  twoSeaterMode = false,
  context: StructuralSolveContext = {}
): VehicleMassReport {
  const meta = MODEL_META[modelId];
  const gen = GENERATED_VEHICLE_PHYSICS[modelId];

  if (modelId === 'wheel_00') {
    const specJson = JSON.stringify({
      modelId: 'wheel_00',
      frontAxle: [0, 0.34, 0],
      rearAxle: [0, 0.34, 0],
      bbDatum: [0, 0.34, 0],
      frontWheelR: 0.34,
      rearWheelR: 0.34,
      motorWatts: meta.specs.motorWatts,
      batteryWh: meta.specs.batteryWh,
      generatedBaseline: gen ?? null,
    });
    return computeVehicleMassWasm(specJson);
  }

  const frame = BIKE_FRAME_SPECS[modelId];
  const adjusted = buildAdjustedStructuralModel(modelId, { ...context, twoSeaterMode });
  const specJson = JSON.stringify({
    modelId,
    frontAxle: adjusted.frontAxle,
    rearAxle: adjusted.rearAxle,
    bbDatum: adjusted.bbDatum,
    seatTop: adjusted.seatTop,
    headTop: adjusted.headTop,
    frontWheelR: frame.frontWheelR,
    rearWheelR: frame.rearWheelR,
    frontTrackHalfM: adjusted.frontTrackHalfM,
    motorWatts: meta.specs.motorWatts,
    batteryWh: meta.specs.batteryWh,
    twoSeaterMode,
    materialId: adjusted.frameMaterialId,
    tubes: adjusted.tubes,
    generatedBaseline: gen ?? null,
  });

  const report = computeVehicleMassWasm(specJson);
  if (twoSeaterMode && frame.ergo.passengerSeatAnchor) {
    // Account cleanly for tandem stretch kit + secondary seat hardware mass
    return {
      ...report,
      totalMassKg: Math.round((report.totalMassKg + 3.2) * 100) / 100,
    };
  }
  return report;
}

/**
 * Solves 3D Euler-Bernoulli space-frame Direct Stiffness Method (DSM) stresses, deflection,
 * and ISO 4210 safety factors via Rust/WASM (`sparky-core`) with transparent TS fallback.
 */
export function solveVehicleFrameStructure(
  modelId: Exclude<BikeModelId, 'wheel_00'>,
  loadCase: StructuralLoadCase,
  riderMassKg: number,
  context: StructuralSolveContext = {}
): FrameStructuralReport {
  const adjusted = buildAdjustedStructuralModel(modelId, context);
  const frameMaterialId = adjusted.frameMaterialId;
  const weldProcess =
    frameMaterialId === 'cfrp_ud_t800'
      ? 'carbon_monocoque_bladder'
      : frameMaterialId === 'steel_4130_crmo'
        ? 'tig_4130_purged'
        : 'tig_6061_t6_aged';
  const surfaceRaUm = frameMaterialId === 'cfrp_ud_t800' ? 0.4 : 1.6;
  const totalRiderLoadKg = Math.min(180, riderMassKg + adjusted.effectiveMassOffsetKg);

  const specJson = JSON.stringify({
    modelId,
    frameMaterialId,
    weldProcess,
    surfaceRaUm,
    frontAxle: adjusted.frontAxle,
    rearAxle: adjusted.rearAxle,
    bbDatum: adjusted.bbDatum,
    seatTop: adjusted.seatTop,
    headTop: adjusted.headTop,
    frontTrackHalfM: adjusted.frontTrackHalfM,
    tubes: adjusted.tubes,
  });

  return solveFrameStructureWasm(specJson, loadCase, totalRiderLoadKg);
}

function adviceForStressedTube(tube: TubeStressResult): string {
  const id = tube.id.toLowerCase();
  if (id.includes('seatpost') || id.includes('seat')) {
    return 'Lower seat extension, increase tube wall/OD, or add a seat-stay gusset.';
  }
  if (id.includes('stem') || id.includes('handlebar') || id.includes('head')) {
    return 'Reduce bar reach/rise lever arm or step up steerer/headtube wall thickness.';
  }
  if (id.includes('boom')) {
    return 'Shorten boom extension or increase boom OD / wall thickness.';
  }
  if (id.includes('cargo') || id.includes('keel')) {
    return 'Deepen keel/cargo truss wall or enable the thicker E-Bike frame shell.';
  }
  if (id.includes('mono_stay') || id.includes('swingarm') || id.includes('chainstay')) {
    return 'Increase stay wall/OD, add a triangulating strut, or switch to T800 CFRP / shell.';
  }
  return 'Increase tube wall thickness, OD, or mount a reinforced E-Bike frame shell.';
}

/**
 * Extracts up to `maxCount` (default 2) spatially distinct structural strain hotspots
 * from a live 3D DSM report so the subtle 4-arc red stress-vein indicator ONLY pops
 * when real structural math flags an unsafe (`FoS < 1.35`) or marginal (`FoS < 1.75`) load zone.
 */
export function extractStructuralStrainHotspots(
  report: FrameStructuralReport | null,
  maxCount = 2
): StructuralStrainHotspot[] {
  if (!report || !Array.isArray(report.tubes) || report.tubes.length === 0) return [];

  const candidates = report.tubes
    .filter((t) => Number.isFinite(t.fos) && t.fos < 1.75)
    .sort((a, b) => a.fos - b.fos);

  const selected: StructuralStrainHotspot[] = [];
  for (const tube of candidates) {
    if (selected.length >= maxCount) break;
    // Place the subtle pop marker right beside the stressed tube midpoint (offset slightly up/outward)
    const mx = (tube.a[0] + tube.b[0]) * 0.5;
    const my = (tube.a[1] + tube.b[1]) * 0.5 + 0.048;
    const mz = (tube.a[2] + tube.b[2]) * 0.5 + (tube.a[2] >= 0 ? 0.045 : -0.045);

    const tooClose = selected.some(
      (s) =>
        Math.hypot(s.position[0] - mx, s.position[1] - my, s.position[2] - mz) < 0.16
    );
    if (tooClose) continue;

    selected.push({
      tubeId: tube.id,
      label: tube.label,
      position: [
        Math.round(mx * 1000) / 1000,
        Math.round(my * 1000) / 1000,
        Math.round(mz * 1000) / 1000,
      ],
      fos: Math.round(tube.fos * 100) / 100,
      vonMisesMpa: Math.round(tube.vonMisesMpa * 10) / 10,
      severity: tube.fos < 1.35 ? 'critical' : 'warn',
      advice: adviceForStressedTube(tube),
    });
  }

  return selected;
}
