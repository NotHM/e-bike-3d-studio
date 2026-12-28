import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HARDWARE_PROFILES,
  SWARM_AGENTS,
  createInitialPipelineStages,
  evaluateHardwareBudget,
  planSwarmAllocation,
  validatePipelineDag,
} from './swarmOrchestrator';

test('validatePipelineDag produces valid topological ordering', () => {
  const stages = createInitialPipelineStages('macbook-pro');
  const res = validatePipelineDag(stages);
  assert.equal(res.valid, true);
  assert.equal(res.orderedIds.length, stages.length);
  assert.equal(res.orderedIds[0], 'stage-typecheck');
  assert.equal(res.orderedIds[res.orderedIds.length - 1], 'stage-release-gate');
});

test('planSwarmAllocation respects phone-edge RAM and concurrency caps', () => {
  const phonePlan = planSwarmAllocation(HARDWARE_PROFILES['phone-edge'], SWARM_AGENTS, 0);
  assert.equal(phonePlan.effectiveConcurrency, 2);
  assert.ok(phonePlan.totalPeakMemoryGb <= HARDWARE_PROFILES['phone-edge'].agentMemoryBudgetGb);
  assert.ok(phonePlan.waves.length >= 3);

  const macPlan = planSwarmAllocation(HARDWARE_PROFILES['macbook-pro'], SWARM_AGENTS, 0);
  assert.equal(macPlan.effectiveConcurrency, 4);
  assert.ok(macPlan.totalEstimatedMs < phonePlan.totalEstimatedMs);
});

test('thermal throttling reduces effective concurrency and flags warning', () => {
  const throttled = planSwarmAllocation(HARDWARE_PROFILES['macbook-pro'], SWARM_AGENTS, 50);
  assert.equal(throttled.effectiveConcurrency, 2);
  assert.equal(throttled.thermalWarning, true);
});

test('evaluateHardwareBudget flags high triangle counts on phone-edge', () => {
  const overBudget = evaluateHardwareBudget(HARDWARE_PROFILES['phone-edge'], {
    modelId: 'cruiser_02',
    partCount: 14,
    meshCount: 120,
    triangleCount: 95_000,
    drawCalls: 95,
    isSoftwareGl: false,
  });
  assert.equal(overBudget.withinTriangleBudget, false);
  assert.ok(overBudget.triangleUsagePct > 100);

  const macBudget = evaluateHardwareBudget(HARDWARE_PROFILES['macbook-pro'], {
    modelId: 'cruiser_02',
    partCount: 14,
    meshCount: 120,
    triangleCount: 95_000,
    drawCalls: 95,
    isSoftwareGl: false,
  });
  assert.equal(macBudget.withinTriangleBudget, true);
});
