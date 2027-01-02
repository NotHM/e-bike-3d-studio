import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  getEffectiveModelMeta,
  isClassicNonElectricModel,
  MODEL_ORDER,
  STUDIO_COLLECTION_VIEWS,
} from '../data/models';
import {
  PART_LIBRARY,
  PART_LIBRARY_BY_ID,
  PART_LIBRARY_CATEGORY_ORDER,
  VEHICLE_INTERFACE_PROFILES,
} from '../data/partLibrary';
import { FRAME_SHELL_PRESET_ORDER } from './frameShellPresets';
import { HANDLEBAR_TYPE_ORDER } from './handlebarCatalog';
import {
  evaluatePartCompatibility,
  getCompatiblePartsForVehicle,
  getCompatibleVehiclesForPart,
} from './partCompatibility';

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const BANNED_BRANDS = /tamobyke|bigniu|gekko|verge|\baww\b|schwalbe|ohlins|sram|boa-g|bosozoku|cervelo|dimond|diamondback|trikeasaurus|ice trikes/i;

test('Lineup matches v3 exact Classics & E-Bikes order with 13 active targets', () => {
  assert.equal(MODEL_ORDER.length, 13);
  assert.deepEqual(
    STUDIO_COLLECTION_VIEWS.classics.items.map((i) => i.modelId),
    ['road_aero_13', 'rtrike_08', 'cargo_front_11', 'tandem_12', 'rtrike_07']
  );
  assert.deepEqual(
    STUDIO_COLLECTION_VIEWS.ebikes.items.map((i) => i.modelId),
    ['cargo_05', 'cruiser_02', 'rtrike_06', 'scrambler_01', 'model_y_14']
  );
  assert.equal(
    STUDIO_COLLECTION_VIEWS.classics.items.some((i) => i.modelId === 'cruiser_02'),
    false,
    'Cruiser / Model H must be removed from Classics'
  );
});

test('Part Library covers all 11 categories, unique IDs/SKUs, white-label copy, and wraps 15 bars + 8 shells + shared Recumbent/Model Y', () => {
  assert.equal(PART_LIBRARY_CATEGORY_ORDER.length, 11);

  const ids = new Set<string>();
  const skus = new Set<string>();

  for (const cat of PART_LIBRARY_CATEGORY_ORDER) {
    const items = PART_LIBRARY.filter((p) => p.category === cat);
    assert.ok(items.length >= 1, `category ${cat} must have >=1 item`);
  }

  for (const item of PART_LIBRARY) {
    assert.equal(ids.has(item.id), false, `duplicate part id: ${item.id}`);
    assert.equal(skus.has(item.sku), false, `duplicate sku: ${item.sku}`);
    ids.add(item.id);
    skus.add(item.sku);
    assert.ok(item.costUsd > 0, `positive costUsd required for ${item.id}`);
    assert.ok(item.massG > 0, `positive massG required for ${item.id}`);
    assert.ok(item.tags.length >= 1, `tags required for ${item.id}`);

    const text = `${item.id} ${item.sku} ${item.name} ${item.shortLabel} ${item.summary} ${item.openStandard ?? ''}`;
    assert.equal(BANNED_BRANDS.test(text), false, `White-label violation in ${item.id}`);

    if (item.scad) {
      const fullPath = path.join(REPO_ROOT, item.scad.file);
      assert.ok(fs.existsSync(fullPath), `Missing OpenSCAD file ${item.scad.file} for ${item.id}`);
      const scadSrc = fs.readFileSync(fullPath, 'utf8');
      const modRe = new RegExp(`^module\\s+${item.scad.moduleName}\\s*\\(`, 'm');
      assert.ok(
        modRe.test(scadSrc),
        `Missing OpenSCAD module ${item.scad.moduleName} in ${item.scad.file} for ${item.id}`
      );
      if (item.scad.exampleFile) {
        assert.ok(
          fs.existsSync(path.join(REPO_ROOT, item.scad.exampleFile)),
          `Missing OpenSCAD example ${item.scad.exampleFile}`
        );
      }
    }
  }

  for (const barId of HANDLEBAR_TYPE_ORDER) {
    assert.ok(PART_LIBRARY_BY_ID[`bar_${barId}`], `missing wrapped handlebar bar_${barId}`);
  }
  for (const shellId of FRAME_SHELL_PRESET_ORDER) {
    assert.ok(PART_LIBRARY_BY_ID[`shell_${shellId}`], `missing wrapped shell shell_${shellId}`);
  }
  assert.ok(PART_LIBRARY_BY_ID.dt_velo_pedal_pod, 'optional velomobile pedal pod must exist');
  assert.ok(PART_LIBRARY_BY_ID.fixture_wheel00_rim_mold, '01 wheel rim mold fixture must exist');
  assert.ok(PART_LIBRARY_BY_ID.fixture_hubless_wheel_molds, 'hubless wheel mold fixture must exist');
  assert.ok(PART_LIBRARY_BY_ID.rec_spine_1p?.supports1PAnd2P);
  assert.deepEqual(PART_LIBRARY_BY_ID.rec_spine_1p?.sharedAcross, ['rtrike_08', 'model_y_14']);
});

