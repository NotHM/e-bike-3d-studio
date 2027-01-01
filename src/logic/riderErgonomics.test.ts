import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BIKE_FRAME_SPECS,
  computeFrameMetrics,
  diffFrameMetrics,
  generateWorkshopBlueprintSvg,
} from './frameGeometry';
import {
  computeAnthropometrics,
  DEFAULT_FIT_ADJUSTMENTS,
  DEFAULT_RIDER_MEASUREMENTS,
  evaluateRiderFit,
  RIDER_PRESETS,
  solveRiderPose,
  solveTwoBoneIK,
} from './riderErgonomics';

test('solveTwoBoneIK achieves exact target distance and interior angle when reachable', () => {
  const res = solveTwoBoneIK([0, 0, 0], [0.5, 0, 0], 0.3, 0.4, [0, 1, 0]);
  assert.equal(res.reachable, true);
  assert.ok(Math.abs(res.angleDeg - 90) < 0.5);
  assert.ok(Math.abs(res.end[0] - 0.5) < 1e-3);
  assert.ok(res.mid[1] > 0.1);
});

test('solveTwoBoneIK flags unreachable target with stretchRatio > 1', () => {
  const res = solveTwoBoneIK([0, 0, 0], [1.2, 0, 0], 0.4, 0.4, [0, 1, 0]);
  assert.equal(res.reachable, false);
  assert.ok(Math.abs(res.stretchRatio - 1.5) < 0.01);
});

test('computeAnthropometrics scales monotonically across rider presets', () => {
  const small = computeAnthropometrics(RIDER_PRESETS.small.measurements);
  const avg = computeAnthropometrics(RIDER_PRESETS.average.measurements);
  const tall = computeAnthropometrics(RIDER_PRESETS.tall.measurements);
  assert.ok(small.thighLen < avg.thighLen);
  assert.ok(avg.thighLen < tall.thighLen);
  assert.ok(small.upperArmLen < tall.upperArmLen);
});

test('solveRiderPose produces finite 3D joint positions for every bike model', () => {
  for (const spec of Object.values(BIKE_FRAME_SPECS)) {
    const pose = solveRiderPose(spec.ergo, DEFAULT_RIDER_MEASUREMENTS, DEFAULT_FIT_ADJUSTMENTS, 0.4);
    for (const pt of [pose.pelvis, pose.head, pose.handL, pose.handR, pose.kneeL, pose.ankleR]) {
      assert.equal(Number.isFinite(pt[0]), true);
      assert.equal(Number.isFinite(pt[1]), true);
      assert.equal(Number.isFinite(pt[2]), true);
    }
  }
});

test('recumbent, velomobile, aero_tt, and low-saddle diagnostics catch real ergonomic issues accurately', () => {
  // Trail trike factory bench seat sits intentionally low; Bike Fit warns with leg_too_low
  const trailEv = evaluateRiderFit(BIKE_FRAME_SPECS.rtrike_07.ergo, DEFAULT_RIDER_MEASUREMENTS);
  assert.ok(trailEv.issues.some((i) => i.code === 'leg_too_low'));

  // Closed canopy headroom check flags insufficient roof clearance
  const crampedVelo = evaluateRiderFit(
    { ...BIKE_FRAME_SPECS.velomobile_10.ergo, canopyCrownY: 0.856 },
    DEFAULT_RIDER_MEASUREMENTS
  );
  assert.ok(crampedVelo.issues.some((i) => i.code === 'canopy_collision'));

  // Recumbent vertical pedal foot target places toe above ankle on vertical pedal plane
  const recPose = solveRiderPose(BIKE_FRAME_SPECS.rtrike_08.ergo, DEFAULT_RIDER_MEASUREMENTS, DEFAULT_FIT_ADJUSTMENTS, Math.PI * 0.5);
  assert.ok(recPose.toeR[1] > recPose.ankleR[1] + 0.08);
  assert.ok(recPose.toeR[0] > recPose.ankleR[0]);

  // Aero beam TT road bike places elbows on pads, achieves flat tuck and optimal fit score
  const aeroEv = evaluateRiderFit(BIKE_FRAME_SPECS.road_aero_13.ergo, DEFAULT_RIDER_MEASUREMENTS);
  const aeroPose = solveRiderPose(BIKE_FRAME_SPECS.road_aero_13.ergo, DEFAULT_RIDER_MEASUREMENTS, DEFAULT_FIT_ADJUSTMENTS, Math.PI * 0.5);
  assert.equal(aeroEv.issues.length, 0, `road_aero_13 issues: ${aeroEv.issues.map((i) => i.message).join('; ')}`);
  assert.equal(aeroEv.status, 'optimal');
  assert.ok(aeroPose.torsoLeanDeg >= 68 && aeroPose.torsoLeanDeg <= 80, `aero torso lean ${aeroPose.torsoLeanDeg}`);
  assert.ok(Math.abs(aeroPose.elbowR[1] - BIKE_FRAME_SPECS.road_aero_13.ergo.padAnchorRight![1]) < 1e-3);
});

