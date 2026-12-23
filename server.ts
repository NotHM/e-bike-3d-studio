import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { createAgentRouter } from './server/agent/agentRoutes';
import { ollamaWatchCron } from './server/agent/ollamaWatchCron';

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';
const WATCH_OLLAMA =
  process.argv.includes('--watch-ollama') || process.env.ENABLE_OLLAMA_WATCH === 'true';

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Mount agentic model-audit & repair API routes
  app.use('/api', createAgentRouter());

  if (IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const indexPath = path.resolve(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexPath, 'utf8');
        const html = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (err) {
        next(err);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[E-Bike Agent Server] Listening on http://0.0.0.0:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
    if (WATCH_OLLAMA) {
      ollamaWatchCron.start({ enabledByServerFlag: true });
    }
  });
}

startServer().catch((err) => {
  console.error('[E-Bike Agent Server] Startup failure:', err);
  process.exit(1);
});