test('compatibility matrix evaluates every part x all 13 active targets with valid reasons & adapters', () => {
  assert.equal(Object.keys(VEHICLE_INTERFACE_PROFILES).length, 13);
  for (const modelId of MODEL_ORDER) {
    assert.ok(VEHICLE_INTERFACE_PROFILES[modelId], `missing interface profile for ${modelId}`);
  }

  for (const part of PART_LIBRARY) {
    for (const modelId of MODEL_ORDER) {
      const res = evaluatePartCompatibility(part, modelId);
      assert.ok(
        res.status === 'compatible' ||
          res.status === 'adapter_needed' ||
          res.status === 'incompatible',
        `invalid status for ${part.id} on ${modelId}`
      );
      if (res.status !== 'compatible') {
        assert.ok(
          res.reasons.length >= 1,
          `non-compatible result ${part.id} on ${modelId} must explain why`
        );
      }
      if (res.status === 'adapter_needed') {
        assert.ok(
          res.adapters.length >= 1,
          `adapter_needed result ${part.id} on ${modelId} must specify an adapter`
        );
      }
      assert.ok((res.weightDeltaG ?? 0) >= part.massG);
      assert.ok((res.costDeltaUsd ?? 0) >= part.costUsd);
    }
  }
});

test('Classics non-electric rules prohibit motors/batteries/powered lamps and fix effective metadata', () => {
  const pureClassics = ['road_aero_13', 'rtrike_08', 'cargo_front_11', 'tandem_12', 'rtrike_07'] as const;
  const electricParts = [
    'pwr_48v_720wh_tank',
    'pwr_48v_1440wh_dual_keel',
    'pwr_52v_1080wh_tower',
    'pwr_400v_20kwh_monocoque',
    'my14_keel_battery_960wh',
    'dt_mid_drive_750w',
    'light_ydrl_48v',
    'light_round_caged_12v',
    'wheel_20x4_structural_hub',
  ];

  for (const modelId of pureClassics) {
    assert.equal(isClassicNonElectricModel(modelId), true);
    const meta = getEffectiveModelMeta(modelId, 'classics');
    assert.equal(meta.specs.motorWatts, 0);
    assert.equal(meta.specs.batteryWh, 0);

    for (const partId of electricParts) {
      const res = evaluatePartCompatibility(partId, modelId);
      assert.equal(
        res.status,
        'incompatible',
        `${partId} must be incompatible on Classic ${modelId}`
      );
    }
    const dynamo = evaluatePartCompatibility('light_dynamo_micro_0v', modelId);
    assert.equal(dynamo.status, 'compatible');
  }

  // Trike shell on Classic pedal trike flags BSA mandrel adapter override
  const shell07 = evaluatePartCompatibility('shell_trike_keel', 'rtrike_07');
  assert.equal(shell07.status, 'adapter_needed');
  assert.ok(shell07.adapters.some((a) => a.name.includes('BSA_68')));
});

