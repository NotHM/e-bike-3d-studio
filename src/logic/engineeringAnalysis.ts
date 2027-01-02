import { GENERATED_VEHICLE_PHYSICS } from '../data/generatedPhysics';
import { MODEL_META } from '../data/models';
import { BIKE_FRAME_SPECS } from './frameGeometry';
import { computeVehicleMassWasm, solveFrameStructureWasm } from '../wasm/wasmBridge';
import type {
  BikeModelId,
  FrameStructuralReport,
  StructuralLoadCase,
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
  zebraCurvature: false,
  loadCase: 'bump_25g',
  riderMassKg: 80,
};

export function resolveFrameMaterialId(
  modelId: Exclude<BikeModelId, 'wheel_00'>
): 'cfrp_ud_t800' | 'al_6061_t6' | 'steel_4130_crmo' {
  if (modelId === 'road_aero_13' || modelId === 'model_y_14' || modelId === 'velomobile_10') {
    return 'cfrp_ud_t800';
  }
  if (modelId === 'cargo_05' || modelId === 'rtrike_08' || modelId === 'hubless_09') {
    return 'al_6061_t6';
  }
  return 'steel_4130_crmo';
}

/**
 * Computes vehicle mass, 3D world Center of Gravity, front/rear weight split, and diagonal
 * inertia tensor via Rust/WASM (`sparky-core`) with transparent TS fallback before WASM init.
 * Enriches payload with `BIKE_FRAME_SPECS`, `MODEL_META`, and `GENERATED_VEHICLE_PHYSICS`.
 */
export function computeVehicleMassReport(
  modelId: BikeModelId,
  twoSeaterMode = false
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
  const specJson = JSON.stringify({
    modelId,
    frontAxle: frame.frontAxle,
    rearAxle: frame.rearAxle,
    bbDatum: frame.bbDatum,
    seatTop: frame.seatTop,
    headTop: frame.headTop,
    frontWheelR: frame.frontWheelR,
    rearWheelR: frame.rearWheelR,
    frontTrackHalfM: frame.frontTrackHalfM,
    motorWatts: meta.specs.motorWatts,
    batteryWh: meta.specs.batteryWh,
    twoSeaterMode,
    materialId: resolveFrameMaterialId(modelId),
    tubes: frame.tubes,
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
  riderMassKg: number
): FrameStructuralReport {
  const frame = BIKE_FRAME_SPECS[modelId];
  const frameMaterialId = resolveFrameMaterialId(modelId);
  const weldProcess =
    frameMaterialId === 'cfrp_ud_t800'
      ? 'carbon_monocoque_bladder'
      : frameMaterialId === 'steel_4130_crmo'
        ? 'tig_4130_purged'
        : 'tig_6061_t6_aged';
  const surfaceRaUm = frameMaterialId === 'cfrp_ud_t800' ? 0.4 : 1.6;
  const specJson = JSON.stringify({
    modelId,
    frameMaterialId,
    weldProcess,
    surfaceRaUm,
    frontAxle: frame.frontAxle,
    rearAxle: frame.rearAxle,
    bbDatum: frame.bbDatum,
    seatTop: frame.seatTop,
    headTop: frame.headTop,
    frontTrackHalfM: frame.frontTrackHalfM,
    tubes: frame.tubes,
  });

  return solveFrameStructureWasm(specJson, loadCase, riderMassKg);
}
