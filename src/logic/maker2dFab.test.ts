import assert from 'node:assert/strict';
import test from 'node:test';
import { BIKE_FRAME_SPECS } from './frameGeometry';
import { generateMaker2dFabPack } from './maker2dFab';
import type { BikeModelId } from '../types/studio';

test('Maker.js 2D fabrication engine emits true ARC & CIRCLE DXF entities, valid SVG, and OpenSCAD bridge', async () => {
  const res = await generateMaker2dFabPack('road_aero_13', {
    part: 'sheet',
    kerfMm: 0.15,
    cncBitDiaMm: 3.175,
  });

  assert.equal(res.units, 'mm');
  assert.equal(res.parts.length, 4);
  assert.ok(res.dxf.includes('ARC'));
  assert.ok(res.dxf.includes('CIRCLE'));
  assert.ok(res.dxf.includes('CUT_OUTER'));
  assert.ok(res.dxf.includes('CUT_INNER'));
  assert.ok(res.dxf.includes('DOGBONE_SLOT'));
  assert.ok(!res.dxf.includes('NaN'));
  assert.ok(res.svg.startsWith('<svg'));
  assert.ok(res.svg.includes('</svg>'));
  assert.ok(res.scad25dWrapper.includes('linear_extrude'));
  assert.ok(res.boundingMm.width > 100 && res.boundingMm.height > 100);
});

test('Kerf compensation expands outer laser cut contours measurably vs zero kerf', async () => {
  const nominal = await generateMaker2dFabPack('cargo_front_11', {
    part: 'dropouts',
    kerfMm: 0,
  });
  const kerfed = await generateMaker2dFabPack('cargo_front_11', {
    part: 'dropouts',
    kerfMm: 1.0,
  });

  assert.ok(
    kerfed.boundingMm.width > nominal.boundingMm.width + 0.5,
    `Expected kerfed width (${kerfed.boundingMm.width}) > nominal (${nominal.boundingMm.width})`
  );
  assert.ok(
    kerfed.boundingMm.height > nominal.boundingMm.height + 0.5,
    `Expected kerfed height (${kerfed.boundingMm.height}) > nominal (${nominal.boundingMm.height})`
  );
});

test('All 12 frame vehicles generate clean non-NaN Maker.js 2D cut sheets with CNC dogbone jigs', async () => {
  const ids = Object.keys(BIKE_FRAME_SPECS) as Array<Exclude<BikeModelId, 'wheel_00'>>;
  for (const id of ids) {
    const res = await generateMaker2dFabPack(id, {
      part: 'sheet',
      kerfMm: 0.15,
      cncBitDiaMm: 3.175,
    });
    assert.ok(res.dxf.length > 500, `${id} DXF unexpectedly small`);
    assert.ok(!res.dxf.includes('NaN'), `${id} DXF contains NaN`);
    assert.ok(!res.svg.includes('NaN'), `${id} SVG contains NaN`);
    assert.ok(res.dxf.includes('DOGBONE_SLOT'), `${id} missing CNC dogbone jig layer`);
  }
});