test('v3 pairings, 15 handlebar clamp checks, adapters & architecture exclusions', () => {
  // Handlebar clamp shims & oversize rejection
  const bmxOnScram = evaluatePartCompatibility('bar_bmx_high_rise', 'scrambler_01');
  assert.equal(bmxOnScram.status, 'adapter_needed');
  assert.ok(bmxOnScram.adapters[0].name.includes('22.2 → 31.8'));

  const motoFatbarOnScram = evaluatePartCompatibility('bar_moto_fatbar', 'scrambler_01');
  assert.equal(motoFatbarOnScram.status, 'adapter_needed');
  assert.equal(motoFatbarOnScram.pairingBadge, 'recommended');
  assert.ok(motoFatbarOnScram.adapters[0].name.includes('28.6 → 31.8'));

  const clipOnHubless = evaluatePartCompatibility('bar_clip_on_sport', 'hubless_09');
  assert.equal(clipOnHubless.status, 'compatible');
  assert.equal(clipOnHubless.pairingBadge, 'recommended');
  assert.equal(evaluatePartCompatibility('bar_clip_on_sport', 'scrambler_01').status, 'incompatible');

  const aeroTtOnRoad = evaluatePartCompatibility('bar_aero_tt_basebar', 'road_aero_13');
  assert.equal(aeroTtOnRoad.status, 'compatible');
  assert.equal(aeroTtOnRoad.pairingBadge, 'recommended');
  assert.equal(evaluatePartCompatibility('bar_aero_tt_basebar', 'cargo_05').status, 'incompatible');

  const bar35OnScram = evaluatePartCompatibility('bar_oversize_35mm_dh', 'scrambler_01');
  assert.equal(bar35OnScram.status, 'incompatible');

  // USS / Tiller trikes
  assert.equal(evaluatePartCompatibility('bar_uss_twinstick', 'rtrike_08').status, 'compatible');
  assert.equal(evaluatePartCompatibility('bar_uss_twinstick', 'model_y_14').status, 'compatible');
  assert.equal(evaluatePartCompatibility('bar_velo_tiller', 'velomobile_10').status, 'compatible');
  assert.equal(evaluatePartCompatibility('bar_flat', 'rtrike_08').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('bar_flat', 'model_y_14').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('bar_flat', 'velomobile_10').status, 'incompatible');

  // Shared Recumbent <-> Model Y & Road Aero Beam compatibility
  assert.equal(evaluatePartCompatibility('rec_spine_1p', 'rtrike_08').status, 'compatible');
  assert.equal(evaluatePartCompatibility('rec_spine_1p', 'model_y_14').status, 'compatible');
  assert.equal(evaluatePartCompatibility('my14_bolt_on_aero_fairing', 'model_y_14').status, 'compatible');
  assert.equal(evaluatePartCompatibility('my14_bolt_on_aero_fairing', 'scrambler_01').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('frame_aero_beam_carbon', 'road_aero_13').status, 'compatible');
  assert.equal(evaluatePartCompatibility('fork_bayonet_aero_700c', 'road_aero_13').status, 'compatible');
  assert.equal(evaluatePartCompatibility('wheel_700c_carbon_disc_rear', 'road_aero_13').status, 'compatible');
  assert.equal(evaluatePartCompatibility('brk_rotor_160_6bolt', 'road_aero_13').status, 'incompatible');

  // Utility Cargo 16" wheels & dual 1440Wh battery pack
  assert.equal(evaluatePartCompatibility('wheel_16x35_utility_cast', 'cargo_05').status, 'compatible');
  assert.equal(evaluatePartCompatibility('pwr_48v_1440wh_dual_keel', 'cargo_05').status, 'compatible');

  // Voltage mismatch on active bikes: 52V & 400V packs rejected on 48V Model T (scrambler_01)
  assert.equal(evaluatePartCompatibility('pwr_52v_1080wh_tower', 'scrambler_01').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('pwr_400v_20kwh_monocoque', 'scrambler_01').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('pwr_48v_720wh_tank', 'hubless_09').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('pwr_400v_20kwh_monocoque', 'hubless_09').status, 'compatible');

  // 12V lamp on 48V -> DC-DC buck adapter
  const lamp12OnScram = evaluatePartCompatibility('light_round_caged_12v', 'scrambler_01');
  assert.equal(lamp12OnScram.status, 'adapter_needed');
  assert.ok(lamp12OnScram.adapters[0].name.includes('DC-DC'));

  // Straight 1-1/8" fork in tapered headtube -> crown-race reducer
  const dualCrownOnCruiser = evaluatePartCompatibility('fork_dual_crown_20', 'cruiser_02');
  assert.equal(dualCrownOnCruiser.status, 'adapter_needed');
  assert.ok(dualCrownOnCruiser.adapters[0].name.includes('Crown-Race Reducer'));

  // Rotors: +20mm spacer vs Centerlock adapter vs 320mm perimeter exclusion
  const rotor180OnCargo = evaluatePartCompatibility('brk_rotor_180_6bolt', 'cargo_front_11');
  assert.equal(rotor180OnCargo.status, 'adapter_needed');
  assert.ok(rotor180OnCargo.adapters[0].name.includes('+20 mm'));

  const rotor220ClOnScram = evaluatePartCompatibility('brk_rotor_220_centerlock', 'scrambler_01');
  assert.equal(rotor220ClOnScram.status, 'adapter_needed');
  assert.ok(rotor220ClOnScram.adapters.some((a) => a.name.includes('Centerlock')));

  // BB / drivetrain reducers & hubless exclusions
  const singleSpeedOnCargo5 = evaluatePartCompatibility('dt_single_speed_gold', 'cargo_05');
  assert.equal(singleSpeedOnCargo5.status, 'adapter_needed');
  assert.ok(singleSpeedOnCargo5.adapters[0].name.includes('T47'));

  assert.equal(evaluatePartCompatibility('dt_iso606_7sp', 'hubless_09').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('dt_velo_pedal_pod', 'velomobile_10').status, 'adapter_needed');
  assert.equal(evaluatePartCompatibility('dt_velo_pedal_pod', 'model_y_14').status, 'incompatible');

  // Wheel axle adapters & spacing delta
  const compactHubOnScram = evaluatePartCompatibility('wheel_hub_m14x135_compact', 'scrambler_01');
  assert.equal(compactHubOnScram.status, 'adapter_needed');
  assert.equal(compactHubOnScram.clearanceDeltasMm?.dropoutSpacingDeltaMm, -40);
  assert.equal(evaluatePartCompatibility('wheel_hubless_17_donut', 'cruiser_02').status, 'incompatible');

  // Standalone hub & mold fixtures
  assert.equal(evaluatePartCompatibility('bar_flat', 'wheel_00').status, 'incompatible');
  assert.equal(evaluatePartCompatibility('pwr_annular_bms_52v', 'wheel_00').status, 'compatible');
  assert.equal(evaluatePartCompatibility('fixture_wheel00_rim_mold', 'wheel_00').status, 'compatible');
  assert.equal(evaluatePartCompatibility('fixture_hubless_wheel_molds', 'hubless_09').status, 'compatible');
  assert.equal(evaluatePartCompatibility('fixture_hubless_wheel_molds', 'cargo_05').status, 'incompatible');
  for (const modelId of MODEL_ORDER) {
    assert.equal(evaluatePartCompatibility('fixture_8020_alignment_jig', modelId).status, 'compatible');
  }
});

