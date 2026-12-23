import type {
  BudgetEvaluation,
  HardwareProfile,
  HardwareProfileId,
  PipelineStage,
  SceneMetrics,
  ScheduledAgentRun,
  SwarmAgentSpec,
  SwarmAllocationPlan,
} from '../types/studio';

export const HARDWARE_PROFILES: Record<HardwareProfileId, HardwareProfile> = {
  'phone-edge': {
    id: 'phone-edge',
    name: 'Phone Edge Worker',
    deviceClass: 'Mobile SoC (6GB Unified RAM)',
    arch: 'arm64-mobile',
    totalMemoryGb: 6,
    agentMemoryBudgetGb: 2.2,
    cpuCores: 6,
    maxConcurrentAgents: 2,
    gpuBackend: 'WebGPU / Metal Mobile (Low-Power)',
    quantization: 'Q4_K_M',
    thermalCapWatts: 4.5,
    webglPixelRatioCap: 1.5,
    maxTrianglesBudget: 85_000,
  },
  'macbook-pro': {
    id: 'macbook-pro',
    name: 'MacBook Apple Silicon',
    deviceClass: 'M-Series Laptop (16GB Unified RAM)',
    arch: 'darwin-arm64',
    totalMemoryGb: 16,
    agentMemoryBudgetGb: 9.5,
    cpuCores: 10,
    maxConcurrentAgents: 4,
    gpuBackend: 'Metal 3 / WebGPU',
    quantization: 'Q8_0',
    thermalCapWatts: 22,
    webglPixelRatioCap: 2.0,
    maxTrianglesBudget: 250_000,
  },
  'hybrid-cluster': {
    id: 'hybrid-cluster',
    name: 'Hybrid MacBook + Phone Swarm',
    deviceClass: 'LAN Mesh (MacBook Lead + 2 Phone Nodes)',
    arch: 'mesh-arm64',
    totalMemoryGb: 28,
    agentMemoryBudgetGb: 14.0,
    cpuCores: 18,
    maxConcurrentAgents: 5,
    gpuBackend: 'Metal 3 + Edge WebGPU',
    quantization: 'FP16',
    thermalCapWatts: 31,
    webglPixelRatioCap: 2.0,
    maxTrianglesBudget: 400_000,
  },
};

export const SWARM_AGENTS: SwarmAgentSpec[] = [
  {
    id: 'agent-cad-mesh',
    name: 'CAD Mesh Builder',
    role: 'Validates procedural Three.js group topology & manifold joints',
    memoryFootprintGb: 0.9,
    estimatedMs: { 'phone-edge': 680, 'macbook-pro': 240, 'hybrid-cluster': 190 },
    dependsOn: [],
    modelTier: 'Local 1.5B Coder',
    critical: true,
  },
  {
    id: 'agent-pbr-shader',
    name: 'PBR Material & Texture Auditor',
    role: 'Checks SRGBColorSpace, roughness contrast, and RoomEnvironment IBL',
    memoryFootprintGb: 0.75,
    estimatedMs: { 'phone-edge': 540, 'macbook-pro': 185, 'hybrid-cluster': 145 },
    dependsOn: [],
    modelTier: 'Local 1.5B Vision',
    critical: true,
  },
  {
    id: 'agent-kinematics',
    name: 'Kinematics & Explode Solver',
    role: 'Verifies wheel/crank ratios, pedal counter-rotation & explode vectors',
    memoryFootprintGb: 0.65,
    estimatedMs: { 'phone-edge': 490, 'macbook-pro': 160, 'hybrid-cluster': 130 },
    dependsOn: ['agent-cad-mesh'],
    modelTier: 'Deterministic Math + 0.5B',
    critical: true,
  },
  {
    id: 'agent-edge-bundler',
    name: 'Edge Bundle Optimizer',
    role: 'Audits tree-shaken Vite chunks & GPU/CPU memory caps for mobile',
    memoryFootprintGb: 0.85,
    estimatedMs: { 'phone-edge': 760, 'macbook-pro': 260, 'hybrid-cluster': 210 },
    dependsOn: ['agent-cad-mesh', 'agent-pbr-shader'],
    modelTier: 'Local 3B Engineer',
    critical: true,
  },
  {
    id: 'agent-visual-qa',
    name: 'Headless Visual QA Runner',
    role: 'Captures Playwright desktop & mobile frames + DOM accessibility check',
    memoryFootprintGb: 1.15,
    estimatedMs: { 'phone-edge': 1120, 'macbook-pro': 420, 'hybrid-cluster': 310 },
    dependsOn: ['agent-kinematics', 'agent-edge-bundler'],
    modelTier: 'Chromium SwiftShader Probe',
    critical: true,
  },
];

