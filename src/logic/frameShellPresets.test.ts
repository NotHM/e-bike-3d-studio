import assert from 'node:assert/strict';
import test from 'node:test';
import { MODEL_ORDER } from '../data/models';
import {
  BB_SHELL_LABELS,
  DROPOUT_SHELL_LABELS,
  FRAME_SHELL_PRESETS,
  FRAME_SHELL_PRESET_ORDER,
  getRecommendedShellForModel,
  HEADTUBE_SHELL_LABELS,
  SHELL_MATERIAL_FINISHES,
} from './frameShellPresets';

test('all 6 pre-made framebuilding shell presets have valid engineering specs and white-label copy', () => {
  assert.equal(FRAME_SHELL_PRESET_ORDER.length, 6);
  const banned = /tamobyke|bigniu|gekko|verge|\baww\b|schwalbe|ohlins|sram|boa-g|bosozoku/i;

  for (const id of FRAME_SHELL_PRESET_ORDER) {
    const preset = FRAME_SHELL_PRESETS[id];
    assert.ok(preset, `missing preset ${id}`);
    assert.ok(preset.wallThicknessMm >= 2.4 && preset.wallThicknessMm <= 6.0);
    assert.ok(preset.bondlineMm >= 0.15 && preset.bondlineMm <= 0.5);
    assert.ok(preset.estimatedMassKg > 0.3 && preset.estimatedMassKg < 6.0);
    assert.ok(preset.fdmTilesPerHalf >= 1);
    assert.ok(HEADTUBE_SHELL_LABELS[preset.hardwareShells.headtube]);
    assert.ok(BB_SHELL_LABELS[preset.hardwareShells.bbOrSpine]);
    assert.ok(DROPOUT_SHELL_LABELS[preset.hardwareShells.dropout]);
    assert.ok(preset.highlights.length >= 3);

    const blob = `${preset.name} ${preset.tagline} ${preset.highlights.join(' ')}`;
    assert.equal(banned.test(blob), false, `White-label violation in shell preset ${id}`);
  }
});

test('every studio bike/trike model maps to a valid recommended pre-made framebuilding shell', () => {
  for (const modelId of MODEL_ORDER) {
    const rec = getRecommendedShellForModel(modelId);
    assert.ok(FRAME_SHELL_PRESETS[rec], `invalid recommended shell ${rec} for ${modelId}`);
  }
  assert.equal(getRecommendedShellForModel('cargo_05'), 'cargo_spine');
  assert.equal(getRecommendedShellForModel('rtrike_06'), 'trike_keel');
  assert.equal(getRecommendedShellForModel('scrambler_01'), 'moto_cradle');
  assert.equal(getRecommendedShellForModel('moped_03'), 'step_through');
});

test('shell material finishes cover carbon, forged CF, alloy, and translucent X-ray inspection', () => {
  const keys = Object.keys(SHELL_MATERIAL_FINISHES);
  assert.equal(keys.length, 4);
  assert.ok(SHELL_MATERIAL_FINISHES.translucent_inspect.opacity < 0.6);
  assert.ok(SHELL_MATERIAL_FINISHES.alloy_6061.metalness > 0.8);
});
