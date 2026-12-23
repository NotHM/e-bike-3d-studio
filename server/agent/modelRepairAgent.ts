import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  FunctionDeclaration,
  ThinkingLevel,
  Type,
  type Content,
  type GenerateContentResponse,
} from '@google/genai';
import { MODEL_ORDER } from '../../src/data/models';
import type { BikeModelId } from '../../src/types/studio';
import { GEMINI_AGENT_MODEL, createServerGeminiClient } from './geminiClient';
import { auditBikeModelGeometry } from './geometryAudit';
import type { AgentRunRecord, AgentToolCallLog, ModelAuditReport } from './types';
import { captureLiveModelViews, observeModelVisually } from './visualObserver';

const execFileAsync = promisify(execFile);

const PROJECT_ROOT = path.resolve(process.cwd());
const ALLOWED_SOURCE_ROOT = path.resolve(PROJECT_ROOT, 'src', 'three');

const runStore = new Map<string, AgentRunRecord>();

export function listAgentRuns(): AgentRunRecord[] {
  return Array.from(runStore.values()).sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt)
  );
}

export function getAgentRun(runId: string): AgentRunRecord | undefined {
  return runStore.get(runId);
}

export function resolveSafeThreeSourcePath(relPath: string): string {
  const cleaned = relPath.replace(/^\/+/, '');
  const resolved = path.resolve(PROJECT_ROOT, cleaned);
  if (!resolved.startsWith(ALLOWED_SOURCE_ROOT + path.sep)) {
    throw new Error(`Access confined to src/three/: ${relPath}`);
  }
  if (!resolved.endsWith('.ts')) {
    throw new Error(`Only .ts modules under src/three/ may be accessed: ${relPath}`);
  }
  return resolved;
}

const TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'audit_model_geometry',
    description:
      'Execute headless Three.js bounding-box connectivity, grounding, clearance, Euler pitch, and ExtrudeGeometry self-intersection audit for a given bike model.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        modelId: {
          type: Type.STRING,
          description: `One of: ${MODEL_ORDER.join(', ')}`,
        },
      },
      required: ['modelId'],
    },
  },
  {
    name: 'capture_and_observe_model',
    description:
      'Capture live Side and 3/4 screenshots from the running app (or inspect uploaded reference screenshots) and run Gemini Vision analysis.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        modelId: {
          type: Type.STRING,
          description: `One of: ${MODEL_ORDER.join(', ')}`,
        },
        captureLive: {
          type: Type.BOOLEAN,
          description: 'Whether to capture fresh Side and 3/4 View screenshots via headless Chromium.',
        },
      },
      required: ['modelId'],
    },
  },
  {
    name: 'read_builder_file',
    description: 'Read a TypeScript file under src/three/ (e.g. src/three/builders/buildS7Moped.ts).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        relativePath: {
          type: Type.STRING,
          description: 'Relative path inside src/three/',
        },
      },
      required: ['relativePath'],
    },
  },
  {
    name: 'patch_builder_file',
    description:
      'Apply an exact surgical replacement inside a src/three/*.ts file to fix observed geometry defects. Never modifies UI files.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        relativePath: { type: Type.STRING },
        targetText: { type: Type.STRING },
        replacementText: { type: Type.STRING },
        rationale: { type: Type.STRING },
      },
      required: ['relativePath', 'targetText', 'replacementText', 'rationale'],
    },
  },
  {
    name: 'verify_build_and_tests',
    description: 'Run TypeScript typecheck (tsc --noEmit) and pure unit tests to validate all patches.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
];

function isValidBikeModelId(v: unknown): v is BikeModelId {
  return typeof v === 'string' && (MODEL_ORDER as string[]).includes(v);
}