test('all 12 active vehicles compile in BIKE_FRAME_SPECS and non-low-saddle models remain optimal at 175cm', () => {
  assert.equal(Object.keys(BIKE_FRAME_SPECS).length, 12);
  for (const [id, spec] of Object.entries(BIKE_FRAME_SPECS)) {
    if (id === 'rtrike_07') continue; // factory low-saddle trail trike resolved by Auto-Fit
    const ev = evaluateRiderFit(spec.ergo, DEFAULT_RIDER_MEASUREMENTS, DEFAULT_FIT_ADJUSTMENTS);
    assert.equal(
      ev.issues.filter((i) => i.severity === 'critical').length,
      0,
      `${id} has critical issues: ${ev.issues.map((i) => i.message).join('; ')}`
    );
  }
});

test('velomobile 2P, recumbent 2P, and model_y_14 1P/2P passenger poses seat stokers with canopy headroom', () => {
  const { solvePassengerPose } = require('./riderErgonomics');
  const veloPax = solvePassengerPose(BIKE_FRAME_SPECS.velomobile_10.ergo, 170, 0);
  assert.ok(veloPax);
  assert.ok(veloPax.pelvis[1] < 0.5, `velomobile stoker pelvis too high: ${veloPax.pelvis[1]}`);
  assert.ok(veloPax.pelvis[0] < -0.4 && veloPax.pelvis[0] > -0.6);

  const recPax = solvePassengerPose(BIKE_FRAME_SPECS.rtrike_08.ergo, 170, 0);
  assert.ok(recPax);
  assert.ok(recPax.pelvis[0] < -0.7 && recPax.pelvis[1] < 0.52);

  const myEv = evaluateRiderFit(BIKE_FRAME_SPECS.model_y_14.ergo, DEFAULT_RIDER_MEASUREMENTS);
  assert.equal(myEv.status, 'optimal');
  assert.ok((myEv.headroomMm ?? 0) >= 60, `model_y_14 pilot headroom ${myEv.headroomMm} mm`);

  const myPax = solvePassengerPose(BIKE_FRAME_SPECS.model_y_14.ergo, 175, 0);
  assert.ok(myPax);
  const myPaxCrown = BIKE_FRAME_SPECS.model_y_14.ergo.passengerCanopyCrownY!;
  const myPaxHeadroomMm = Math.round((myPaxCrown - (myPax.head[1] + 0.1015 * 1.12)) * 1000);
  assert.ok(myPaxHeadroomMm >= 60, `model_y_14 stoker headroom ${myPaxHeadroomMm} mm`);
});

test('computeFrameMetrics produces valid positive geometry and tube cut-lists for all 12 vehicles', () => {
  for (const id of Object.keys(BIKE_FRAME_SPECS) as Array<keyof typeof BIKE_FRAME_SPECS>) {
    const m = computeFrameMetrics(id);
    assert.ok(m.wheelbaseMm > 1000);
    assert.ok(m.headTubeAngleDeg > 55 && m.headTubeAngleDeg < 95);
    assert.ok(m.tubes.length >= 6);
    assert.ok(m.bespokeBagLiters > 1);
    for (const t of m.tubes) {
      assert.ok(t.lengthMm > 80);
    }
  }
});

test('diffFrameMetrics tracks custom fit adjustments accurately', () => {
  const base = computeFrameMetrics('scrambler_01', DEFAULT_FIT_ADJUSTMENTS);
  const mod = computeFrameMetrics('scrambler_01', {
    seatHeightMm: 25,
    barReachMm: -30,
    barRiseMm: 20,
    barWidthMm: 40,
  });
  const deltas = diffFrameMetrics(base, mod);
  const byKey = Object.fromEntries(deltas.map((d) => [d.key, d.delta]));
  assert.equal(byKey.seatHeightMm, 25);
  assert.equal(byKey.reachMm, -30);
  assert.equal(byKey.stackMm, 20);
  assert.equal(byKey.barWidthMm, 40);
});

test('generateWorkshopBlueprintSvg outputs valid SVG with cut-list and fit metrics', () => {
  const svg = generateWorkshopBlueprintSvg(
    'cruiser_02',
    DEFAULT_RIDER_MEASUREMENTS,
    DEFAULT_FIT_ADJUSTMENTS,
    true,
    true
  );
  assert.equal(svg.startsWith('<?xml'), true);
  assert.ok(svg.includes('<svg '));
  assert.ok(svg.includes('WHEELBASE:'));
  assert.ok(svg.includes('Tube Centerline Cut-List'));
  assert.ok(svg.includes('Ergonomic Verification'));
});
