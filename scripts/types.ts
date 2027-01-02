import type { BikeModelId } from '../src/types/studio';

export type AuditSeverity = 'critical' | 'warning' | 'info';

export interface GeometryFinding {
  id: string;
  modelId: BikeModelId;
  partId: string;
  partName: string;
  severity: AuditSeverity;
  category:
    | 'floating_component'
    | 'grounding'
    | 'clearance'
    | 'orientation'
    | 'geometry_topology'
    | 'z_fighting'
    | 'overdraw'
    | 'rigging'
    | 'cable_clearance'
    | 'texel_density'
    | 'parametric_stability';
  message: string;
  nearestNeighborPartId?: string;
  gapMeters?: number;
  boundsCenter?: [number, number, number];
  suggestedFix: string;
}

export interface PartAuditSummary {
  partId: string;
  partName: string;
  category: string;
  meshCount: number;
  subClusterCount: number;
  disconnectedClusters: number;
  minY: number;
  maxY: number;
  boundsMin: [number, number, number];
  boundsMax: [number, number, number];
}

export interface ModelAuditReport {
  modelId: BikeModelId;
  timestamp: string;
  partCount: number;
  totalMeshes: number;
  criticalCount: number;
  warningCount: number;
  passed: boolean;
  findings: GeometryFinding[];
  parts: PartAuditSummary[];
}

export interface VisualFinding {
  severity: AuditSeverity;
  partId: string;
  issue: string;
  recommendedFix: string;
  affectedFile: string;
}

export interface VisualObservationReport {
  modelId: BikeModelId;
  timestamp: string;
  modelUsed: string;
  imagesAnalyzed: string[];
  overallAssessment: string;
  visualPass: boolean;
  findings: VisualFinding[];
}

export interface AgentToolCallLog {
  step: number;
  toolName: string;
  args: Record<string, unknown>;
  ok: boolean;
  summary: string;
  durationMs: number;
}

export interface AgentRunRecord {
  runId: string;
  startedAt: string;
  finishedAt?: string;
  status: 'running' | 'completed' | 'failed';
  modelIds: BikeModelId[];
  mode: 'observe_only' | 'observe_and_repair';
  toolLogs: AgentToolCallLog[];
  initialAudits: Record<string, ModelAuditReport>;
  finalAudits: Record<string, ModelAuditReport>;
  visualObservations: Record<string, VisualObservationReport>;
  patchedFiles: string[];
  summary: string;
  error?: string;
}