export async function runModelRepairAgent(opts: {
  modelIds: BikeModelId[];
  mode: 'observe_only' | 'observe_and_repair';
  baseUrl?: string;
  maxTurns?: number;
}): Promise<AgentRunRecord> {
  const runId = `run-${crypto.randomUUID().slice(0, 8)}`;
  const record: AgentRunRecord = {
    runId,
    startedAt: new Date().toISOString(),
    status: 'running',
    modelIds: opts.modelIds,
    mode: opts.mode,
    toolLogs: [],
    initialAudits: {},
    finalAudits: {},
    visualObservations: {},
    patchedFiles: [],
    summary: '',
  };
  runStore.set(runId, record);

  try {
    // Seed initial deterministic geometry audits before Gemini tool loop
    for (const id of opts.modelIds) {
      record.initialAudits[id] = auditBikeModelGeometry(id);
    }

    const ai = createServerGeminiClient();
    const maxTurns = Math.min(Math.max(opts.maxTurns ?? 10, 2), 16);

    const systemInstruction =
      opts.mode === 'observe_only'
        ? 'You are a 3D E-Bike CAD Inspection Agent. Use your tools to audit model geometry and visually inspect renders, then return a crisp final report. Do NOT call patch_builder_file in observe_only mode.'
        : 'You are an autonomous 3D E-Bike CAD Observation & Repair Agent. First audit and observe each requested model, read the builder source under src/three/, apply surgical patches via patch_builder_file to fix every floating part, missing bracket/stay, bad Euler windscreen angle, or self-intersecting shape, verify with verify_build_and_tests and re-audit until 0 critical/warning findings remain.';

    const initialPrompt =
      `Run a ${opts.mode} cycle for models: ${opts.modelIds.join(', ')}.\n` +
      `Initial deterministic geometry audit summary:\n` +
      JSON.stringify(
        Object.fromEntries(
          Object.entries(record.initialAudits).map(([k, v]) => [
            k,
            {
              passed: v.passed,
              critical: v.criticalCount,
              warnings: v.warningCount,
              findings: v.findings,
            },
          ])
        ),
        null,
        2
      );

    const contents: Content[] = [{ role: 'user', parts: [{ text: initialPrompt }] }];
    let step = 0;

    for (let turn = 0; turn < maxTurns; turn++) {
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: GEMINI_AGENT_MODEL,
        contents,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
          tools: [{ functionDeclarations: TOOL_DECLARATIONS }],
        },
      });

      const assistantContent = response.candidates?.[0]?.content;
      if (assistantContent) {
        contents.push(assistantContent);
      }

      const calls = response.functionCalls ?? [];
      if (calls.length === 0) {
        record.summary = (response.text ?? 'Agent completed inspection loop.').trim();
        break;
      }

      const responseParts: Content['parts'] = [];
      for (const call of calls) {
        step += 1;
        const t0 = Date.now();
        const name = call.name ?? 'unknown';
        const args = (call.args ?? {}) as Record<string, unknown>;
        let toolOutput: Record<string, unknown>;
        let ok = true;
        let summary = '';

        try {
          if (name === 'audit_model_geometry') {
            if (!isValidBikeModelId(args.modelId)) {
              throw new Error(`Invalid modelId: ${String(args.modelId)}`);
            }
            const report: ModelAuditReport = auditBikeModelGeometry(args.modelId);
            toolOutput = { report };
            summary = `${args.modelId}: ${report.criticalCount} critical, ${report.warningCount} warning`;
          } else if (name === 'capture_and_observe_model') {
            if (!isValidBikeModelId(args.modelId)) {
              throw new Error(`Invalid modelId: ${String(args.modelId)}`);
            }
            const obs = await observeModelVisually({
              modelId: args.modelId,
              captureLive: args.captureLive !== false,
              baseUrl: opts.baseUrl,
            });
            record.visualObservations[args.modelId] = obs;
            toolOutput = { observation: obs };
            summary = `${args.modelId}: visualPass=${obs.visualPass}, ${obs.findings.length} visual findings`;
          } else if (name === 'read_builder_file') {
            const abs = resolveSafeThreeSourcePath(String(args.relativePath ?? ''));
            const content = await fs.readFile(abs, 'utf8');
            toolOutput = { relativePath: path.relative(PROJECT_ROOT, abs), content };
            summary = `Read ${path.relative(PROJECT_ROOT, abs)} (${content.length} chars)`;
          } else if (name === 'patch_builder_file') {
            if (opts.mode !== 'observe_and_repair') {
              throw new Error('patch_builder_file is disabled in observe_only mode.');
            }
            const abs = resolveSafeThreeSourcePath(String(args.relativePath ?? ''));
            const targetText = String(args.targetText ?? '');
            const replacementText = String(args.replacementText ?? '');
            if (!targetText || targetText === replacementText) {
              throw new Error('targetText must be non-empty and differ from replacementText.');
            }
            const current = await fs.readFile(abs, 'utf8');
            const occurrences = current.split(targetText).length - 1;
            if (occurrences !== 1) {
              throw new Error(`Expected exactly 1 match for targetText in ${args.relativePath}, found ${occurrences}.`);
            }
            await fs.writeFile(abs, current.replace(targetText, replacementText), 'utf8');
            const rel = path.relative(PROJECT_ROOT, abs);
            if (!record.patchedFiles.includes(rel)) {
              record.patchedFiles.push(rel);
            }
            toolOutput = { patched: true, file: rel, rationale: String(args.rationale ?? '') };
            summary = `Patched ${rel}`;
          } else if (name === 'verify_build_and_tests') {
            const tscRes = await execFileAsync('npx', ['--yes', 'tsc', '--noEmit'], {
              cwd: PROJECT_ROOT,
              timeout: 45000,
            });
            const testRes = await execFileAsync(
              'npx',
              ['--yes', 'tsx', '--test', 'src/logic/studioMath.test.ts', 'src/logic/partPhysics.test.ts'],
              { cwd: PROJECT_ROOT, timeout: 45000 }
            );
            toolOutput = {
              lintOk: true,
              testsOk: true,
              stdout: `${tscRes.stdout}\n${testRes.stdout}`.trim(),
            };
            summary = 'TypeScript & unit tests passed';
          } else {
            throw new Error(`Unknown agent tool: ${name}`);
          }
        } catch (err) {
          ok = false;
          const msg = err instanceof Error ? err.message : String(err);
          toolOutput = { error: msg };
          summary = `Error: ${msg}`;
        }

        const logEntry: AgentToolCallLog = {
          step,
          toolName: name,
          args,
          ok,
          summary,
          durationMs: Date.now() - t0,
        };
        record.toolLogs.push(logEntry);

        responseParts.push({
          functionResponse: {
            id: call.id,
            name,
            response: toolOutput,
          },
        });
      }

      contents.push({ role: 'user', parts: responseParts });
    }

    for (const id of opts.modelIds) {
      record.finalAudits[id] = auditBikeModelGeometry(id);
    }

    if (!record.summary) {
      record.summary = `Completed ${record.toolLogs.length} tool step(s) across ${opts.modelIds.length} model(s).`;
    }
    record.status = 'completed';
    record.finishedAt = new Date().toISOString();
    return record;
  } catch (err) {
    record.status = 'failed';
    record.error = err instanceof Error ? err.message : String(err);
    record.finishedAt = new Date().toISOString();
    throw err;
  }
}

export { captureLiveModelViews };
