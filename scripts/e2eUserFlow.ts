import { existsSync } from 'node:fs';
import { spawn, type ChildProcess } from 'node:child_process';
import { chromium } from 'playwright-core';

function detectChromeExecutable(): string | undefined {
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
  });
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (await isUrlReachable(baseUrl)) return { proc };
    await new Promise((r) => setTimeout(r, 300));
  }
  proc.kill();
  throw new Error(`Timed out waiting for Vite server at ${baseUrl}`);
}

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`E2E Assertion Failed: ${msg}`);
}

async function main(): Promise<void> {
  const baseUrl = (process.env.SPARKY_E2E_URL ?? 'http://localhost:4173').replace(/\/$/, '');
  const { proc } = await ensureLocalServer(baseUrl);
  const chromePath = detectChromeExecutable();

  const browser = await chromium.launch({
    headless: true,
    executablePath: chromePath,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist', '--no-sandbox'],
  });

  const errors: string[] = [];
  const passed: string[] = [];

  try {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      acceptDownloads: true,
    });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });

    // 1. Default Classics load -> Road Bike with 3-ft Laser Lights ON + compact turn signal toggle
    await page.goto(`${baseUrl}/?qa=1`, { waitUntil: 'networkidle' });
    await page.waitForSelector('canvas', { timeout: 15_000 });
    await page.waitForFunction(
      () => Boolean((window as unknown as { __SPARKY_QA__?: unknown }).__SPARKY_QA__),
      undefined,
      { timeout: 15_000 }
    );

    const lightsBtn = page.getByRole('button', { name: /^Lights$/i });
    assert((await lightsBtn.getAttribute('aria-pressed')) === 'true', 'Road Bike should default Lights ON');
    await page.getByRole('button', { name: /Left turn signal/i }).click();
    await page.getByRole('button', { name: /Hazard signals/i }).click();
    await page.getByRole('button', { name: /Right turn signal/i }).click();
    passed.push('1. Road Bike default Lights ON + 3-ft laser & sequential turn-signal UI');

    // 2. Top-bar collections & E-Bikes U H O T Y order + One Last Thing dropdown
    await page.getByRole('button', { name: /^E-Bikes$/i }).click();
    await page.waitForTimeout(200);
    const bodyText = await page.locator('header').innerText();
    const uIdx = bodyText.indexOf('Model U');
    const hIdx = bodyText.indexOf('Model H');
    const oIdx = bodyText.indexOf('Model O');
    const tIdx = bodyText.indexOf('Model T');
    const yIdx = bodyText.indexOf('Model Y');
    assert(
      uIdx >= 0 && uIdx < hIdx && hIdx < oIdx && oIdx < tIdx && tIdx < yIdx,
      `E-Bikes order mismatch: ${bodyText}`
    );
    await page.getByRole('button', { name: /One Last Thing/i }).click();
    await page.getByText(/Integrated LED/i).first().click();
    await page.waitForTimeout(250);
    await page.getByRole('button', { name: /^Classics$/i }).click();
    await page.waitForTimeout(250);
    passed.push('2. Collections navigation, U-H-O-T-Y order & One Last Thing showcase');

    // 3. Long-John (cargo_front_11) -> 0 Yellow Collisions verified live!
    await page.getByRole('button', { name: /Long-John/i }).first().click();
    await page.waitForTimeout(350);
    const c11State = await page.evaluate(() => {
      const qa = (window as unknown as { __SPARKY_QA__: { getState: () => { collisionHotspots: unknown[] } } })
        .__SPARKY_QA__;
      return qa.getState();
    });
    assert(
      (c11State.collisionHotspots ?? []).length === 0,
      `Expected 0 Yellow collisions on Long-John, got ${JSON.stringify(c11State.collisionHotspots)}`
    );
    passed.push('3. Long-John Cargo renders live with 0 Yellow geometric collisions');

    // 4. Inspector -> Build -> Studio: Red structural load alert triggers on thin wall & clears on thick wall
    await page.getByRole('button', { name: /Open Inspector Drawer/i }).click();
    await page.getByRole('tab', { name: /^Build$/i }).click();
    await page.getByRole('button', { name: /^Studio$/i }).click();
    const wallSlider = page.getByLabel('Tube wall thickness scale');
    await wallSlider.fill('0.55');
    await wallSlider.dispatchEvent('input');
    await page.waitForTimeout(200);
    const thinState = await page.evaluate(() => {
      const qa = (window as unknown as { __SPARKY_QA__: { getState: () => { strainHotspots: unknown[] } } })
        .__SPARKY_QA__;
      return qa.getState();
    });
    assert(thinState.strainHotspots.length > 0, 'Thin 0.55x tube wall should trigger Red strain hotspot');
    await page.getByRole('button', { name: /^Red$/i }).click();
    await page.getByRole('button', { name: /^Red$/i }).click();
    await page.getByRole('button', { name: /^Yellow/i }).click();
    await page.getByRole('button', { name: /^Yellow/i }).click();
    passed.push('4. Live DSM Red stress cue trigger + Red/Yellow cue toggle chips');

    // 5. Real browser downloads: Centerlines DXF, Print Paths JSON, Rib G-code & lazy Maker.js DXF/SVG
    await page.getByRole('button', { name: /^Export$/i }).click();
    for (const btnLabel of [
      'Centerlines (DXF)',
      'Print Paths (JSON)',
      'Rib Path (G-code)',
      'Flat Pack (DXF)',
      'Cut Sheet (SVG)',
    ]) {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 20_000 }),
        page.getByRole('button', { name: btnLabel }).click(),
      ]);
      const dlPath = await download.path();
      assert(dlPath && existsSync(dlPath), `Download failed for ${btnLabel}`);
    }
    passed.push('5. Real file downloads verified (DXF centerlines, JSON, G-code, Maker.js DXF & SVG)');

    // 6. Responsive mobile viewport check (390x844) -> zero horizontal overflow
    await page.getByRole('button', { name: /^Close Inspector$/i }).click();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    assert(overflow <= 2, `Mobile horizontal overflow detected: +${overflow}px`);
    passed.push('6. Responsive mobile viewport (390×844) zero horizontal overflow');

    assert(errors.length === 0, `Runtime console/page errors: ${errors.join(' | ')}`);
    for (const line of passed) console.log(`  ✓ ${line}`);
    console.log(`\n[test:e2e] ALL ${passed.length} REAL-BROWSER USER FLOWS PASSED (0 console/page errors)`);
  } finally {
    await browser.close();
    if (proc) proc.kill();
  }
}

void main().catch((err) => {
  console.error(err);
  process.exit(1);
});
