import assert from 'node:assert/strict';
import test from 'node:test';
import { layoutCalloutLabels, type RawProjectedAnchor } from './labelLayout';

function makeCluster(count: number, cx: number, cy: number, radius: number): RawProjectedAnchor[] {
  const out: RawProjectedAnchor[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    out.push({
      id: `lbl_${i}`,
      partId: `part_${i % 4}`,
      tier: i % 3 === 0 ? 'part' : 'subpart',
      label: `Component Layer ${i + 1}`,
      detail: `Engineering detail ${i + 1}`,
      category: 'Powertrain',
      anchorX: cx + Math.cos(a) * radius,
      anchorY: cy + Math.sin(a) * radius,
      depth: 0.4 + (i / count) * 0.2,
      selected: i === 0,
      dimmed: i > 0,
    });
  }
  return out;
}

test('layoutCalloutLabels resolves all pill overlaps on a dense 14-label cluster inside safe margins', () => {
  const vp = {
    width: 1280,
    height: 720,
    marginTop: 18,
    marginBottom: 82,
    marginLeft: 16,
    marginRight: 16,
  };
  const result = layoutCalloutLabels(makeCluster(14, 640, 360, 48), vp);
  assert.equal(result.length, 14);

  for (let i = 0; i < result.length; i++) {
    const a = result[i];
    assert.ok(a.labelX - a.width * 0.5 >= vp.marginLeft - 0.5, `${a.id} escaped left margin`);
    assert.ok(a.labelX + a.width * 0.5 <= vp.width - vp.marginRight + 0.5, `${a.id} escaped right margin`);
    assert.ok(a.labelY - a.height * 0.5 >= vp.marginTop - 0.5, `${a.id} escaped top margin`);
    assert.ok(a.labelY + a.height * 0.5 <= vp.height - vp.marginBottom + 0.5, `${a.id} escaped bottom margin`);
    assert.ok(Number.isFinite(a.elbowX) && Number.isFinite(a.elbowY));

    for (let j = i + 1; j < result.length; j++) {
      const b = result[j];
      const overlapX = (a.width + b.width) * 0.5 - Math.abs(a.labelX - b.labelX);
      const overlapY = (a.height + b.height) * 0.5 - Math.abs(a.labelY - b.labelY);
      assert.ok(!(overlapX > 1 && overlapY > 1), `Pills ${a.id} and ${b.id} overlapped (${overlapX.toFixed(1)}x${overlapY.toFixed(1)})`);
    }
  }
});

test('layoutCalloutLabels declutters a dense 28-label burst inside drawer inset', () => {
  const vp = {
    width: 1440,
    height: 820,
    marginTop: 18,
    marginBottom: 82,
    marginLeft: 16,
    marginRight: 336,
  };
  const cluster = [
    ...makeCluster(14, 520, 400, 95),
    ...makeCluster(14, 620, 380, 120).map((item, idx) => ({
      ...item,
      id: `b_${idx}`,
      label: `Sub-Part ${idx + 1}`,
    })),
  ];
  const result = layoutCalloutLabels(cluster, vp);
  assert.equal(result.length, 28);

  let overlapPairs = 0;
  for (let i = 0; i < result.length; i++) {
    const a = result[i];
    assert.ok(a.labelX + a.width * 0.5 <= vp.width - vp.marginRight + 0.5);
    for (let j = i + 1; j < result.length; j++) {
      const b = result[j];
      const overlapX = (a.width + b.width) * 0.5 - Math.abs(a.labelX - b.labelX);
      const overlapY = (a.height + b.height) * 0.5 - Math.abs(a.labelY - b.labelY);
      if (overlapX > 2 && overlapY > 2) overlapPairs++;
    }
  }
  assert.equal(overlapPairs, 0, `Expected 0 overlapping pill pairs, got ${overlapPairs}`);
});

test('layoutCalloutLabels is deterministic and handles empty or tiny viewports cleanly', () => {
  assert.deepEqual(layoutCalloutLabels([], { width: 1280, height: 720 }), []);
  assert.deepEqual(layoutCalloutLabels(makeCluster(4, 50, 50, 10), { width: 80, height: 80 }), []);

  const sample = makeCluster(8, 600, 340, 32);
  const a = layoutCalloutLabels(sample, { width: 1280, height: 720 });
  const b = layoutCalloutLabels(sample, { width: 1280, height: 720 });
  assert.deepEqual(a, b);
});
