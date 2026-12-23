import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export interface WatchFileSnapshot {
  relPath: string;
  mtimeMs: number;
  size: number;
  sha256: string;
  content: string;
}

export interface FileDiffItem {
  relPath: string;
  status: 'added' | 'modified' | 'deleted';
  diffText: string;
}

export interface OllamaDiffEvent {
  id: string;
  timestamp: string;
  changedFiles: string[];
  model: string | null;
  diffPreview: string;
  explanation: string;
  durationMs: number;
  error?: string;
}

export interface OllamaWatchStatus {
  running: boolean;
  enabledByServerFlag: boolean;
  intervalMs: number;
  ollamaUrl: string;
  preferredModel: string | null;
  availableModels: string[];
  checkCount: number;
  lastCheckedAt: string | null;
  trackedFilesCount: number;
  events: OllamaDiffEvent[];
}

const DEFAULT_WATCH_PATHS = ['src', 'server', 'package.json', 'index.html'];
const IGNORED_DIRS = new Set(['node_modules', '.git', 'dist', '.playwright-cli', '.tmp-bun']);
const IGNORED_FILES = new Set(['.agent-fix-requests.json', 'package-lock.json', 'bun.lockb']);

/**
 * Recursively snapshots text source files under watched workspace paths.
 */
export function scanWorkspaceFiles(
  rootDir: string,
  watchPaths: string[] = DEFAULT_WATCH_PATHS
): Map<string, WatchFileSnapshot> {
  const result = new Map<string, WatchFileSnapshot>();

  const walk = (absPath: string): void => {
    if (!fs.existsSync(absPath)) return;
    const stat = fs.statSync(absPath);
    const rel = path.relative(rootDir, absPath).replace(/\\/g, '/');
    const base = path.basename(absPath);

    if (stat.isDirectory()) {
      if (IGNORED_DIRS.has(base)) return;
      for (const entry of fs.readdirSync(absPath)) {
        walk(path.join(absPath, entry));
      }
      return;
    }

    if (!stat.isFile() || IGNORED_FILES.has(base)) return;
    if (stat.size > 512 * 1024) return;
    if (!/\.(ts|tsx|js|jsx|json|css|html|md)$/i.test(base)) return;

    const content = fs.readFileSync(absPath, 'utf8');
    const sha256 = crypto.createHash('sha256').update(content).digest('hex');
    result.set(rel, {
      relPath: rel,
      mtimeMs: stat.mtimeMs,
      size: stat.size,
      sha256,
      content,
    });
  };

  for (const sub of watchPaths) {
    walk(path.resolve(rootDir, sub));
  }

  return result;
}

/**
 * Computes compact line-oriented unified hunks between two workspace snapshots.
 */
export function computeSnapshotDiffs(
  prev: Map<string, WatchFileSnapshot>,
  next: Map<string, WatchFileSnapshot>
): FileDiffItem[] {
  const diffs: FileDiffItem[] = [];
  const allPaths = Array.from(new Set([...prev.keys(), ...next.keys()])).sort();

  for (const relPath of allPaths) {
    const oldF = prev.get(relPath);
    const newF = next.get(relPath);

    if (!oldF && newF) {
      const preview = newF.content.split('\n').slice(0, 40).map((l) => `+ ${l}`).join('\n');
      diffs.push({
        relPath,
        status: 'added',
        diffText: `+++ ${relPath} (added)\n${preview}`,
      });
      continue;
    }

    if (oldF && !newF) {
      const preview = oldF.content.split('\n').slice(0, 30).map((l) => `- ${l}`).join('\n');
      diffs.push({
        relPath,
        status: 'deleted',
        diffText: `--- ${relPath} (deleted)\n${preview}`,
      });
      continue;
    }

    if (oldF && newF && oldF.sha256 !== newF.sha256) {
      const oldLines = oldF.content.split('\n');
      const newLines = newF.content.split('\n');
      const hunkLines: string[] = [`--- ${relPath}`, `+++ ${relPath}`];

      // Compact prefix/suffix trimmed line diff
      let start = 0;
      while (
        start < oldLines.length &&
        start < newLines.length &&
        oldLines[start] === newLines[start]
      ) {
        start++;
      }

      let oldEnd = oldLines.length - 1;
      let newEnd = newLines.length - 1;
      while (oldEnd >= start && newEnd >= start && oldLines[oldEnd] === newLines[newEnd]) {
        oldEnd--;
        newEnd--;
      }

      const ctxBefore = Math.max(0, start - 2);
      const ctxAfterOld = Math.min(oldLines.length - 1, oldEnd + 2);
      const ctxAfterNew = Math.min(newLines.length - 1, newEnd + 2);

      hunkLines.push(`@@ -${ctxBefore + 1},${Math.max(1, oldEnd - ctxBefore + 1)} +${ctxBefore + 1},${Math.max(1, newEnd - ctxBefore + 1)} @@`);
      for (let i = ctxBefore; i < start; i++) {
        hunkLines.push(`  ${oldLines[i]}`);
      }
      for (let i = start; i <= oldEnd && hunkLines.length < 70; i++) {
        hunkLines.push(`- ${oldLines[i]}`);
      }
      for (let i = start; i <= newEnd && hunkLines.length < 100; i++) {
        hunkLines.push(`+ ${newLines[i]}`);
      }
      for (let i = oldEnd + 1; i <= ctxAfterOld && hunkLines.length < 110; i++) {
        hunkLines.push(`  ${oldLines[i]}`);
      }
      if (ctxAfterNew > newEnd && hunkLines.length < 110 && oldEnd >= start) {
        // Already emitted trailing common lines via ctxAfterOld
      }

      diffs.push({
        relPath,
        status: 'modified',
        diffText: hunkLines.join('\n'),
      });
    }
  }

  return diffs;
}

