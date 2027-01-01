import assert from 'node:assert/strict';
import test from 'node:test';
import { MODEL_ORDER } from '../data/models';
import {
  computeHandlebarGripOffsets,
  getRecommendedHandlebarForModel,
  HANDLEBAR_CATALOG,
  HANDLEBAR_TYPE_ORDER,
} from './handlebarCatalog';

test('all 15 handlebar archetypes are defined with valid ergonomic dimensions and pairing lists', () => {
  assert.equal(HANDLEBAR_TYPE_ORDER.length, 15);
  for (const id of HANDLEBAR_TYPE_ORDER) {
    const spec = HANDLEBAR_CATALOG[id];
    assert.ok(spec, `missing spec for ${id}`);
    assert.ok(spec.defaultWidthMm >= spec.minWidthMm && spec.defaultWidthMm <= spec.maxWidthMm);
    assert.ok(spec.weightGrams >= 200 && spec.weightGrams <= 950);
    assert.ok(spec.clampDiameterMm >= 22.2 && spec.clampDiameterMm <= 48.0);
    assert.equal(spec.clampDiameterMm, spec.clampOdMm);
    assert.ok(spec.description.length > 20);
    assert.ok(spec.recommendedModels.length >= 1, `${id} should have >=1 recommended model`);
  }

  for (const modelId of MODEL_ORDER) {
    const rec = getRecommendedHandlebarForModel(modelId);
    assert.ok(HANDLEBAR_CATALOG[rec], `invalid recommended handlebar ${rec} for ${modelId}`);
  }
  assert.equal(getRecommendedHandlebarForModel('road_aero_13'), 'aero_tt_basebar');
  assert.equal(getRecommendedHandlebarForModel('rtrike_08'), 'uss_twinstick');
  assert.equal(getRecommendedHandlebarForModel('model_y_14'), 'uss_twinstick');
  assert.equal(getRecommendedHandlebarForModel('velomobile_10'), 'velo_tiller');
});

test('computeHandlebarGripOffsets returns symmetric left/right Three.js grip anchors', () => {
  for (const id of HANDLEBAR_TYPE_ORDER) {
    const { leftLocal, rightLocal } = computeHandlebarGripOffsets(id);
    assert.equal(leftLocal[0], rightLocal[0], `${id} forward X must be symmetric`);
    assert.equal(leftLocal[1], rightLocal[1], `${id} vertical Y must be symmetric`);
    assert.equal(leftLocal[2], -rightLocal[2], `${id} lateral Z must mirror around 0`);
    const minHalfZ = id === 'aero_tt_basebar' ? 0.05 : 0.14;
    assert.ok(leftLocal[2] < -minHalfZ, `${id} left grip must be on -Z side (got ${leftLocal[2]})`);
  }

  // BMX High-Rise & V High-Rise must sit noticeably taller than Flat Bar
  const bmx = computeHandlebarGripOffsets('bmx_high_rise');
  const vHigh = computeHandlebarGripOffsets('v_high_rise');
  const flat = computeHandlebarGripOffsets('flat');
  assert.ok(bmx.leftLocal[1] > flat.leftLocal[1] + 0.15);
  assert.ok(vHigh.leftLocal[1] > flat.leftLocal[1] + 0.15);

  // Aero TT, Bullhorn & Road Drop extend forward (+X) relative to stem clamp
  const aeroTt = computeHandlebarGripOffsets('aero_tt_basebar');
  const bull = computeHandlebarGripOffsets('bullhorn');
  const drop = computeHandlebarGripOffsets('road_drop');
  assert.ok(aeroTt.leftLocal[0] > 0.2);
  assert.ok(bull.leftLocal[0] > 0.08);
  assert.ok(drop.leftLocal[0] > 0.05);
});