test('batch helpers sort consistently and match counts', () => {
  const summary = getCompatiblePartsForVehicle('scrambler_01');
  assert.equal(summary.results.length, PART_LIBRARY.length);
  assert.equal(
    summary.compatibleCount + summary.adapterCount + summary.incompatibleCount,
    PART_LIBRARY.length
  );
  const rank = { compatible: 0, adapter_needed: 1, incompatible: 2 };
  for (let i = 1; i < summary.results.length; i++) {
    assert.ok(rank[summary.results[i].status] >= rank[summary.results[i - 1].status]);
  }
  const vehicles = getCompatibleVehiclesForPart('fixture_8020_alignment_jig');
  assert.equal(vehicles.length, MODEL_ORDER.length);
  assert.ok(vehicles.every((v) => v.status === 'compatible'));
});

test('reusable modular aero platform components share cleanly across Recumbent, Model Y & Velomobile', () => {
  const sharedPlatform = ['rtrike_08', 'model_y_14', 'velomobile_10'] as const;
  const aeroItems = [
    'aero_panoramic_canopy_kit',
    'aero_roadster_tub_flyscreens',
    'aero_streamliner_shell_mast',
    'aero_touring_hardcase_rack',
    'seat_diamond_quilted_bucket',
    'wheel_carbon_aero_discs',
    'frame_twin_roll_hoops',
  ] as const;

  for (const id of aeroItems) {
    const item = PART_LIBRARY_BY_ID[id];
    assert.ok(item, `missing modular aero item ${id}`);
    assert.equal(item.supports1PAnd2P, true, `${id} should support 1P & 2P`);
    for (const modelId of sharedPlatform) {
      assert.ok(item.sharedAcross?.includes(modelId), `${id} should list ${modelId} in sharedAcross`);
      const res = evaluatePartCompatibility(item, modelId);
      assert.ok(
        res.status === 'compatible' || res.status === 'adapter_needed',
        `${id} should be usable on ${modelId} (got ${res.status}: ${res.reasons.join('; ')})`
      );
    }
  }

  // Aero wheel disc covers also fit Model O (rtrike_06) and Trail Trike (rtrike_07)
  for (const trikeId of ['rtrike_06', 'rtrike_07'] as const) {
    assert.ok(PART_LIBRARY_BY_ID.wheel_carbon_aero_discs.sharedAcross?.includes(trikeId));
    assert.equal(evaluatePartCompatibility('wheel_carbon_aero_discs', trikeId).status, 'compatible');
  }

  // Upright/2-wheel vehicles reject recumbent bucket seats
  assert.equal(evaluatePartCompatibility('seat_diamond_quilted_bucket', 'cargo_front_11').status, 'incompatible');
});