export function createInitialPipelineStages(profileId: HardwareProfileId): PipelineStage[] {
  return [
    {
      id: 'stage-typecheck',
      name: 'TypeScript & Lint Gate',
      command: 'npm run lint',
      dependsOn: [],
      agentId: 'agent-cad-mesh',
      durationMs: { 'phone-edge': 920, 'macbook-pro': 380, 'hybrid-cluster': 320 },
      artifactLabel: '0 type errors',
      status: 'pending',
      outputSummary: 'Strict TS verification across React + Three.js builders',
    },
    {
      id: 'stage-unit-tests',
      name: 'Node Test Suite (Math & Swarm)',
      command: 'npm run test:unit',
      dependsOn: ['stage-typecheck'],
      agentId: 'agent-kinematics',
      durationMs: { 'phone-edge': 610, 'macbook-pro': 210, 'hybrid-cluster': 180 },
      artifactLabel: '12/12 assertions',
      status: 'pending',
      outputSummary: 'Kinematics, damping, DAG scheduler & hardware budget tests',
    },
    {
      id: 'stage-lod-audit',
      name: '3D Mesh & PBR Material Audit',
      command: 'npm run orchestrate -- --profile ' + profileId,
      dependsOn: ['stage-typecheck'],
      agentId: 'agent-pbr-shader',
      durationMs: { 'phone-edge': 740, 'macbook-pro': 290, 'hybrid-cluster': 230 },
      artifactLabel: 'IBL + SRGB verified',
      status: 'pending',
      outputSummary: 'Validates triangle ceiling & procedural texture anisotropy',
    },
    {
      id: 'stage-edge-build',
      name: 'Production Edge Build',
      command: 'npm run build',
      dependsOn: ['stage-unit-tests', 'stage-lod-audit'],
      agentId: 'agent-edge-bundler',
      durationMs: { 'phone-edge': 1450, 'macbook-pro': 540, 'hybrid-cluster': 430 },
      artifactLabel: 'dist/ bundle ready',
      status: 'pending',
      outputSummary: 'Vite production bundle optimized for low-RAM devices',
    },
    {
      id: 'stage-release-gate',
      name: 'Swarm Visual QA & Release Gate',
      command: 'playwright-cli verify --mobile --desktop',
      dependsOn: ['stage-edge-build'],
      agentId: 'agent-visual-qa',
      durationMs: { 'phone-edge': 1180, 'macbook-pro': 460, 'hybrid-cluster': 340 },
      artifactLabel: 'Zero console errors',
      status: 'pending',
      outputSummary: 'Cross-viewport WebGL render & accessibility verification',
    },
  ];
}

export function validatePipelineDag(stages: PipelineStage[]): { valid: boolean; orderedIds: string[] } {
  const byId = new Map(stages.map((s) => [s.id, s]));
  const inDegree = new Map<string, number>();
  const adj = new Map<string, string[]>();

  for (const s of stages) {
    inDegree.set(s.id, 0);
    adj.set(s.id, []);
  }

  for (const s of stages) {
    for (const dep of s.dependsOn) {
      if (!byId.has(dep)) return { valid: false, orderedIds: [] };
      adj.get(dep)!.push(s.id);
      inDegree.set(s.id, (inDegree.get(s.id) ?? 0) + 1);
    }
  }

  const queue: string[] = [];
  for (const [id, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(id);
  }

  const orderedIds: string[] = [];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    orderedIds.push(curr);
    for (const next of adj.get(curr) ?? []) {
      const nextDeg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, nextDeg);
      if (nextDeg === 0) queue.push(next);
    }
  }

  return { valid: orderedIds.length === stages.length, orderedIds };
}

