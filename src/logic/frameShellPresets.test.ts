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
  resolveEffectiveBbShell,
  SHELL_MATERIAL_FINISHES,
} from './frameShellPresets';

test('all 8 reusable Frame + Fork shell families have graduated walls, galvanic/seal/thermal specs, and white-label copy', () => {
  assert.equal(FRAME_SHELL_PRESET_ORDER.length, 8);
  const banned = /tamobyke|bigniu|gekko|verge|\baww\b|schwalbe|ohlins|sram|boa-g|bosozoku|cervelo|dimond|diamondback|trikeasaurus|ice trikes/i;

  for (const id of FRAME_SHELL_PRESET_ORDER) {
    const preset = FRAME_SHELL_PRESETS[id];
    assert.ok(preset, `missing preset ${id}`);
    assert.ok(preset.wallThicknessMm >= 2.2 && preset.wallThicknessMm <= 6.0);
    assert.ok(preset.wallZonesMm.jointMm >= preset.wallZonesMm.tubeMm);
    assert.ok(preset.wallZonesMm.tubeMm >= preset.wallZonesMm.fairingMm);
    assert.ok(preset.bondlineMm >= 0.15 && preset.bondlineMm <= 0.5);
    assert.ok(preset.estimatedMassKg > 0.3 && preset.estimatedMassKg < 6.0);
    assert.ok(preset.fdmTilesPerHalf >= 1);
    assert.ok(preset.compatibleModels.length >= 2, `shell ${id} should be reusable across >=2 models`);
    assert.ok(preset.forkShell.shroudChordMm >= 48);
    assert.ok(preset.galvanicIsolationVeil.length > 10);
    assert.ok(preset.internalCableTunnels.length > 10);
    assert.ok(preset.batterySealSpec.length > 10);
    assert.ok(preset.coolingVentSpec.length > 10);
    assert.ok(HEADTUBE_SHELL_LABELS[preset.hardwareShells.headtube]);
    assert.ok(BB_SHELL_LABELS[preset.hardwareShells.bbOrSpine]);
    assert.ok(DROPOUT_SHELL_LABELS[preset.hardwareShells.dropout]);
    assert.ok(preset.highlights.length >= 3);

    const blob = `${preset.name} ${preset.tagline} ${preset.forkShell.label} ${preset.highlights.join(' ')}`;
    assert.equal(banned.test(blob), false, `White-label violation in shell preset ${id}`);
  }

  assert.equal(FRAME_SHELL_PRESETS.aero_beam_mono.forkShell.style, 'bayonet_aero');
  assert.equal(FRAME_SHELL_PRESETS.hardware_shell_kit.hardwareShells.bbOrSpine, 'eccentric_tandem_54');
  assert.equal(resolveEffectiveBbShell('trike_keel', 'rtrike_07'), 'bsa_68');
});

test('every active studio vehicle maps to a valid recommended reusable Frame + Fork shell family', () => {
  for (const modelId of MODEL_ORDER) {
    const rec = getRecommendedShellForModel(modelId);
    assert.ok(FRAME_SHELL_PRESETS[rec], `invalid recommended shell ${rec} for ${modelId}`);
  }
  assert.equal(getRecommendedShellForModel('scrambler_01'), 'scrambler_moto');
  assert.equal(getRecommendedShellForModel('cruiser_02'), 'cruiser_swept');
  assert.equal(getRecommendedShellForModel('cargo_05'), 'cargo_spine');
  assert.equal(getRecommendedShellForModel('rtrike_06'), 'trike_keel');
  assert.equal(getRecommendedShellForModel('rtrike_07'), 'trike_keel');
  assert.equal(getRecommendedShellForModel('rtrike_08'), 'recumbent_aero_shell');
  assert.equal(getRecommendedShellForModel('model_y_14'), 'recumbent_aero_shell');
  assert.equal(getRecommendedShellForModel('road_aero_13'), 'aero_beam_mono');
  assert.equal(getRecommendedShellForModel('hubless_09'), 'hubless_mono');
  assert.equal(getRecommendedShellForModel('velomobile_10'), 'hubless_mono');
  assert.equal(getRecommendedShellForModel('cargo_front_11'), 'cargo_spine');
  assert.equal(getRecommendedShellForModel('tandem_12'), 'hardware_shell_kit');
});

test('shell material finishes cover carbon, forged CF, alloy, and translucent X-ray inspection', () => {
  const keys = Object.keys(SHELL_MATERIAL_FINISHES);
  assert.equal(keys.length, 4);
  assert.ok(SHELL_MATERIAL_FINISHES.translucent_inspect.opacity < 0.6);
  assert.ok(SHELL_MATERIAL_FINISHES.alloy_6061.metalness > 0.8);
});
