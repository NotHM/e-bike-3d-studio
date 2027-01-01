import { execSync } from 'node:child_process';
import { auditAllBikeModels } from './geometryAudit';
import {
  HARDWARE_PROFILES,
  SWARM_AGENTS,
  createInitialPipelineStages,
  evaluateHardwareBudget,
  planSwarmAllocation,
  validatePipelineDag,
} from '../src/logic/swarmOrchestrator';
import type { BikeModelId, HardwareProfileId } from '../src/types/studio';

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

const audits = auditAllBikeModels();
const reports = Object.values(audits);
const showcaseIds = new Set<BikeModelId>(['hubless_09', 'velomobile_10', 'model_y_14']);
let heaviestStandard = reports[0];
let heaviestShowcase = reports[0];
let totalTris = 0;
for (const r of reports) {
  totalTris += r.triangleCount;
  if (showcaseIds.has(r.modelId as BikeModelId)) {
    if (!showcaseIds.has(heaviestShowcase.modelId as BikeModelId) || r.triangleCount > heaviestShowcase.triangleCount) {
      heaviestShowcase = r;
    }
  } else if (showcaseIds.has(heaviestStandard.modelId as BikeModelId) || r.triangleCount > heaviestStandard.triangleCount) {
    heaviestStandard = r;
  }
}
const avgTriangles = Math.round(totalTris / Math.max(1, reports.length));
const desktopProfile = HARDWARE_PROFILES['macbook-pro'];

const plan = planSwarmAllocation(profile, SWARM_AGENTS, 0);
const budget = evaluateHardwareBudget(profile, {
  modelId: heaviestStandard.modelId as BikeModelId,
  partCount: heaviestStandard.partCount,
  meshCount: heaviestStandard.totalMeshes,
  triangleCount: heaviestStandard.triangleCount,
  drawCalls: heaviestStandard.drawCalls,
  isSoftwareGl: false,
});
const showcaseBudget = evaluateHardwareBudget(desktopProfile, {
  modelId: heaviestShowcase.modelId as BikeModelId,
  partCount: heaviestShowcase.partCount,
  meshCount: heaviestShowcase.totalMeshes,
  triangleCount: heaviestShowcase.triangleCount,
  drawCalls: heaviestShowcase.drawCalls,
  isSoftwareGl: false,
});

console.log(`[Swarm Orchestrator] Profile: ${profile.name} (${profile.arch})`);
console.log(
  `[Swarm Orchestrator] Measured Geometry: avg=${avgTriangles.toLocaleString()} tris | standardMax=${heaviestStandard.triangleCount.toLocaleString()} tris (${heaviestStandard.modelId}) | showcaseMax=${heaviestShowcase.triangleCount.toLocaleString()} tris (${heaviestShowcase.modelId})`
);
console.log(
  `[Swarm Orchestrator] Concurrency: ${plan.effectiveConcurrency} workers | Peak RAM: ${plan.totalPeakMemoryGb}GB / ${profile.agentMemoryBudgetGb}GB | Quant: ${profile.quantization}`
);
console.log(
  `[Swarm Orchestrator] Waves: ${plan.waves.length} | Est. Latency: ${plan.totalEstimatedMs}ms | Standard Budget: ${budget.triangleUsagePct}% | Showcase Budget: ${showcaseBudget.triangleUsagePct}%`
);

if (!budget.withinTriangleBudget || !budget.withinMemoryBudget || !showcaseBudget.withinTriangleBudget) {
  console.error(
    `Hardware budget verification failed (std=${heaviestStandard.triangleCount}/${profile.maxTrianglesBudget}, showcase=${heaviestShowcase.triangleCount}/${desktopProfile.maxTrianglesBudget}).`
  );
  process.exit(1);
}

if (process.argv.includes('--verify')) {
  execSync('bun ./node_modules/typescript/bin/tsc --noEmit && bun run test:unit', {
    stdio: 'inherit',
  });
}
