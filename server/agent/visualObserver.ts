import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { ThinkingLevel, Type, type GenerateContentResponse } from '@google/genai';
import { MODEL_META } from '../../src/data/models';
import type { BikeModelId } from '../../src/types/studio';
import { GEMINI_AGENT_MODEL, createServerGeminiClient } from './geminiClient';
import { auditBikeModelGeometry } from './geometryAudit';
import type { VisualObservationReport } from './types';

const execFileAsync = promisify(execFile);

const PROJECT_ROOT = path.resolve(process.cwd());
const ALLOWED_IMAGE_ROOTS = [
  path.resolve(PROJECT_ROOT, 'public', 'assets'),
  path.resolve(PROJECT_ROOT, '.playwright-cli'),
];

const MODEL_BUTTON_LABELS: Record<BikeModelId, string> = {
  wheel_00: '01 Wheel',
  scrambler_01: 'Scrambler',
  cruiser_02: '02 Cruiser',
  moped_03: 'Cafe Moped',
  pitbike_04: 'Pit Bike',
  cargo_05: 'Utility Cargo',
  rtrike_06: '03 Cruiser Trike',
  rtrike_07: 'Trail Trike',
  rtrike_08: '05 Chill Ride',
  hubless_09: '04 Hubless Moto',
};

export const MODEL_REFERENCE_PHOTOS: Partial<Record<BikeModelId, string>> = {
  cargo_05: 'public/assets/aistudio/Screenshot_2026-11-28_at_1.27.14_PM_397acc98.png',
  pitbike_04: 'public/assets/aistudio/image_7e76c84f.png',
  rtrike_08: 'public/assets/aistudio/image_04276429.png',
  rtrike_06: 'public/assets/aistudio/image_c5b1b6bc.png',
  rtrike_07: 'public/assets/aistudio/image_d4b299b6.png',
};

export function resolveSafeImagePath(inputPath: string): string {
  const cleaned = inputPath.replace(/^\/+/, '');
  const resolved = path.resolve(PROJECT_ROOT, cleaned);
  const allowed = ALLOWED_IMAGE_ROOTS.some(
    (root) => resolved.startsWith(root + path.sep) || resolved === root
  );
  if (!allowed) {
    throw new Error(`Image path must reside inside public/assets or .playwright-cli: ${inputPath}`);
  }
  if (!resolved.toLowerCase().endsWith('.png') && !resolved.toLowerCase().endsWith('.jpg')) {
    throw new Error(`Unsupported image extension for inspection: ${inputPath}`);
  }
  return resolved;
}

export async function captureLiveModelViews(
  modelId: BikeModelId,
  baseUrl = 'http://localhost:3000'
): Promise<string[]> {
  const captureDir = path.resolve(PROJECT_ROOT, '.playwright-cli');
  await fs.mkdir(captureDir, { recursive: true });

  const stamp = Date.now();
  const sideRel = `.playwright-cli/agent-${modelId}-side-${stamp}.png`;
  const heroRel = `.playwright-cli/agent-${modelId}-hero-${stamp}.png`;
  const frontRel = `.playwright-cli/agent-${modelId}-front-${stamp}.png`;
  const rearRel = `.playwright-cli/agent-${modelId}-rear-${stamp}.png`;
  const buttonLabel = MODEL_BUTTON_LABELS[modelId];

  const script = `async (page) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: ${JSON.stringify(buttonLabel)}, exact: true }).click();
    await page.waitForTimeout(450);
    await page.getByRole('button', { name: 'Side', exact: true }).click();
    await page.waitForTimeout(650);
    await page.screenshot({ path: ${JSON.stringify(sideRel)}, timeout: 20000 });
    await page.getByRole('button', { name: '3/4 View', exact: true }).click();
    await page.waitForTimeout(650);
    await page.screenshot({ path: ${JSON.stringify(heroRel)}, timeout: 20000 });
    await page.getByRole('button', { name: 'Front', exact: true }).click();
    await page.waitForTimeout(650);
    await page.screenshot({ path: ${JSON.stringify(frontRel)}, timeout: 20000 });
    await page.getByRole('button', { name: 'Rear', exact: true }).click();
    await page.waitForTimeout(650);
    await page.screenshot({ path: ${JSON.stringify(rearRel)}, timeout: 20000 });
  }`;

  const sessionFlag = `-s=agent-${modelId}-${stamp}`;
  try {
    await execFileAsync(
      'playwright-cli',
      [sessionFlag, 'open', '--browser=chromium', baseUrl],
      { cwd: PROJECT_ROOT, timeout: 30000 }
    );
    await execFileAsync('playwright-cli', [sessionFlag, 'run-code', script], {
      cwd: PROJECT_ROOT,
      timeout: 65000,
    });
  } finally {
    await execFileAsync('playwright-cli', [sessionFlag, 'close'], {
      cwd: PROJECT_ROOT,
      timeout: 10000,
    }).catch(() => undefined);
  }

  return [sideRel, heroRel, frontRel, rearRel];
}

