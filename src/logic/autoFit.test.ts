import assert from 'node:assert/strict';
import test from 'node:test';
import { computeOptimalFitForRider } from './autoFit';
import {
  clearFitProfile,
  createDefaultFitProfile,
  FIT_PROFILE_STORAGE_KEY,
  getModelAdjustments,
  loadFitProfile,
  saveFitProfile,
  withModelAdjustments,
} from './fitProfileStorage';
import { BIKE_FRAME_SPECS } from './frameGeometry';
import { DEFAULT_RIDER_MEASUREMENTS, RIDER_PRESETS, type RiderPresetId } from './riderErgonomics';
import { computeWheelSpinDelta } from './studioMath';

function createMemoryStorage() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
    removeItem: (k: string) => {
      data.delete(k);
    },
  };
}

test('computeOptimalFitForRider resolves pedal extension and keeps knee-to-bar clearance across all 12 vehicles and presets', () => {
  assert.equal(Object.keys(BIKE_FRAME_SPECS).length, 12);
  for (const presetId of ['small', 'average', 'tall'] as RiderPresetId[]) {
    const meas = RIDER_PRESETS[presetId].measurements;
    for (const [id, spec] of Object.entries(BIKE_FRAME_SPECS)) {
      const res = computeOptimalFitForRider(spec.ergo, meas, 0.5);
      assert.ok(res.evaluation.fitScore >= 70, `${id} (${presetId}) score ${res.evaluation.fitScore}`);
      assert.equal(
        res.evaluation.issues.some((i) => i.code === 'pedal_unreachable' || i.code === 'knee_bar_collision'),
        false,
        `${id} (${presetId}) unresolved critical fit issue: ${res.evaluation.issues.map((i) => i.message).join('; ')}`
      );
      if (spec.ergo.postureStyle === 'recumbent' && spec.ergo.footMode === 'pedals') {
        assert.ok(
          Math.abs(res.adjustments.boomLengthMm ?? 0) <= 120,
          `${id} boom out of range`
        );
      }
    }
  }
});

test('computeOptimalFitForRider lifts low-saddle Trail Trike (rtrike_07) to optimal knee extension', () => {
  const res = computeOptimalFitForRider(BIKE_FRAME_SPECS.rtrike_07.ergo, DEFAULT_RIDER_MEASUREMENTS, 0.5);
  assert.ok(
    res.adjustments.seatHeightMm >= 100 && res.adjustments.seatHeightMm <= 150,
    `expected raised seatpost in 100..150 mm, got ${res.adjustments.seatHeightMm}`
  );
  assert.ok(res.evaluation.kneeMaxAngleDeg >= 135 && res.evaluation.kneeMaxAngleDeg <= 156);
  assert.equal(res.evaluation.status, 'optimal');
});

test('fitProfileStorage round-trips, clamps invalid ranges, and recovers from corrupt JSON', () => {
  const store = createMemoryStorage();
  const base = createDefaultFitProfile();
  const updated = withModelAdjustments(
    { ...base, posture01: 0.75, passengerHeightCm: 165 },
    'rtrike_07',
    {
      seatHeightMm: 185,
      barReachMm: -20,
      barRiseMm: 40,
      barWidthMm: 20,
      saddleForeAftMm: 10,
      boomLengthMm: 0,
      passengerHeightCm: 165,
    }
  );
  assert.equal(saveFitProfile(updated, store), true);

  const loaded = loadFitProfile(store);
  assert.equal(loaded.posture01, 0.75);
  assert.equal(loaded.passengerHeightCm, 165);
  assert.equal(getModelAdjustments(loaded, 'rtrike_07').seatHeightMm, 185);
  assert.equal(getModelAdjustments(loaded, 'scrambler_01').seatHeightMm, 0);

  // Corrupt JSON recovers safely
  store.setItem(FIT_PROFILE_STORAGE_KEY, '{not valid json');
  const recovered = loadFitProfile(store);
  assert.equal(recovered.version, 1);
  assert.equal(recovered.riderMeasurements.heightCm, DEFAULT_RIDER_MEASUREMENTS.heightCm);

  clearFitProfile(store);
  assert.equal(store.getItem(FIT_PROFILE_STORAGE_KEY), null);
});

test('computeWheelSpinDelta syncs crank rotation to exact 16T/48T gear ratio', () => {
  const { wheelDeltaRad, crankDeltaRad } = computeWheelSpinDelta(10, 0.1);
  assert.ok(Math.abs(crankDeltaRad / wheelDeltaRad - 16 / 48) < 1e-6);
});
