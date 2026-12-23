import express, { type Request, type Response } from 'express';
import { MODEL_ORDER } from '../../src/data/models';
import type { BikeModelId } from '../../src/types/studio';
import { MissingGeminiKeyError, isGeminiConfigured } from './geminiClient';
import { auditAllBikeModels, auditBikeModelGeometry } from './geometryAudit';
import { clearPartFixRequests, listPartFixRequests, submitPartFixRequest } from './fixRequestQueue';
import { getAgentRun, listAgentRuns, runModelRepairAgent } from './modelRepairAgent';
import { ollamaWatchCron } from './ollamaWatchCron';
import { observeModelVisually } from './visualObserver';

const VALID_MODELS = new Set<string>(MODEL_ORDER);

function parseModelId(raw: unknown): BikeModelId | null {
  if (typeof raw === 'string' && VALID_MODELS.has(raw)) {
    return raw as BikeModelId;
  }
  return null;
}

export function createAgentRouter(): express.Router {
  const router = express.Router();

  router.get('/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'ebike-3d-agent-backend',
      geminiConfigured: isGeminiConfigured(),
      supportedModels: MODEL_ORDER,
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/agent/models', (_req: Request, res: Response) => {
    const audits = auditAllBikeModels();
    res.json({
      models: MODEL_ORDER,
      geminiConfigured: isGeminiConfigured(),
      audits,
    });
  });

  router.get('/agent/audit', (_req: Request, res: Response) => {
    const audits = auditAllBikeModels();
    const allPassed = Object.values(audits).every((a) => a.passed);
    res.json({
      allPassed,
      audits,
    });
  });

  router.get('/agent/audit/:modelId', (req: Request, res: Response) => {
    const modelId = parseModelId(req.params.modelId);
    if (!modelId) {
      res.status(400).json({ error: `Unsupported modelId. Expected one of: ${MODEL_ORDER.join(', ')}` });
      return;
    }
    res.json(auditBikeModelGeometry(modelId));
  });

  router.get('/agent/runs', (_req: Request, res: Response) => {
    res.json({ runs: listAgentRuns() });
  });

  router.get('/agent/runs/:runId', (req: Request, res: Response) => {
    const run = getAgentRun(String(req.params.runId ?? ''));
    if (!run) {
      res.status(404).json({ error: 'Agent run not found.' });
      return;
    }
    res.json(run);
  });

  router.post('/agent/observe', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        modelId?: unknown;
        imagePaths?: unknown;
        captureLive?: unknown;
      };
      const modelId = parseModelId(body.modelId);
      if (!modelId) {
        res.status(400).json({ error: `Invalid modelId. Expected one of: ${MODEL_ORDER.join(', ')}` });
        return;
      }

      const imagePaths = Array.isArray(body.imagePaths)
        ? body.imagePaths.filter((p): p is string => typeof p === 'string').slice(0, 6)
        : undefined;

      const report = await observeModelVisually({
        modelId,
        imagePaths,
        captureLive: body.captureLive !== false,
      });
      res.json(report);
    } catch (err) {
      if (err instanceof MissingGeminiKeyError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      const message = err instanceof Error ? err.message : 'Visual observation failed.';
      res.status(500).json({ error: message });
    }
  });

  router.post('/agent/run', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        modelIds?: unknown;
        mode?: unknown;
        maxTurns?: unknown;
      };

      let modelIds: BikeModelId[] = [...MODEL_ORDER];
      if (Array.isArray(body.modelIds)) {
        const parsed = body.modelIds.map(parseModelId).filter((v): v is BikeModelId => v !== null);
        if (parsed.length === 0) {
          res.status(400).json({ error: 'modelIds must contain at least one valid model ID.' });
          return;
        }
        modelIds = Array.from(new Set(parsed));
      }

      const mode = body.mode === 'observe_and_repair' ? 'observe_and_repair' : 'observe_only';
      const maxTurns = typeof body.maxTurns === 'number' ? body.maxTurns : 10;

      const run = await runModelRepairAgent({ modelIds, mode, maxTurns });
      res.json(run);
    } catch (err) {
      if (err instanceof MissingGeminiKeyError) {
        res.status(err.statusCode).json({ error: err.message });
        return;
      }
      const message = err instanceof Error ? err.message : 'Agent run failed.';
      res.status(500).json({ error: message });
    }
  });

  // Quick DEBUG "Fix" Queue Routes (persists structured issue briefs for agent action)
  router.get('/agent/fix-requests', (_req: Request, res: Response) => {
    res.json({ requests: listPartFixRequests() });
  });

  router.delete('/agent/fix-requests', (_req: Request, res: Response) => {
    clearPartFixRequests();
    res.json({ ok: true, requests: [] });
  });

  router.post('/agent/fix-requests', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const modelId = parseModelId(body.modelId);
      const partId = typeof body.partId === 'string' ? body.partId.trim() : '';
      const partName = typeof body.partName === 'string' ? body.partName.trim() : partId;

      if (!modelId || !partId) {
        res.status(400).json({ error: 'Valid modelId and partId are required.' });
        return;
      }

      const record = await submitPartFixRequest({
        modelId,
        partId,
        partName,
        category: typeof body.category === 'string' ? body.category : undefined,
        desc: typeof body.desc === 'string' ? body.desc : undefined,
        userNote: typeof body.userNote === 'string' ? body.userNote : undefined,
        twoSeaterMode: typeof body.twoSeaterMode === 'boolean' ? body.twoSeaterMode : undefined,
        steerDeg: typeof body.steerDeg === 'number' ? body.steerDeg : undefined,
        isMoved: typeof body.isMoved === 'boolean' ? body.isMoved : undefined,
        collidingWith: Array.isArray(body.collidingWith)
          ? body.collidingWith.filter((v): v is string => typeof v === 'string')
          : undefined,
        boundsSummary: typeof body.boundsSummary === 'string' ? body.boundsSummary : undefined,
      });

      res.json({ ok: true, record });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to log fix request.';
      res.status(500).json({ error: message });
    }
  });

  // Optional Ollama Directory-Watch Diff Cron Routes
  router.get('/agent/watch-cron/status', (_req: Request, res: Response) => {
    res.json(ollamaWatchCron.getStatus());
  });

  router.post('/agent/watch-cron/start', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as { intervalMs?: unknown; model?: unknown };
    const status = ollamaWatchCron.start({
      intervalMs: typeof body.intervalMs === 'number' ? body.intervalMs : undefined,
      model: typeof body.model === 'string' && body.model.trim() ? body.model.trim() : undefined,
    });
    res.json(status);
  });

  router.post('/agent/watch-cron/stop', (_req: Request, res: Response) => {
    res.json(ollamaWatchCron.stop());
  });

  router.post('/agent/watch-cron/check', async (_req: Request, res: Response) => {
    const event = await ollamaWatchCron.runCheckCycle();
    res.json({ event, status: ollamaWatchCron.getStatus() });
  });

  return router;
}
