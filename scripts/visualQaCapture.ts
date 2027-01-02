import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { spawn, type ChildProcess } from 'node:child_process';
import { chromium, type Page } from 'playwright-core';
import { MODEL_ORDER } from '../src/data/models';
import { BIKE_FRAME_SPECS } from '../src/logic/frameGeometry';
import type { AeroBodyStyle, BikeModelId, CameraPreset } from '../src/types/studio';

interface QaHotspotSummary {
  partA?: string;
  partB?: string;
  tubeId?: string;
  label?: string;
  category?: string;
  severity: string;
  penetrationMm?: number;
  fos?: number;
  measurement?: string;
  advice?: string;
}

interface QaSnapshot {
  wasmReady: boolean;
  activeModel: BikeModelId;
  modelId?: BikeModelId;
  metrics?: { triangleCount: number; drawCalls: number };
  steerDeg?: number;
  lightsOn?: boolean;
  structuralMinFos?: number | null;
  strainHotspots?: QaHotspotSummary[];
  collisionHotspots?: QaHotspotSummary[];
  activeStrainPop?: boolean;
  activeCollisionPop?: boolean;
}

interface ShotRecord {
  targetId: string;
  angle: string;
  file: string;
  steerDeg: number;
  lightsOn: boolean;
  minFos: number | null;
  redCount: number;
  yellowCount: number;
  yellowDetails: string[];
  redDetails: string[];
  renderHealth: {
    nonBgRatio: number;
    clippedWhiteRatio: number;
    ok: boolean;
    reason?: string;
  };
}

function parseArg(flag: string, fallback: string): string {
  const idx = process.argv.indexOf(flag);
  if (idx >= 0 && idx + 1 < process.argv.length) return process.argv[idx + 1];
  return fallback;
}

export function detectChromeExecutable(): string | undefined {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean) as string[];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  return undefined;
}

async function isUrlReachable(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
}

async function ensureLocalServer(baseUrl: string): Promise<{ proc: ChildProcess | null }> {
  if (await isUrlReachable(baseUrl)) return { proc: null };

  const port = new URL(baseUrl).port || '4173';
  const proc = spawn('bun', ['./node_modules/vite/bin/vite.js', '--port', port, '--strictPort'], {
    cwd: process.cwd(),
    stdio: 'ignore',
    detached: false,
  });

  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (await isUrlReachable(baseUrl)) return { proc };
    await new Promise((r) => setTimeout(r, 300));
  }
  proc.kill();
  throw new Error(`Timed out waiting for local Vite server at ${baseUrl}`);
}

interface AngleSpec {
  id: string;
  label: string;
  preset?: CameraPreset;
  customCamera?: (modelId: BikeModelId) => {
    theta: number;
    phi: number;
    radius: number;
    target: [number, number, number];
  };
  steerDeg?: number;
  lightsOn?: boolean;
  turnSignal?: 'off' | 'left' | 'right' | 'hazard';
  studioBright?: boolean;
}

function getCloseUpForkTarget(modelId: BikeModelId): [number, number, number] {
  if (modelId === 'wheel_00') return [0, 0.34, 0];
  const spec = BIKE_FRAME_SPECS[modelId];
  if (modelId === 'cargo_front_11') {
    // Aim straight at the front cargo headtube / 20" fork crown / tire clearance junction
    return [0.74, 0.50, 0];
  }
  return [
    (spec.frontAxle[0] + spec.headBot[0]) * 0.5,
    Math.max(spec.frontAxle[1] + spec.frontWheelR * 0.72, spec.headBot[1] - 0.08),
    0,
  ];
}

function getCloseUpRearTarget(modelId: BikeModelId): [number, number, number] {
  if (modelId === 'wheel_00') return [0, 0.34, 0];
  const spec = BIKE_FRAME_SPECS[modelId];
  return [
    (spec.rearAxle[0] + spec.bbDatum[0]) * 0.52,
    (spec.rearAxle[1] + spec.bbDatum[1]) * 0.55 + 0.06,
    0,
  ];
}

