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

test('all 12 bike, trike, and velomobile models achieve optimal rider ergonomics with zero fit issues', () => {
  for (const [id, spec] of Object.entries(BIKE_FRAME_SPECS)) {
    const ev = evaluateRiderFit(spec.ergo, DEFAULT_RIDER_MEASUREMENTS, DEFAULT_FIT_ADJUSTMENTS);
    assert.equal(
      ev.issues.length,
      0,
      `${id} has ergonomic issues: ${ev.issues.map((i) => i.message).join('; ')}`
    );
    assert.equal(ev.status, 'optimal', `${id} expected optimal fit status`);
    assert.ok(ev.fitScore >= 95, `${id} fitScore ${ev.fitScore} < 95`);
  }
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
