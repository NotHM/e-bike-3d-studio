import { execSync } from 'node:child_process';
import {
  HARDWARE_PROFILES,
  SWARM_AGENTS,
  createInitialPipelineStages,
  evaluateHardwareBudget,
  planSwarmAllocation,
  validatePipelineDag,
} from '../src/logic/swarmOrchestrator';
import type { HardwareProfileId } from '../src/types/studio';

function parseProfileArg(): HardwareProfileId {
  const idx = process.argv.indexOf('--profile');
  const raw = idx !== -1 ? process.argv[idx + 1] : 'macbook-pro';
  if (raw === 'phone-edge' || raw === 'macbook-pro' || raw === 'hybrid-cluster') {
    return raw;
  }
  return 'macbook-pro';
}

const profileId = parseProfileArg();
const profile = HARDWARE_PROFILES[profileId];
const stages = createInitialPipelineStages(profileId);
const dag = validatePipelineDag(stages);

if (!dag.valid) {
  console.error('Pipeline DAG validation failed.');
  process.exit(1);
}

const plan = planSwarmAllocation(profile, SWARM_AGENTS, 0);
const budget = evaluateHardwareBudget(profile, {
  modelId: 't73',
  partCount: 13,
  meshCount: 112,
  triangleCount: 44_200,
  drawCalls: 112,
  isSoftwareGl: false,
});

console.log(`[Swarm Orchestrator] Profile: ${profile.name} (${profile.arch})`);
console.log(
  `[Swarm Orchestrator] Concurrency: ${plan.effectiveConcurrency} workers | Peak RAM: ${plan.totalPeakMemoryGb}GB / ${profile.agentMemoryBudgetGb}GB | Quant: ${profile.quantization}`
);
console.log(
  `[Swarm Orchestrator] Waves: ${plan.waves.length} | Est. Latency: ${plan.totalEstimatedMs}ms | Tri Budget: ${budget.triangleUsagePct}%`
);

if (!budget.withinTriangleBudget || !budget.withinMemoryBudget) {
  console.error('Hardware budget verification failed.');
  process.exit(1);
}

if (process.argv.includes('--verify')) {
  execSync('npm run lint && npm run test:unit', { stdio: 'inherit' });
}