function buildAnglesForModel(modelId: BikeModelId, mode: 'quick' | 'full'): AngleSpec[] {
  const isWheel = modelId === 'wheel_00';
  const baseAngles: AngleSpec[] = [
    { id: 'hero', label: 'Hero 3/4', preset: 'hero' },
    { id: 'side', label: 'Side Elevation', preset: 'side' },
    {
      id: 'closeup_fork_crown',
      label: 'Fork Crown / Tire Close-Up',
      customCamera: (id) => ({
        theta: 0.65,
        phi: 1.42,
        radius: id === 'cargo_front_11' ? 0.62 : 0.78,
        target: getCloseUpForkTarget(id),
      }),
    },
    {
      id: 'steer_lock_25',
      label: 'Steer +25° Lock',
      preset: 'hero',
      steerDeg: isWheel ? 0 : 25,
    },
  ];

  if (mode === 'quick') {
    if (modelId === 'road_aero_13') {
      baseAngles.push({
        id: 'lights_laser_rear',
        label: '3-ft Rear Laser + Turn',
        customCamera: () => ({
          theta: -2.42,
          phi: 1.24,
          radius: 2.35,
          target: [-0.75, 0.38, 0],
        }),
        lightsOn: true,
        turnSignal: 'hazard',
        studioBright: false,
      });
    }
    return baseAngles;
  }

  const full: AngleSpec[] = [
    { id: 'hero', label: 'Hero 3/4', preset: 'hero' },
    { id: 'side', label: 'Side Elevation', preset: 'side' },
    { id: 'front', label: 'Front View', preset: 'front' },
    { id: 'rear', label: 'Rear View', preset: 'rear' },
    { id: 'top', label: 'Top Plan', preset: 'top' },
    {
      id: 'closeup_fork_crown',
      label: 'Fork Crown / Tire Close-Up',
      customCamera: (id) => ({
        theta: 0.62,
        phi: 1.42,
        radius: id === 'cargo_front_11' ? 0.62 : 0.78,
        target: getCloseUpForkTarget(id),
      }),
    },
    {
      id: 'closeup_rear_stays',
      label: 'Rear Stays / Caliper Close-Up',
      customCamera: (id) => ({
        theta: -0.78,
        phi: 1.38,
        radius: 0.88,
        target: getCloseUpRearTarget(id),
      }),
    },
    {
      id: 'steer_lock_25',
      label: 'Steer +25° Lock',
      preset: 'hero',
      steerDeg: isWheel ? 0 : 25,
    },
  ];

  if (modelId === 'road_aero_13') {
    // Replace 'top' slot with night laser demo on Road Bike so 8-tile 4x2 contact sheet shows the 3-ft lasers clearly!
    full[4] = {
      id: 'lights_laser_rear',
      label: '3-ft Rear Laser + Hazard',
      customCamera: () => ({
        theta: -2.42,
        phi: 1.24,
        radius: 2.35,
        target: [-0.75, 0.38, 0],
      }),
      lightsOn: true,
      turnSignal: 'hazard',
      studioBright: false,
    };
  }

  return full;
}

async function analyzeScreenshotHealth(page: Page, dataUrl: string): Promise<{
  nonBgRatio: number;
  clippedWhiteRatio: number;
  ok: boolean;
  reason?: string;
}> {
  return page.evaluate(async (imgSrc) => {
    const img = new Image();
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error('Screenshot decode failed'));
      img.src = imgSrc;
    });
    const w = 160;
    const h = 100;
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const ctx = tmp.getContext('2d');
    if (!ctx) return { nonBgRatio: 1, clippedWhiteRatio: 0, ok: true };
    ctx.drawImage(img, 0, 0, w, h);
    const data = ctx.getImageData(0, 0, w, h).data;
    // Reference corner studio background from (2, 12) below top bar
    const refIdx = (12 * w + 2) * 4;
    const bgR = data[refIdx];
    const bgG = data[refIdx + 1];
    const bgB = data[refIdx + 2];
    let nonBg = 0;
    let clippedWhite = 0;
    const total = w * h;
    for (let i = 0; i < data.length; i += 4) {
      const dr = Math.abs(data[i] - bgR);
      const dg = Math.abs(data[i + 1] - bgG);
      const db = Math.abs(data[i + 2] - bgB);
      if (dr + dg + db > 24) nonBg += 1;
      if (data[i] >= 252 && data[i + 1] >= 252 && data[i + 2] >= 252) clippedWhite += 1;
    }
    const nonBgRatio = Math.round((nonBg / total) * 1000) / 1000;
    const clippedWhiteRatio = Math.round((clippedWhite / total) * 1000) / 1000;
    if (nonBgRatio < 0.02) {
      return {
        nonBgRatio,
        clippedWhiteRatio,
        ok: false,
        reason: `Near-blank render (${(nonBgRatio * 100).toFixed(1)}% non-bg)`,
      };
    }
    if (clippedWhiteRatio > 0.28) {
      return {
        nonBgRatio,
        clippedWhiteRatio,
        ok: false,
        reason: `Severe bloom/white blowout (${(clippedWhiteRatio * 100).toFixed(1)}% white)`,
      };
    }
    return { nonBgRatio, clippedWhiteRatio, ok: true };
  }, dataUrl);
}