export async function observeModelVisually(opts: {
  modelId: BikeModelId;
  imagePaths?: string[];
  captureLive?: boolean;
  baseUrl?: string;
}): Promise<VisualObservationReport> {
  const { modelId } = opts;
  const ai = createServerGeminiClient();
  const audit = auditBikeModelGeometry(modelId);

  let targetPaths: string[] = [];
  if (opts.imagePaths && opts.imagePaths.length > 0) {
    targetPaths = opts.imagePaths.map((p) => path.relative(PROJECT_ROOT, resolveSafeImagePath(p)));
  } else if (opts.captureLive !== false) {
    targetPaths = await captureLiveModelViews(modelId, opts.baseUrl);
  }

  if (targetPaths.length === 0) {
    throw new Error('At least one image path or captureLive=true is required for visual observation.');
  }

  const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];
  for (const relPath of targetPaths) {
    const absPath = resolveSafeImagePath(relPath);
    const bytes = await fs.readFile(absPath);
    parts.push({
      inlineData: {
        mimeType: relPath.toLowerCase().endsWith('.jpg') ? 'image/jpeg' : 'image/png',
        data: bytes.toString('base64'),
      },
    });
  }

  const meta = MODEL_META[modelId];
  const refPhotoRel = MODEL_REFERENCE_PHOTOS[modelId];
  let refNote = '';
  if (refPhotoRel) {
    try {
      const refAbs = resolveSafeImagePath(refPhotoRel);
      const refBytes = await fs.readFile(refAbs);
      parts.push({
        inlineData: {
          mimeType: refPhotoRel.toLowerCase().endsWith('.jpg') ? 'image/jpeg' : 'image/png',
          data: refBytes.toString('base64'),
        },
      });
      refNote = `The final image attached is the reference photo (${refPhotoRel}) for silhouette/proportion comparison.\n`;
    } catch {
      // Reference photo optional
    }
  }
  parts.push({
    text:
      `Inspect the rendered 3D e-bike model "${meta.shortName}" (${modelId}) in these images (Side, 3/4 View, Front, Rear).\n` +
      refNote +
      `Also consider the deterministic 3D geometry audit telemetry below:\n` +
      `${JSON.stringify(audit, null, 2)}\n\n` +
      `Identify every visual or mechanical defect: floating components, missing brackets/stays, ` +
      `incorrect windscreen/flyscreen orientation, jagged or self-intersecting extruded profiles, ` +
      `grounding errors (tires or kickstand not resting on floor y=0), z-fighting decals, or intersecting meshes. ` +
      `Map each finding to its partId and builder file under src/three/.`,
  });

  const response: GenerateContentResponse = await ai.models.generateContent({
    model: GEMINI_AGENT_MODEL,
    contents: [{ role: 'user', parts }],
    config: {
      systemInstruction:
        'You are a senior 3D CAD & Three.js visual inspection engineer. Be brutally accurate and concise. Never ignore floating parts or geometry spikes.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallAssessment: { type: Type.STRING },
          visualPass: { type: Type.BOOLEAN },
          findings: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                severity: { type: Type.STRING },
                partId: { type: Type.STRING },
                issue: { type: Type.STRING },
                recommendedFix: { type: Type.STRING },
                affectedFile: { type: Type.STRING },
              },
              required: ['severity', 'partId', 'issue', 'recommendedFix', 'affectedFile'],
            },
          },
        },
        required: ['overallAssessment', 'visualPass', 'findings'],
      },
    },
  });

  const parsed = JSON.parse((response.text ?? '{}').trim()) as {
    overallAssessment?: string;
    visualPass?: boolean;
    findings?: VisualObservationReport['findings'];
  };

  return {
    modelId,
    timestamp: new Date().toISOString(),
    modelUsed: GEMINI_AGENT_MODEL,
    imagesAnalyzed: targetPaths,
    overallAssessment: parsed.overallAssessment ?? 'Inspection completed.',
    visualPass: Boolean(parsed.visualPass),
    findings: Array.isArray(parsed.findings) ? parsed.findings : [],
  };
}
