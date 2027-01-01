import assert from 'node:assert/strict';
import test from 'node:test';
import { BIKE_FRAME_SPECS } from './frameGeometry';
import {
  bakePbrTextureSet,
  computeVehicleMassWasm,
  createWasmCollisionWorld,
  generateInstanceMatrices,
  initSparkyWasm,
  isSparkyWasmReady,
  solveFrameStructureWasm,
  type InstanceGeneratorKind,
  type PbrMaterialKind,
} from '../wasm/wasmBridge';
import type { StructuralLoadCase } from '../types/studio';

test('synchronous TS fallbacks work cleanly before WASM init', () => {
  const tex = bakePbrTextureSet('carbon_twill', 64, 7);
  assert.equal(tex.size, 64);
  assert.equal(tex.albedo.length, 64 * 64 * 4);
  assert.equal(tex.normal.length, 64 * 64 * 4);
  assert.equal(tex.orm.length, 64 * 64 * 4);
  assert.equal(tex.clearcoatNormal.length, 64 * 64 * 4);

  const mass = computeVehicleMassWasm(JSON.stringify(BIKE_FRAME_SPECS.scrambler_01));
  assert.ok(mass.totalMassKg > 8);
  assert.ok(Math.abs(mass.frontWeightPct + mass.rearWeightPct - 100) < 0.1);
});

test('compiled Rust WebAssembly kernel initializes cleanly', async () => {
  const ok = await initSparkyWasm();
  assert.equal(ok, true);
  assert.equal(isSparkyWasmReady(), true);
});

test('WASM bakes deterministic unit-Z-up PBR textures for all 9 material kinds', async () => {
  await initSparkyWasm();
  const kinds: PbrMaterialKind[] = [
    'carbon_twill',
    'carbon_ud',
    'cnc_billet',
    'brushed_alloy',
    'powder_coat',
    'tire_rubber',
    'leather_stitch',
    'diamond_knurl',
    'epoxy_floor',
  ];
  for (const kind of kinds) {
    const a = bakePbrTextureSet(kind, 64, 1337);
    const b = bakePbrTextureSet(kind, 64, 1337);
    assert.equal(a.size, 64);
    assert.equal(a.albedo.length, 64 * 64 * 4);
    assert.equal(a.normal.length, 64 * 64 * 4);
    assert.equal(a.orm.length, 64 * 64 * 4);
    assert.equal(a.clearcoatNormal.length, 64 * 64 * 4);
    assert.equal(a.albedo[128], b.albedo[128]);
    assert.equal(a.normal[128], b.normal[128]);
    for (let i = 0; i < a.normal.length; i += 64) {
      const nx = (a.normal[i] / 255) * 2 - 1;
      const ny = (a.normal[i + 1] / 255) * 2 - 1;
      const nz = (a.normal[i + 2] / 255) * 2 - 1;
      assert.ok(nz > 0.05, `${kind} normal Z must point +Z`);
      assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 0.06, `${kind} normal must be unit length`);
    }
  }
});

test('WASM generates packed 4x4 column-major instance matrices and RGB colors for all 5 kinds', async () => {
  await initSparkyWasm();
  const kinds: InstanceGeneratorKind[] = [
    'fastener_ring',
    'tire_lugs',
    'rotor_bobbins',
    'weld_beads',
    'radial_fins',
  ];
  for (const kind of kinds) {
    const batch = generateInstanceMatrices(kind, {
      count: 10,
      rows: 10,
      radius: 0.08,
      outerR: 0.33,
      tubeR: 0.045,
    });
    assert.ok(batch.count >= 10);
    assert.equal(batch.matrices.length, batch.count * 16);
    assert.equal(batch.colors.length, batch.count * 3);
    for (let i = 0; i < batch.matrices.length; i++) {
      assert.ok(Number.isFinite(batch.matrices[i]));
    }
  }
});

test('WASM computes SI vehicle mass, CoG, weight split & inertia across vehicle families', async () => {
  await initSparkyWasm();
  const models = ['road_aero_13', 'rtrike_08', 'model_y_14', 'scrambler_01', 'cargo_05'] as const;
  for (const id of models) {
    const report = computeVehicleMassWasm(JSON.stringify(BIKE_FRAME_SPECS[id]));
    assert.equal(report.solver, 'rust_wasm');
    assert.equal(report.modelId, id);
    assert.ok(report.totalMassKg > 5 && report.totalMassKg < 120);
    assert.ok(Math.abs(report.frontWeightPct + report.rearWeightPct - 100) < 0.1);
    assert.ok(report.cogWorld[1] > 0.15);
    assert.ok(report.inertiaDiagKgM2[0] > 0);
    assert.ok(report.inertiaDiagKgM2[1] > 0);
    assert.ok(report.inertiaDiagKgM2[2] > 0);
    assert.ok(report.parts.length >= 4);
  }
  const roadMass = computeVehicleMassWasm(JSON.stringify(BIKE_FRAME_SPECS.road_aero_13));
  const modelYMass = computeVehicleMassWasm(JSON.stringify(BIKE_FRAME_SPECS.model_y_14));
  assert.ok(roadMass.totalMassKg < modelYMass.totalMassKg);
});

test('WASM solves real 3D 6-DOF DSM frame stresses across all 4 ISO 4210 load cases', async () => {
  await initSparkyWasm();
  const loadCases: StructuralLoadCase[] = [
    'iso_vertical',
    'bump_25g',
    'brake_10g',
    'motor_torque',
  ];
  const specJson = JSON.stringify(BIKE_FRAME_SPECS.model_y_14);
  let isoPeak = 0;
  let bumpPeak = 0;

  for (const lc of loadCases) {
    const rep = solveFrameStructureWasm(specJson, lc, 80);
    assert.equal(rep.solver, 'rust_wasm_dsm_3d');
    assert.equal(rep.loadCase, lc);
    assert.ok(rep.tubes.length > 0);
    assert.ok(rep.peakVonMisesMpa > 0);
    assert.ok(rep.maxDeflectionMm > 0);
    assert.ok(Number.isFinite(rep.minFos));
    assert.ok(rep.criticalTubeId.length > 0);
    if (lc === 'iso_vertical') isoPeak = rep.peakVonMisesMpa;
    if (lc === 'bump_25g') bumpPeak = rep.peakVonMisesMpa;
  }
  assert.ok(bumpPeak > isoPeak, `Expected 2.5g bump (${bumpPeak} MPa) > iso_vertical (${isoPeak} MPa)`);
});

test('WASM resolves swept collisions with obstacle push-out and floor clamping', async () => {
  await initSparkyWasm();
  const world = createWasmCollisionWorld();
  try {
    world.upsertBoxPart('frame', new Float32Array([0.0, 0.2, -0.1, 0.2, 0.5, 0.1]), [0, 0, 0]);
    world.upsertBoxPart('battery', new Float32Array([0.3, 0.2, -0.05, 0.5, 0.4, 0.05]), [0, 0, 0]);

    const res = world.resolveMovement('battery', [-0.25, 0, 0], 0);
    assert.ok(res.blockedByIds.includes('frame'));
    assert.ok(0.3 + res.resolvedOffset[0] >= 0.194);
    assert.notEqual(res.contactPoint, null);

    const floorRes = world.resolveMovement('battery', [0.1, -0.6, 0], 0);
    assert.ok(Math.abs(0.2 + floorRes.resolvedOffset[1]) < 1e-3);
  } finally {
    world.dispose();
  }
});
