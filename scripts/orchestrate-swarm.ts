import { execSync } from 'node:child_process';
import { auditAllBikeModels } from '../server/agent/geometryAudit';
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
let heaviest = reports[0];
let totalTris = 0;
for (const r of reports) {
  totalTris += r.triangleCount;
  if (r.triangleCount > heaviest.triangleCount) {
    heaviest = r;
  }
}
const avgTriangles = Math.round(totalTris / Math.max(1, reports.length));

const plan = planSwarmAllocation(profile, SWARM_AGENTS, 0);
const budget = evaluateHardwareBudget(profile, {
  modelId: heaviest.modelId as BikeModelId,
  partCount: heaviest.partCount,
  meshCount: heaviest.totalMeshes,
  triangleCount: heaviest.triangleCount,
  drawCalls: heaviest.drawCalls,
  isSoftwareGl: false,
});

console.log(`[Swarm Orchestrator] Profile: ${profile.name} (${profile.arch})`);
console.log(
  `[Swarm Orchestrator] Measured Geometry: avg=${avgTriangles.toLocaleString()} tris | max=${heaviest.triangleCount.toLocaleString()} tris (${heaviest.modelId}, ${heaviest.drawCalls} draw calls)`
);
console.log(
  `[Swarm Orchestrator] Concurrency: ${plan.effectiveConcurrency} workers | Peak RAM: ${plan.totalPeakMemoryGb}GB / ${profile.agentMemoryBudgetGb}GB | Quant: ${profile.quantization}`
);
console.log(
  `[Swarm Orchestrator] Waves: ${plan.waves.length} | Est. Latency: ${plan.totalEstimatedMs}ms | Tri Budget: ${budget.triangleUsagePct}%`
);

if (!budget.withinTriangleBudget || !budget.withinMemoryBudget) {
  console.error(
    `Hardware budget verification failed (max=${heaviest.triangleCount} vs cap=${profile.maxTrianglesBudget}).`
  );
  process.exit(1);
}

if (process.argv.includes('--verify')) {
  execSync(
    'bun ./node_modules/typescript/bin/tsc --noEmit && bun test src/logic/studioMath.test.ts && bun test src/logic/partPhysics.test.ts && bun test src/logic/swarmOrchestrator.test.ts && bun test server/agent/geometryAudit.test.ts && bun test server/agent/debugWatch.test.ts',
    { stdio: 'inherit' }
  );
}