async function compositeContactSheet(
  page: Page,
  title: string,
  tiles: Array<{ label: string; dataUrl: string; badge: string; badgeColor: string }>
): Promise<Buffer> {
  const cols = tiles.length <= 4 ? 2 : 4;
  const rows = Math.ceil(tiles.length / cols);
  const tileW = 480;
  const tileH = 300;
  const headerH = 44;

  const base64 = await page.evaluate(
    async ({ titleText, tileList, colsN, rowsN, tw, th, hh }) => {
      const c = document.createElement('canvas');
      c.width = colsN * tw;
      c.height = hh + rowsN * th;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(0, 0, c.width, c.height);

      // Header bar
      ctx.fillStyle = '#141923';
      ctx.fillRect(0, 0, c.width, hh);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(titleText, 16, 28);

      for (let i = 0; i < tileList.length; i++) {
        const t = tileList[i];
        const col = i % colsN;
        const row = Math.floor(i / colsN);
        const x = col * tw;
        const y = hh + row * th;

        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = () => rej(new Error('Image load failed'));
          img.src = t.dataUrl;
        });
        ctx.drawImage(img, x + 2, y + 2, tw - 4, th - 4);

        // Tile label pill
        ctx.fillStyle = 'rgba(11, 14, 20, 0.82)';
        ctx.fillRect(x + 8, y + 8, tw - 16, 24);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '600 12px monospace';
        ctx.fillText(t.label, x + 14, y + 24);

        // Right-aligned Red/Yellow status badge
        ctx.fillStyle = t.badgeColor;
        ctx.font = 'bold 11px monospace';
        const bw = ctx.measureText(t.badge).width;
        ctx.fillText(t.badge, x + tw - bw - 14, y + 24);
      }

      return c.toDataURL('image/png').replace(/^data:image\/png;base64,/, '');
    },
    {
      titleText: title,
      tileList: tiles,
      colsN: cols,
      rowsN: rows,
      tw: tileW,
      th: tileH,
      hh: headerH,
    }
  );
  return Buffer.from(base64, 'base64');
}