export function pickPreferredOllamaModel(models: string[], requested?: string | null): string | null {
  if (requested && models.includes(requested)) return requested;
  if (requested && models.length === 0) return requested;
  const preferredOrder = ['ministral', 'qwen', 'llama', 'deepseek', 'gemma', 'lfm'];
  for (const needle of preferredOrder) {
    const match = models.find((m) => m.toLowerCase().includes(needle));
    if (match) return match;
  }
  return models[0] ?? requested ?? null;
}

export async function listLocalOllamaModels(ollamaUrl: string): Promise<string[]> {
  try {
    const res = await fetch(`${ollamaUrl.replace(/\/+$/, '')}/api/tags`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { models?: Array<{ name?: string }> };
    return (data.models ?? [])
      .map((m) => m.name)
      .filter((name): name is string => typeof name === 'string' && name.length > 0);
  } catch {
    return [];
  }
}

export async function explainDiffsWithOllama(
  diffs: FileDiffItem[],
  options: { ollamaUrl: string; preferredModel?: string | null }
): Promise<{ model: string | null; explanation: string; durationMs: number; error?: string }> {
  const startMs = Date.now();
  const baseUrl = options.ollamaUrl.replace(/\/+$/, '');
  const available = await listLocalOllamaModels(baseUrl);
  const model = pickPreferredOllamaModel(available, options.preferredModel);

  const combinedDiff = diffs
    .map((d) => d.diffText)
    .join('\n\n')
    .slice(0, 6000);

  if (!model) {
    return {
      model: null,
      explanation: `Detected ${diffs.length} changed file(s) (${diffs.map((d) => d.relPath).join(', ')}), but no local Ollama model is running at ${baseUrl}. Start Ollama to generate automated diff explanations.`,
      durationMs: Date.now() - startMs,
      error: 'No local Ollama model available',
    };
  }

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          {
            role: 'system',
            content:
              'You are a concise code-diff reviewer for an interactive Three.js + React E-Bike 3D Studio. Summarize what changed in 2-4 crisp bullet points and note any visual/3D geometry or runtime implications.',
          },
          {
            role: 'user',
            content: `Explain these workspace file diffs:\n\n${combinedDiff}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return {
        model,
        explanation: `Diff detected across ${diffs.length} file(s); Ollama HTTP ${res.status}: ${errText}`,
        durationMs: Date.now() - startMs,
        error: `Ollama HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as { message?: { content?: string }; response?: string };
    const text = (json.message?.content ?? json.response ?? '').trim();
    return {
      model,
      explanation: text || 'Ollama returned an empty response.',
      durationMs: Date.now() - startMs,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      model,
      explanation: `Changed ${diffs.map((d) => d.relPath).join(', ')}. (Ollama unreachable: ${msg})`,
      durationMs: Date.now() - startMs,
      error: msg,
    };
  }
}

class OllamaWatchCronManager {
  private rootDir = process.cwd();
  private timer: NodeJS.Timeout | null = null;
  private running = false;
  private enabledByServerFlag = false;
  private inFlight = false;
  private intervalMs = Number(process.env.OLLAMA_WATCH_INTERVAL_MS ?? 12000);
  private ollamaUrl = process.env.OLLAMA_URL ?? 'http://127.0.0.1:11434';
  private preferredModel: string | null = process.env.OLLAMA_MODEL ?? null;
  private availableModels: string[] = [];
  private checkCount = 0;
  private lastCheckedAt: string | null = null;
  private baseline: Map<string, WatchFileSnapshot> = new Map();
  private events: OllamaDiffEvent[] = [];

  public start(options?: {
    intervalMs?: number;
    model?: string | null;
    enabledByServerFlag?: boolean;
  }): OllamaWatchStatus {
    if (options?.intervalMs && Number.isFinite(options.intervalMs)) {
      this.intervalMs = Math.max(2000, Math.min(300_000, options.intervalMs));
    }
    if (options?.model !== undefined) {
      this.preferredModel = options.model;
    }
    if (options?.enabledByServerFlag) {
      this.enabledByServerFlag = true;
    }

    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }

    this.baseline = scanWorkspaceFiles(this.rootDir);
    this.running = true;

    void listLocalOllamaModels(this.ollamaUrl).then((models) => {
      this.availableModels = models;
      if (!this.preferredModel && models.length > 0) {
        this.preferredModel = pickPreferredOllamaModel(models);
      }
      console.log(
        `[Ollama Watch Cron] Started (${Math.round(this.intervalMs / 1000)}s interval, watching ${this.baseline.size} files, model=${this.preferredModel ?? 'none'})`
      );
    });

    this.timer = setInterval(() => {
      void this.runCheckCycle();
    }, this.intervalMs);

    return this.getStatus();
  }

  public stop(): OllamaWatchStatus {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.running = false;
    console.log('[Ollama Watch Cron] Stopped.');
    return this.getStatus();
  }

  public async runCheckCycle(): Promise<OllamaDiffEvent | null> {
    if (this.inFlight) return null;
    this.inFlight = true;
    try {
      this.checkCount += 1;
      this.lastCheckedAt = new Date().toISOString();

      const current = scanWorkspaceFiles(this.rootDir);
      if (this.baseline.size === 0) {
        this.baseline = current;
        return null;
      }

      const diffs = computeSnapshotDiffs(this.baseline, current);
      if (diffs.length === 0) return null;

      this.baseline = current;
      const available = await listLocalOllamaModels(this.ollamaUrl);
      this.availableModels = available;

      const res = await explainDiffsWithOllama(diffs, {
        ollamaUrl: this.ollamaUrl,
        preferredModel: this.preferredModel,
      });

      const event: OllamaDiffEvent = {
        id: `diff_${Date.now()}`,
        timestamp: new Date().toISOString(),
        changedFiles: diffs.map((d) => `${d.status}:${d.relPath}`),
        model: res.model,
        diffPreview: diffs.map((d) => d.diffText).join('\n\n').slice(0, 1800),
        explanation: res.explanation,
        durationMs: res.durationMs,
        error: res.error,
      };

      this.events = [event, ...this.events].slice(0, 20);
      console.log(
        `[Ollama Watch Cron] Explained ${diffs.length} file diff(s) via ${res.model ?? 'fallback'} in ${res.durationMs}ms:\n${res.explanation}`
      );
      return event;
    } finally {
      this.inFlight = false;
    }
  }

  public getStatus(): OllamaWatchStatus {
    return {
      running: this.running,
      enabledByServerFlag: this.enabledByServerFlag,
      intervalMs: this.intervalMs,
      ollamaUrl: this.ollamaUrl,
      preferredModel: this.preferredModel,
      availableModels: this.availableModels,
      checkCount: this.checkCount,
      lastCheckedAt: this.lastCheckedAt,
      trackedFilesCount: this.baseline.size,
      events: this.events,
    };
  }
}

export const ollamaWatchCron = new OllamaWatchCronManager();
