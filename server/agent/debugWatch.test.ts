import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { DEBUG, resolveDebugMode } from '../../src/config/debug';
import { clearPartFixRequests, listPartFixRequests, submitPartFixRequest } from './fixRequestQueue';
import {
  computeSnapshotDiffs,
  pickPreferredOllamaModel,
  scanWorkspaceFiles,
  type WatchFileSnapshot,
} from './ollamaWatchCron';

test('DEBUG defaults to true and disables cleanly when explicitly set to false', () => {
  assert.equal(DEBUG, true);
  assert.equal(resolveDebugMode(true), true);
  assert.equal(resolveDebugMode(false), false);
});

test('computeSnapshotDiffs detects modified, added, and deleted source files accurately', () => {
  const prev = new Map<string, WatchFileSnapshot>([
    [
      'src/example.ts',
      {
        relPath: 'src/example.ts',
        mtimeMs: 1,
        size: 20,
        sha256: 'oldhash',
        content: 'const a = 1;\nconst b = 2;\nreturn a + b;',
      },
    ],
    [
      'src/removed.ts',
      {
        relPath: 'src/removed.ts',
        mtimeMs: 1,
        size: 10,
        sha256: 'rmhash',
        content: 'export const x = 1;',
      },
    ],
  ]);

  const next = new Map<string, WatchFileSnapshot>([
    [
      'src/example.ts',
      {
        relPath: 'src/example.ts',
        mtimeMs: 2,
        size: 20,
        sha256: 'newhash',
        content: 'const a = 1;\nconst b = 42;\nreturn a + b;',
      },
    ],
    [
      'src/added.ts',
      {
        relPath: 'src/added.ts',
        mtimeMs: 2,
        size: 16,
        sha256: 'addhash',
        content: 'export const y = 9;',
      },
    ],
  ]);

  const diffs = computeSnapshotDiffs(prev, next);
  assert.equal(diffs.length, 3);
  assert.equal(diffs.find((d) => d.relPath === 'src/example.ts')?.status, 'modified');
  assert.ok(diffs.find((d) => d.relPath === 'src/example.ts')?.diffText.includes('+ const b = 42;'));
  assert.equal(diffs.find((d) => d.relPath === 'src/added.ts')?.status, 'added');
  assert.equal(diffs.find((d) => d.relPath === 'src/removed.ts')?.status, 'deleted');
});

test('scanWorkspaceFiles scans temporary workspace and ignores node_modules/dist', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebike-watch-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmpDir, 'node_modules'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'src/a.ts'), 'export const ok = true;\n');
    fs.writeFileSync(path.join(tmpDir, 'node_modules/ignored.ts'), 'export const bad = true;\n');

    const snap = scanWorkspaceFiles(tmpDir, ['src', 'node_modules']);
    assert.equal(snap.has('src/a.ts'), true);
    assert.equal(snap.has('node_modules/ignored.ts'), false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('pickPreferredOllamaModel selects local instruct model reliably', () => {
  const picked = pickPreferredOllamaModel([
    'hf.co/LiquidAI/LFM2.5-1.2B-Instruct-GGUF:latest',
    'lmstudio/ministral-3-3b-instruct-2512:latest',
  ]);
  assert.equal(picked, 'lmstudio/ministral-3-3b-instruct-2512:latest');
  assert.equal(pickPreferredOllamaModel([], 'fallback:latest'), 'fallback:latest');
});

test('submitPartFixRequest records structured part issue report and clears cleanly', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebike-fixq-'));
  try {
    const rec = await submitPartFixRequest(
      {
        modelId: 'rtrike_06',
        partId: 'm06_drivetrain',
        partName: 'Chain Differential & Dual Drive',
        userNote: 'Check chain clearance near differential idler',
        twoSeaterMode: true,
        steerDeg: 18,
      },
      tmpDir
    );
    assert.equal(rec.builderFile, 'src/three/builders/buildAVReverseTrike.ts');
    assert.ok(rec.promptForAgent.includes('2P Extended'));
    assert.ok(rec.promptForAgent.includes('Check chain clearance near differential idler'));

    const listed = listPartFixRequests(tmpDir);
    assert.equal(listed.length, 1);
    assert.equal(listed[0].id, rec.id);

    clearPartFixRequests(tmpDir);
    assert.equal(listPartFixRequests(tmpDir).length, 0);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