function writeHtmlGallery(
  outDir: string,
  targets: Array<{ targetId: string; sheetFile: string; shots: ShotRecord[] }>,
  consoleErrors: string[]
): void {
  const totalShots = targets.reduce((a, t) => a + t.shots.length, 0);
  const totalYellow = targets.reduce(
    (a, t) => a + t.shots.reduce((b, s) => b + s.yellowCount, 0),
    0
  );
  const totalRed = targets.reduce((a, t) => a + t.shots.reduce((b, s) => b + s.redCount, 0), 0);

  const cards = targets
    .map((t) => {
      const yMax = Math.max(0, ...t.shots.map((s) => s.yellowCount));
      const rMax = Math.max(0, ...t.shots.map((s) => s.redCount));
      const badRender = t.shots.some((s) => !s.renderHealth.ok);
      const cls = [
        yMax > 0 ? 'has-yellow' : '',
        rMax > 0 ? 'has-red' : '',
        badRender ? 'has-err' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const notes = t.shots
        .flatMap((s) => [
          ...s.yellowDetails.map((d) => `<div class="note y">[${s.angle}] YELLOW: ${d}</div>`),
          ...s.redDetails.map((d) => `<div class="note r">[${s.angle}] RED: ${d}</div>`),
          ...(!s.renderHealth.ok
            ? [`<div class="note e">[${s.angle}] RENDER: ${s.renderHealth.reason}</div>`]
            : []),
        ])
        .slice(0, 6)
        .join('');
      return `<section class="card ${cls}">
        <div class="card-head">
          <h2>${t.targetId}</h2>
          <div class="badges">
            <span class="b ${yMax > 0 ? 'by' : 'bok'}">Yellow: ${yMax}</span>
            <span class="b ${rMax > 0 ? 'br' : 'bok'}">Red: ${rMax}</span>
            <span class="b">${t.shots.length} angles</span>
          </div>
        </div>
        <a href="${t.sheetFile}" target="_blank"><img src="${t.sheetFile}" loading="lazy" alt="${t.targetId} contact sheet"/></a>
        ${notes ? `<div class="notes">${notes}</div>` : ''}
      </section>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <title>Sparky Automated Multi-Angle Visual QA Report</title>
  <style>
    body{margin:0;background:#0b0e14;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,sans-serif;padding:20px}
    header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:20px;border-bottom:1px solid #1e293b;padding-bottom:12px}
    h1{margin:0;font-size:20px}
    .stats{display:flex;gap:8px;font-family:monospace;font-size:12px}
    .filters button{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:8px;padding:6px 10px;cursor:pointer;font-size:12px;margin-right:6px}
    .filters button.active{background:#38bdf8;color:#0b0e14;font-weight:700}
    .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(560px,1fr));gap:16px}
    .card{background:#111622;border:1px solid #1e293b;border-radius:12px;overflow:hidden}
    .card.has-yellow{border-color:#facc15}
    .card-head{display:flex;justify-content:space-between;align-items:center;padding:10px 14px;background:#161c2b}
    .card-head h2{margin:0;font-size:14px;font-family:monospace}
    .badges{display:flex;gap:6px}
    .b{font-family:monospace;font-size:11px;padding:2px 7px;border-radius:6px;background:#1e293b}
    .bok{background:#064e3b;color:#6ee7b7}
    .by{background:#713f12;color:#fef08a}
    .br{background:#7f1d1d;color:#fecaca}
    img{width:100%;display:block}
    .notes{padding:8px 12px;font-family:monospace;font-size:11px;border-top:1px solid #1e293b}
    .note{margin:3px 0}.note.y{color:#fde047}.note.r{color:#fca5a5}.note.e{color:#fb7185}
  </style>
</head>
<body>
  <header>
    <div>
      <h1>Sparky Automated Multi-Angle Visual QA</h1>
      <div class="stats">
        <span>Targets: ${targets.length}</span>
        <span>Shots: ${totalShots}</span>
        <span>Yellow Collision Cues: ${totalYellow}</span>
        <span>Red Stress Cues: ${totalRed}</span>
        <span>Console/Page Errors: ${consoleErrors.length}</span>
      </div>
    </div>
    <div class="filters">
      <button class="active" onclick="filter('all',this)">All</button>
      <button onclick="filter('has-yellow',this)">Yellow Collisions</button>
      <button onclick="filter('has-red',this)">Red Stress</button>
      <button onclick="filter('has-err',this)">Render Errors</button>
    </div>
  </header>
  <main class="grid">${cards}</main>
  <script>
    function filter(cls,btn){
      document.querySelectorAll('.filters button').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelectorAll('.card').forEach(c=>{
        c.style.display = (cls==='all'||c.classList.contains(cls)) ? '' : 'none';
      });
    }
  </script>
</body>
</html>`;
  writeFileSync(join(outDir, 'index.html'), html, 'utf8');
}

async function main(): Promise<void> {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(`Sparky Automated Multi-Angle Visual QA & Contact-Sheet Capture

Usage:
  npm run qa:visual -- [options]

Options:
  --model <id|all>       Single model ID or "all" (default: all)
  --angles <quick|full>  quick = 4 angles/bike, full = 8 angles/bike incl. close-ups (default: quick)
  --out <dir>            Output folder (default: qa-reports/visual)
  --url <url>            Local dev/preview URL (default: http://localhost:4173)
  --fail-on-yellow       Exit non-zero if ANY shot reports a yellow collision cue (default: on)
  --include-aero-styles  Also capture roadster, streamliner & touring on Model Y and Hubless Velo
`);
    return;
  }

  const modelArg = parseArg('--model', 'all');
  const anglesMode = (parseArg('--angles', 'quick') === 'full' ? 'full' : 'quick') as 'quick' | 'full';
  const outDir = resolve(parseArg('--out', 'qa-reports/visual'));
  const baseUrl = parseArg('--url', 'http://localhost:4173').replace(/\/$/, '');
  const includeAeroStyles =
    process.argv.includes('--include-aero-styles') || anglesMode === 'full';
  const failOnYellow = !process.argv.includes('--no-fail-on-yellow');

  mkdirSync(outDir, { recursive: true });
  const shotsDir = join(outDir, 'shots');
  mkdirSync(shotsDir, { recursive: true });

  const { proc } = await ensureLocalServer(baseUrl);
  const chromePath = detectChromeExecutable();

  const browser = await chromium.launch({
    headless: true,
    executablePath: chromePath,
    args: [
      '--use-gl=angle',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
    ],
  });

  const consoleErrors: string[] = [];
  const targetResults: Array<{ targetId: string; sheetFile: string; shots: ShotRecord[] }> = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    page.on('pageerror', (err) => consoleErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(`console.error: ${msg.text()}`);
      }
    });

    await page.goto(`${baseUrl}/?model=road_aero_13&qa=1`, { waitUntil: 'networkidle' });
    await page.waitForFunction(
      () => Boolean((window as unknown as { __SPARKY_QA__?: unknown }).__SPARKY_QA__),
      undefined,
      { timeout: 15_000 }
    );
    // Collapse bottom dock & close inspector so full 3D bike + cues are unobstructed in shots
    await page.evaluate(async () => {
      const qa = (window as unknown as { __SPARKY_QA__: Record<string, (...a: unknown[]) => unknown> })
        .__SPARKY_QA__;
      qa.setDockCollapsed(true);
      qa.setInspectorOpen(false);
      qa.setVisualEffects({ showStrainPop: true, showCollisionPop: true });
      await qa.waitForFrame(4);
    });

    const baseModels: BikeModelId[] =
      modelArg === 'all'
        ? [...MODEL_ORDER]
        : (modelArg
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean) as BikeModelId[]);

    interface CaptureTarget {
      targetId: string;
      modelId: BikeModelId;
      aeroStyle?: AeroBodyStyle;
    }

    const captureTargets: CaptureTarget[] = [];
    for (const id of baseModels) {
      captureTargets.push({ targetId: id, modelId: id, aeroStyle: 'panoramic' });
      if (includeAeroStyles && (id === 'model_y_14' || id === 'velomobile_10')) {
        for (const st of ['roadster', 'streamliner', 'touring'] as const) {
          captureTargets.push({ targetId: `${id}_${st}`, modelId: id, aeroStyle: st });
        }
      }
    }

    for (const target of captureTargets) {
      const angleSpecs = buildAnglesForModel(target.modelId, anglesMode);
      await page.evaluate(
        async ({ modelId, aeroStyle }) => {
          const qa = (
            window as unknown as { __SPARKY_QA__: Record<string, (...a: unknown[]) => unknown> }
          ).__SPARKY_QA__;
          qa.setShowcase('none');
          qa.setTwoSeater(false);
          qa.setExplode(0);
          qa.setSteerDeg(0, true);
          qa.setStudioTheme(false);
          qa.setModel(modelId);
          qa.setLights(modelId === 'road_aero_13');
          qa.setTurnSignal('off');
          if (aeroStyle && (modelId === 'model_y_14' || modelId === 'velomobile_10')) {
            qa.setAeroBodyStyle(aeroStyle);
          }
          await qa.waitForFrame(5);
        },
        { modelId: target.modelId, aeroStyle: target.aeroStyle }
      );

      const shotRecords: ShotRecord[] = [];
      const tiles: Array<{ label: string; dataUrl: string; badge: string; badgeColor: string }> =
        [];

      for (const ang of angleSpecs) {
        const customCam = ang.customCamera ? ang.customCamera(target.modelId) : null;
        const snap = (await page.evaluate(
          async ({ preset, custom, steer, lights, turn, bright }) => {
            const qa = (
              window as unknown as { __SPARKY_QA__: Record<string, (...a: unknown[]) => unknown> }
            ).__SPARKY_QA__;
            qa.setSteerDeg(steer ?? 0, true);
            if (typeof lights === 'boolean') qa.setLights(lights);
            if (turn) qa.setTurnSignal(turn);
            if (typeof bright === 'boolean') qa.setStudioTheme(bright);
            if (custom) {
              qa.setCustomCamera(custom.theta, custom.phi, custom.radius, custom.target, true);
            } else if (preset) {
              qa.setCameraPreset(preset, true);
            }
            await qa.waitForFrame(5);
            return qa.getState();
          },
          {
            preset: ang.preset ?? null,
            custom: customCam,
            steer: ang.steerDeg ?? 0,
            lights: ang.lightsOn,
            turn: ang.turnSignal,
            bright: ang.studioBright,
          }
        )) as QaSnapshot;

        const shotRel = `shots/${target.targetId}_${ang.id}.png`;
        const shotAbs = join(outDir, shotRel);
        const buf = await page.screenshot({ path: shotAbs, type: 'png' });
        const dataUrl = `data:image/png;base64,${buf.toString('base64')}`;
        const health = await analyzeScreenshotHealth(page, dataUrl);

        const yellows = snap.collisionHotspots ?? [];
        const reds = snap.strainHotspots ?? [];
        const rec: ShotRecord = {
          targetId: target.targetId,
          angle: ang.id,
          file: shotRel,
          steerDeg: snap.steerDeg ?? 0,
          lightsOn: Boolean(snap.lightsOn),
          minFos: snap.structuralMinFos ?? null,
          redCount: reds.length,
          yellowCount: yellows.length,
          yellowDetails: yellows.map((y) => `${y.partA}<->${y.partB}: ${y.measurement}`),
          redDetails: reds.map((r) => `${r.tubeId} FoS=${r.fos}`),
          renderHealth: health,
        };
        shotRecords.push(rec);

        const badge =
          yellows.length > 0
            ? `Y:${yellows.length} R:${reds.length}`
            : reds.length > 0
              ? `Y:0 R:${reds.length}`
              : 'Y:0 R:0 OK';
        const badgeColor =
          yellows.length > 0 ? '#facc15' : reds.length > 0 ? '#f87171' : '#34d399';
        tiles.push({
          label: ang.label,
          dataUrl,
          badge,
          badgeColor,
        });
      }

      const sheetFile = `contact_sheet_${target.targetId}.png`;
      const fos = shotRecords[0]?.minFos;
      const yTotal = Math.max(0, ...shotRecords.map((s) => s.yellowCount));
      const rTotal = Math.max(0, ...shotRecords.map((s) => s.redCount));
      const sheetBuf = await compositeContactSheet(
        page,
        `${target.targetId}   |   Min FoS: ${fos !== null && fos !== undefined ? `${fos.toFixed(2)}x` : 'n/a'}   |   Yellow Collisions: ${yTotal}   |   Red Stress Cues: ${rTotal}`,
        tiles
      );
      writeFileSync(join(outDir, sheetFile), sheetBuf);
      targetResults.push({ targetId: target.targetId, sheetFile, shots: shotRecords });

      console.log(
        `[qa:visual] ${target.targetId.padEnd(26)} shots=${shotRecords.length} yellow=${yTotal} red=${rTotal} health=${shotRecords.every((s) => s.renderHealth.ok) ? 'OK' : 'WARN'} -> ${sheetFile}`
      );
    }

    writeHtmlGallery(outDir, targetResults, consoleErrors);
    writeFileSync(
      join(outDir, 'report.json'),
      JSON.stringify({ timestamp: new Date().toISOString(), consoleErrors, targets: targetResults }, null, 2),
      'utf8'
    );

    const anyYellow = targetResults.some((t) => t.shots.some((s) => s.yellowCount > 0));
    const anyBadRender = targetResults.some((t) => t.shots.some((s) => !s.renderHealth.ok));

    console.log(
      `\n[qa:visual] Done! Report: ${join(outDir, 'index.html')} | Console errors: ${consoleErrors.length} | Yellow collisions: ${anyYellow ? 'FOUND' : '0'} | Render health: ${anyBadRender ? 'WARN' : 'ALL OK'}`
    );

    if (consoleErrors.length > 0 || anyBadRender || (failOnYellow && anyYellow)) {
      if (consoleErrors.length > 0) {
        console.error('[qa:visual] Console/Page errors:', consoleErrors.slice(0, 5));
      }
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    if (proc) proc.kill();
  }
}

void main();