export function planSwarmAllocation(
  profile: HardwareProfile,
  agents: SwarmAgentSpec[],
  thermalThrottlePct = 0
): SwarmAllocationPlan {
  // Thermal throttling reduces concurrency on constrained phone/laptop hardware
  const throttleFactor = Math.max(0.4, 1 - thermalThrottlePct / 100);
  const effectiveConcurrency = Math.max(
    1,
    Math.floor(profile.maxConcurrentAgents * throttleFactor)
  );

  const completed = new Set<string>();
  const remaining = [...agents];
  const waves: ScheduledAgentRun[][] = [];
  let totalPeakMemoryGb = 0;
  let totalEstimatedMs = 0;
  let waveIndex = 0;

  while (remaining.length > 0) {
    const ready = remaining.filter((a) => a.dependsOn.every((dep) => completed.has(dep)));
    if (ready.length === 0) {
      throw new Error('Cyclic dependency detected in swarm agent DAG');
    }

    // Admission control by memory budget and concurrency cap
    const waveRuns: ScheduledAgentRun[] = [];
    let waveMemory = 0;
    let workerSlot = 0;

    for (const candidate of ready) {
      const fitsConcurrency = waveRuns.length < effectiveConcurrency;
      const fitsMemory =
        waveMemory + candidate.memoryFootprintGb <= profile.agentMemoryBudgetGb ||
        waveRuns.length === 0;

      if (fitsConcurrency && fitsMemory) {
        waveMemory += candidate.memoryFootprintGb;
        const estMs = Math.round(candidate.estimatedMs[profile.id] / throttleFactor);
        waveRuns.push({
          agent: candidate,
          status: thermalThrottlePct >= 35 && waveRuns.length > 0 ? 'throttled' : 'queued',
          assignedWorker: workerSlot,
          allocatedMemoryGb: candidate.memoryFootprintGb,
          quantization: profile.quantization,
          estimatedMs: estMs,
          wave: waveIndex,
        });
        workerSlot += 1;
      }
    }

    // Mark scheduled agents as completed for subsequent wave dependency resolution
    const scheduledIds = new Set(waveRuns.map((r) => r.agent.id));
    for (let i = remaining.length - 1; i >= 0; i--) {
      if (scheduledIds.has(remaining[i].id)) {
        completed.add(remaining[i].id);
        remaining.splice(i, 1);
      }
    }

    totalPeakMemoryGb = Math.max(totalPeakMemoryGb, waveMemory);
    const waveMaxMs = waveRuns.reduce((acc, r) => Math.max(acc, r.estimatedMs), 0);
    totalEstimatedMs += waveMaxMs;
    waves.push(waveRuns);
    waveIndex += 1;
  }

  const memoryUtilizationPct = Math.min(
    100,
    Math.round((totalPeakMemoryGb / profile.agentMemoryBudgetGb) * 100)
  );

  return {
    profile,
    effectiveConcurrency,
    totalPeakMemoryGb: Number(totalPeakMemoryGb.toFixed(2)),
    memoryUtilizationPct,
    waves,
    totalEstimatedMs,
    thermalWarning: thermalThrottlePct >= 30 || memoryUtilizationPct >= 88,
  };
}

export function evaluateHardwareBudget(
  profile: HardwareProfile,
  metrics: SceneMetrics | null
): BudgetEvaluation {
  const triangles = metrics?.triangleCount ?? 42_000;
  const triangleUsagePct = Math.round((triangles / profile.maxTrianglesBudget) * 100);
  const withinTriangleBudget = triangles <= profile.maxTrianglesBudget;
  const withinMemoryBudget = profile.agentMemoryBudgetGb >= 1.8;

  const notes: string[] = [];
  if (profile.id === 'phone-edge') {
    notes.push('Quantized Q4_K_M models keep peak RAM under 2.2 GB on mobile SoC.');
    notes.push('Pixel ratio capped at 1.5x to prevent GPU thermal throttling.');
  } else if (profile.id === 'macbook-pro') {
    notes.push('Apple Silicon Metal 3 unified memory supports 4 parallel Q8_0 agents.');
    notes.push('Full 2.0x Retina DPR enabled with 2048px soft shadows.');
  } else {
    notes.push('MacBook coordinates heavy CAD/QA tasks while Phone nodes handle fast lint/math waves.');
  }

  if (!withinTriangleBudget) {
    notes.push('Active 3D assembly exceeds mobile triangle ceiling; enable Wire/LOD decimation.');
  }

  return {
    withinTriangleBudget,
    triangleUsagePct,
    withinMemoryBudget,
    recommendedPixelRatio: metrics?.isSoftwareGl ? 1.0 : profile.webglPixelRatioCap,
    notes,
  };
}
