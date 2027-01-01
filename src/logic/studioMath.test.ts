import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPhi,
  clampRadius,
  computeExplodedPosition,
  computeSphericalPosition,
  computeWheelSpinDelta,
  dampScalar,
  filterParts,
  stepDriveSpeed,
} from './studioMath';
import type { BikePartMeta } from '../types/studio';

test('clampPhi and clampRadius enforce safe orbit bounds', () => {
  assert.equal(clampPhi(0.01), 0.15);
  assert.ok(clampPhi(3.0) <= Math.PI * 0.495);
  assert.equal(clampRadius(0.5), 1.2);
  assert.equal(clampRadius(10.0), 6.2);
});

test('computeSphericalPosition places camera accurately at front preset', () => {
  const pos = computeSphericalPosition({
    theta: 0,
    phi: Math.PI / 2,
    radius: 3,
    target: [0, 0.5, 0],
  });
  assert.ok(Math.abs(pos[0] - 0) < 1e-6);
  assert.ok(Math.abs(pos[1] - 0.5) < 1e-6);
  assert.ok(Math.abs(pos[2] - 3) < 1e-6);
});

test('dampScalar converges monotonically toward target regardless of dt', () => {
  let val = 0;
  for (let i = 0; i < 60; i++) {
    val = dampScalar(val, 10, 8, 1 / 60);
  }
  assert.ok(val > 9.9 && val <= 10.0);
  assert.equal(dampScalar(4, 10, 8, 0), 4);
});

test('computeExplodedPosition clamps factor and offsets linearly', () => {
  assert.deepEqual(computeExplodedPosition([1, 2, 3], [2, -1, 0.5], 0.5), [2, 1.5, 3.25]);
  assert.deepEqual(computeExplodedPosition([1, 2, 3], [2, -1, 0.5], 2.0), [3, 1, 3.5]);
});

test('stepDriveSpeed and computeWheelSpinDelta follow drive kinematics', () => {
  const speed = stepDriveSpeed(0, true, 28.4, 0.5);
  assert.ok(speed > 15 && speed < 28.4);

  const stopped = stepDriveSpeed(0.02, false, 28.4, 0.2);
  assert.equal(stopped, 0);

  const spin = computeWheelSpinDelta(20, 0.016);
  assert.ok(spin.wheelDeltaRad < 0);
  assert.ok(Math.abs(spin.crankDeltaRad - spin.wheelDeltaRad * (16 / 48)) < 1e-9);
});

test('filterParts filters by query and category accurately', () => {
  const sample: BikePartMeta[] = [
    {
      id: '1',
      name: 'Dual-Crown Fork',
      category: 'Suspension',
      desc: 'Front fork',
      priceUsd: 240,
      subcomponents: [
        { id: '1a', name: 'Chrome Stanchions', role: 'Telescopic slider tubes', priceUsd: 240 },
      ],
      visible: true,
    },
    {
      id: '2',
      name: '48V Battery',
      category: 'Powertrain',
      desc: 'Lithium pack',
      priceUsd: 520,
      subcomponents: [
        { id: '2a', name: '21700 Cell Array', role: 'Stores electrical energy', priceUsd: 520 },
      ],
      visible: true,
    },
  ];
  assert.equal(filterParts(sample, '', 'All').length, 2);
  assert.equal(filterParts(sample, 'fork', 'All').length, 1);
  assert.equal(filterParts(sample, '', 'Powertrain')[0].id, '2');
  assert.equal(filterParts(sample, 'fork', 'Powertrain').length, 0);
  assert.equal(filterParts(sample, 'stanchions', 'All').length, 1);
});
