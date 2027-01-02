import assert from 'node:assert/strict';
import test from 'node:test';
import { BIKE_FRAME_SPECS } from '../../logic/frameGeometry';
import {
  auditBikeManufacturingWithWasm,
  getMaterialRaUmWithWasm,
  initSparkyWasm,
  isSparkyWasmReady,
  solveFrameStructureWithWasm,
} from '../wasmBridge';

test('v5 WASM bridge initializes cleanly and serves physical Ra values', async () => {
  const ok = await initSparkyWasm();
  assert.equal(ok, true);
  assert.equal(isSparkyWasmReady(), true);

  assert.equal(getMaterialRaUmWithWasm('cnc_billet'), 0.8);
  assert.equal(getMaterialRaUmWithWasm('brushed_alloy'), 1.6);
  assert.equal(getMaterialRaUmWithWasm('carbon_twill'), 0.4);
  assert.equal(getMaterialRaUmWithWasm('carbon_ud'), 0.3);
  assert.equal(getMaterialRaUmWithWasm('powder_coat'), 3.2);
  assert.equal(getMaterialRaUmWithWasm('tire_rubber'), 12.5);
  assert.equal(getMaterialRaUmWithWasm('leather_stitch'), 6.4);
  assert.equal(getMaterialRaUmWithWasm('diamond_knurl'), 4.8);
  assert.equal(getMaterialRaUmWithWasm('epoxy_floor'), 0.6);
});

test('v5 solveFrameStructureWithWasm returns real StW ratio, vertical compliance & Basquin S-N fatigue', async () => {
  await initSparkyWasm();
  const roadSpec = BIKE_FRAME_SPECS.road_aero_13;
  const specJson = JSON.stringify({
    modelId: roadSpec.modelId,
    frameMaterialId: 'cfrp_ud_t800',
    weldProcess: 'carbon_monocoque_bladder',
    surfaceRaUm: 0.4,
    frontAxle: roadSpec.frontAxle,
    rearAxle: roadSpec.rearAxle,
    bbDatum: roadSpec.bbDatum,
    seatTop: roadSpec.seatTop,
    headTop: roadSpec.headTop,
    tubes: roadSpec.tubes,
  });

  const rep = solveFrameStructureWithWasm(specJson, 'iso_vertical', 80);
  assert.equal(rep.solver, 'rust_wasm_dsm_3d');
  assert.ok(typeof rep.bbLateralStiffnessNPerMm === 'number' && rep.bbLateralStiffnessNPerMm > 0);
  assert.ok(
    typeof rep.htTorsionalStiffnessNmPerDeg === 'number' && rep.htTorsionalStiffnessNmPerDeg > 0
  );
  assert.ok(typeof rep.frameTubesMassKg === 'number' && rep.frameTubesMassKg > 0.4);
  assert.ok(typeof rep.stwRatioNMmPerKg === 'number' && rep.stwRatioNMmPerKg > 0);
  assert.ok(
    typeof rep.verticalComplianceMmPerKn === 'number' && rep.verticalComplianceMmPerKn > 0
  );
  assert.ok(
    typeof rep.estimatedFatigueCycles === 'number' && rep.estimatedFatigueCycles >= 100_000,
    `Expected ISO 4210 fatigue >= 100,000 cycles, got ${rep.estimatedFatigueCycles}`
  );
  assert.equal(rep.fatiguePassIso4210, true);
  assert.ok(
    typeof rep.hazKnockdownFactor === 'number' &&
      rep.hazKnockdownFactor > 0.5 &&
      rep.hazKnockdownFactor <= 1.0
  );
  assert.equal(rep.hydroformThinningPass, true);
});

test('v5 auditBikeManufacturingWithWasm returns valid score, grade, spoke length & BOM stamp', async () => {
  await initSparkyWasm();
  const spec: Record<string, unknown> = {
    modelId: 'road_aero_13',
    bomRev: 'SPARKY-V5.0-ROAD13',
    frame: {
      construction: 'monocoque_carbon',
      weldProcess: 'carbon_monocoque_bladder',
      buttingEndWallMm: 3.2,
      buttingMidWallMm: 1.8,
      buttLengthMm: 65,
      hydroformMinRatio: 0.92,
      miterFitupMaxMm: 0.1,
      argonBackPurge: false,
      weldFilletLegMm: 4.0,
      postWeldT6Aged: true,
      layupSchedule: '[0/+45/-45/90]s',
      bladderCompactionBar: 7.2,
      maxVoidPct: 0.9,
      reamFaceParallelismMm: 0.03,
      dropoutParallelismDeg: 0.12,
      symmetryToleranceMm: 0.25,
      udhHanger: true,
      internalGuideSleeves: true,
      galvanicEglassVeil: true,
    },
    cockpit: {
      stemProcess: 'monocoque_carbon',
      isCarbonBar: true,
      faceplateFlatnessMm: 0.03,
      boltTorqueNm: 5.5,
      minBendRadiusMm: 78,
      barOdMm: 31.8,
      steererReliefSlot: true,
      steererChamferMm: 0.5,
      ndtScreening: 'tap_and_ultrasonic',
    },
    wheel: {
      rimJoint: 'monocoque_carbon',
      beadSeatRunoutMm: 0.2,
      erdMm: 600,
      erdToleranceMm: 0.25,
      spokeCount: 32,
      crosses: 3,
      hubFlangeDiamDsMm: 45,
      hubFlangeDiamNdsMm: 45,
      flangeOffsetDsMm: 20,
      flangeOffsetNdsMm: 34,
      spokeHoleDiamMm: 2.4,
      flangeThicknessMm: 3.2,
      flangeConcentricityTirMm: 0.02,
      bearingNominalOdMm: 30,
      bearingFitClass: 'H7/k6',
      targetDsTensionN: 1150,
      tensionBalancePct: 3.5,
      stressRelieved: true,
      lateralTrueMaxMm: 0.25,
      radialTrueMaxMm: 0.3,
      spokeProfile: 'butted_20_15_20',
      rolledThreads: true,
      jBendInnerRMm: 3.0,
      nippleAlloy: 'alloy_7075',
      threadEngagementMm: 8.5,
      spokePrepLock: true,
    },
    axleRotorCaliperTolerancesMm: [0.06, 0.05, 0.06, 0.08],
    bbCrankChainlineTolerancesMm: [0.08, 0.06, 0.1, 0.08],
  };

  const res = auditBikeManufacturingWithWasm(spec);
  assert.notEqual(res, null);
  assert.ok(res !== null);
  assert.ok(typeof res.bikeEngScore === 'number' && res.bikeEngScore >= 90);
  assert.ok(res.grade === 'A+' || res.grade === 'A');
  assert.equal(res.pass, true);
  assert.ok(
    typeof res.spokeLengthDsMm === 'number' &&
      res.spokeLengthDsMm > 288 &&
      res.spokeLengthDsMm < 298,
    `Expected 700c 32H 3X spoke length ~291-295 mm, got ${res.spokeLengthDsMm}`
  );
  assert.equal(res.bomRevision, 'SPARKY-V5.0-ROAD13');
  const bomStamp = res.bomStamp as { bomRev: string; specSha256Short: string };
  assert.equal(bomStamp.bomRev, 'SPARKY-V5.0-ROAD13');
  assert.equal(bomStamp.specSha256Short.length, 12);
});
