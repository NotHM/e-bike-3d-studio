import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeHandlebarGripOffsets,
  HANDLEBAR_CATALOG,
  HANDLEBAR_TYPE_ORDER,
} from './handlebarCatalog';

test('all 9 handlebar types from the visual guide are defined with valid ergonomic dimensions', () => {
  assert.equal(HANDLEBAR_TYPE_ORDER.length, 9);
  for (const id of HANDLEBAR_TYPE_ORDER) {
    const spec = HANDLEBAR_CATALOG[id];
    assert.ok(spec, `missing spec for ${id}`);
    assert.ok(spec.defaultWidthMm >= spec.minWidthMm && spec.defaultWidthMm <= spec.maxWidthMm);
    assert.ok(spec.weightGrams >= 200 && spec.weightGrams <= 950);
    assert.ok(spec.clampDiameterMm >= 22.2 && spec.clampDiameterMm <= 35.0);
    assert.ok(spec.description.length > 20);
  }
});

test('computeHandlebarGripOffsets returns symmetric left/right Three.js grip anchors', () => {
  for (const id of HANDLEBAR_TYPE_ORDER) {
    const { leftLocal, rightLocal } = computeHandlebarGripOffsets(id);
    assert.equal(leftLocal[0], rightLocal[0], `${id} forward X must be symmetric`);
    assert.equal(leftLocal[1], rightLocal[1], `${id} vertical Y must be symmetric`);
    assert.equal(leftLocal[2], -rightLocal[2], `${id} lateral Z must mirror around 0`);
    assert.ok(leftLocal[2] < -0.15, `${id} left grip must be on -Z side`);
  }

  // BMX High-Rise & V High-Rise must sit noticeably taller than Flat Bar
  const bmx = computeHandlebarGripOffsets('bmx_high_rise');
  const vHigh = computeHandlebarGripOffsets('v_high_rise');
  const flat = computeHandlebarGripOffsets('flat');
  assert.ok(bmx.leftLocal[1] > flat.leftLocal[1] + 0.15);
  assert.ok(vHigh.leftLocal[1] > flat.leftLocal[1] + 0.15);

  // Bullhorn & Road Drop extend forward (+X) relative to stem clamp
  const bull = computeHandlebarGripOffsets('bullhorn');
  const drop = computeHandlebarGripOffsets('road_drop');
  assert.ok(bull.leftLocal[0] > 0.08);
  assert.ok(drop.leftLocal[0] > 0.05);
});
