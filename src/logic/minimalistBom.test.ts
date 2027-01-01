import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeMinimalistBomSummary,
  EXHAUSTIVE_BOM_ITEMS,
  type VehicleBuildArchitecture,
} from './minimalistBom';

test('minimalist direct-drive achieves >50% part elimination/consolidation across all 8 subsystems', () => {
  const min = computeMinimalistBomSummary('minimalist_direct_drive');
  assert.equal(min.bySubsystem.length, 8);
  assert.ok(min.traditionalTotalParts >= 90);
  assert.ok(min.eliminatedParts > 25);
  assert.ok(min.moldedInFeatures >= 15);
  assert.ok(min.reductionPct >= 55, `Expected >=55% reduction, got ${min.reductionPct}%`);
});

test('safety-critical components (BMS, hydraulic brakes, core frame/fork, lights) are never eliminated', () => {
  const architectures: VehicleBuildArchitecture[] = [
    'minimalist_direct_drive',
    'legal_pedal_ebike',
    'full_emoto',
  ];
  const locked = EXHAUSTIVE_BOM_ITEMS.filter((i) => i.safetyOrLegalLock);
  assert.ok(locked.length >= 6);
  for (const arch of architectures) {
    for (const item of locked) {
      assert.equal(
        item.disposition[arch],
        'core_required',
        `Locked safety item ${item.id} must remain core_required in ${arch}`
      );
    }
  }
});

test('legal pedal e-bike retains pedal drivetrain & torque sensor while minimalist removes them', () => {
  const min = computeMinimalistBomSummary('minimalist_direct_drive');
  const pedal = computeMinimalistBomSummary('legal_pedal_ebike');
  const emoto = computeMinimalistBomSummary('full_emoto');

  const getDisp = (s: ReturnType<typeof computeMinimalistBomSummary>, id: string) =>
    s.items.find((i) => i.id === id)?.activeDisposition;

  assert.equal(getDisp(min, 'dt_pedals_gears'), 'eliminated');
  assert.equal(getDisp(pedal, 'dt_pedals_gears'), 'core_required');
  assert.equal(getDisp(pedal, 'cockpit_pedal_sensor'), 'core_required');
  assert.equal(getDisp(emoto, 'dt_emoto_jackshaft'), 'core_required');
  assert.ok(min.coreRequiredParts < pedal.coreRequiredParts);
  assert.ok(pedal.coreRequiredParts < emoto.coreRequiredParts);
});
