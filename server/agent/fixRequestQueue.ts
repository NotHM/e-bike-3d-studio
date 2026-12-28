import fs from 'node:fs';
import path from 'node:path';
import type { BikeModelId } from '../../src/types/studio';
import { auditBikeModelGeometry } from './geometryAudit';

export interface PartFixRequestInput {
  modelId: BikeModelId;
  partId: string;
  partName: string;
  category?: string;
  desc?: string;
  userNote?: string;
  twoSeaterMode?: boolean;
  steerDeg?: number;
  isMoved?: boolean;
  collidingWith?: string[];
  boundsSummary?: string;
}

export interface PartFixRequestRecord extends PartFixRequestInput {
  id: string;
  timestamp: string;
  builderFile: string;
  auditPassed: boolean;
  auditFindingsCount: number;
  relevantFindings: string[];
  promptForAgent: string;
  dispatchedTo: string[];
}

const BUILDER_FILE_BY_MODEL: Record<BikeModelId, string> = {
  wheel_00: 'src/three/builders/buildStructuralWheel00.ts',
  scrambler_01: 'src/three/builders/buildTamobykeT73.ts',
  cruiser_02: 'src/three/builders/buildBigniuChopper.ts',
  moped_03: 'src/three/builders/buildS7Moped.ts',
  pitbike_04: 'src/three/builders/buildMT1DirtBike.ts',
  cargo_05: 'src/three/builders/buildAWWCargoMoped.ts',
  rtrike_06: 'src/three/builders/buildAVReverseTrike.ts',
  rtrike_07: 'src/three/builders/buildStealthTrike.ts',
  rtrike_08: 'src/three/builders/buildGekkoTrike.ts',
  hubless_09: 'src/three/builders/buildVergeTS.ts',
};

const FIX_QUEUE_FILENAME = '.agent-fix-requests.json';

function readQueueFile(rootDir: string): PartFixRequestRecord[] {
  const filePath = path.resolve(rootDir, FIX_QUEUE_FILENAME);
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PartFixRequestRecord[]) : [];
  } catch {
    return [];
  }
}

export function listPartFixRequests(rootDir = process.cwd()): PartFixRequestRecord[] {
  return readQueueFile(rootDir);
}

export function clearPartFixRequests(rootDir = process.cwd()): void {
  const filePath = path.resolve(rootDir, FIX_QUEUE_FILENAME);
  if (fs.existsSync(filePath)) {
    fs.writeFileSync(filePath, '[]\n', 'utf8');
  }
}

/**
 * Records a user-triggered DEBUG "Fix" request for a specific bike component, enriches it
 * with headless geometry audit diagnostics & builder file location, saves it to
 * `.agent-fix-requests.json`, logs to stdout, and optionally forwards to Antigravity
 * ConversationService when env credentials (`ANTIGRAVITY_LS_ADDRESS` + `ANTIGRAVITY_CSRF_TOKEN`) are configured.
 */
export async function submitPartFixRequest(
  input: PartFixRequestInput,
  rootDir = process.cwd()
): Promise<PartFixRequestRecord> {
  const audit = auditBikeModelGeometry(input.modelId);
  const builderFile = BUILDER_FILE_BY_MODEL[input.modelId];

  const relevantFindings = audit.findings
    .filter(
      (f) =>
        f.partId === input.partId ||
        f.message.toLowerCase().includes(input.partId.toLowerCase()) ||
        (input.collidingWith ?? []).includes(f.partId ?? '')
    )
    .map((f) => `[${f.severity}] ${f.category}: ${f.message}`);

  const lines: string[] = [
    `Fix request on ${input.modelId} part "${input.partName}" (${input.partId})`,
    `- Builder file: ${builderFile}`,
    `- Seat config: ${input.twoSeaterMode ? '2P Extended (2-seater)' : '1P Solo'}, Steer: ${input.steerDeg ?? 0}°`,
  ];
  if (input.desc) lines.push(`- Part description: ${input.desc}`);
  if (input.userNote?.trim()) lines.push(`- User note: ${input.userNote.trim()}`);
  if (input.boundsSummary) lines.push(`- 3D bounds: ${input.boundsSummary}`);
  if (input.collidingWith && input.collidingWith.length > 0) {
    lines.push(`- Active collisions reported in UI: ${input.collidingWith.join(', ')}`);
  }
  if (relevantFindings.length > 0) {
    lines.push(`- Geometry audit findings:\n  ${relevantFindings.join('\n  ')}`);
  } else {
    lines.push(
      `- Geometry audit: ${audit.passed ? 'passed connectivity & grounding checks' : `${audit.criticalCount} critical, ${audit.warningCount} warning findings overall`}`
    );
  }
  const promptForAgent = lines.join('\n');

  const dispatchedTo: string[] = ['file:.agent-fix-requests.json', 'stdout'];

  // Optional native Antigravity LS dispatch if IDE env variables + flag are active
  const lsAddr = process.env.ANTIGRAVITY_LS_ADDRESS;
  const csrfToken = process.env.ANTIGRAVITY_CSRF_TOKEN;
  if (lsAddr && csrfToken && process.env.ENABLE_ANTIGRAVITY_DISPATCH === 'true') {
    try {
      const resp = await fetch(
        `${lsAddr.replace(/\/+$/, '')}/exa.antigravity_service.ConversationService/CreateConversation`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Codeium-Csrf-Token': csrfToken,
          },
          signal: AbortSignal.timeout(2500),
          body: JSON.stringify({
            title: `Fix ${input.modelId}:${input.partId}`,
            initialPrompt: promptForAgent,
          }),
        }
      );
      if (resp.ok) {
        dispatchedTo.push('antigravity:ConversationService');
      }
    } catch {
      // Non-fatal: queue file & stdout already recorded the fix request
    }
  }

  const record: PartFixRequestRecord = {
    ...input,
    id: `fix_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    builderFile,
    auditPassed: audit.passed,
    auditFindingsCount: audit.findings.length,
    relevantFindings,
    promptForAgent,
    dispatchedTo,
  };

  const existing = readQueueFile(rootDir);
  const next = [record, ...existing].slice(0, 50);
  fs.writeFileSync(path.resolve(rootDir, FIX_QUEUE_FILENAME), `${JSON.stringify(next, null, 2)}\n`, 'utf8');

  console.log(`\n[PART FIX REQUEST -> AGENT] ${record.id}\n${promptForAgent}\n`);
  return record;
}
