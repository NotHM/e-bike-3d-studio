import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { initSparkyWasm } from '../wasm/wasmBridge';
import {
  extractStructuralStrainHotspots,
  solveVehicleFrameStructure,
} from './engineeringAnalysis';
import { analyzeSceneGeometricCollisions } from './collisionAnalysis';
import {
  buildEditablePathBundle,
  exportMeshCreaseWireframeToDXF,
  exportPrintPathsToGCode,
  exportPrintPathsToJSON,
  exportSkeletonToDXF,
} from './pathAndSkeletonExporter';
import { EngineeringOverlayRig } from '../three/engineeringOverlays';

test('strain-pop flags overloaded tube on thin wall and clears when reinforced with thick E-Bike shell', async () => {
  await initSparkyWasm();
  const stock = solveVehicleFrameStructure('road_aero_13', 'iso_vertical', 80);
  const thin = solveVehicleFrameStructure('road_aero_13', 'iso_vertical', 80, {
    tubeWallScale: 0.55,
  });
  const reinforced = solveVehicleFrameStructure('road_aero_13', 'iso_vertical', 80, {
    frameShellPreset: 'aero_beam_mono',
    frameShellThickness: 'thick',
  });

  assert.ok(thin.minFos < stock.minFos);
  assert.ok(reinforced.minFos > stock.minFos);

  const thinHotspots = extractStructuralStrainHotspots(thin, 2);
  const reinforcedHotspots = extractStructuralStrainHotspots(reinforced, 2);
  assert.ok(thinHotspots.length > 0);
  assert.equal(thinHotspots[0].severity, 'critical');
  assert.ok(thinHotspots[0].advice.length > 10);
  assert.equal(reinforcedHotspots.length, 0);
});

test('EngineeringOverlayRig mounts & animates subtle non-solid strain-pop sprites and cleans up when safe', () => {
  const rig = new EngineeringOverlayRig();
  assert.equal(rig.hasActiveStrainPop(), false);

  rig.setStrainHotspots(
    [
      {
        tubeId: 'mono_stay',
        label: 'Mono rear stay',
        position: [-0.35, 0.52, 0.05],
        fos: 1.08,
        vonMisesMpa: 520,
        severity: 'critical',
        advice: 'Increase stay wall or add shell.',
      },
    ],
    true,
    true
  );

  assert.equal(rig.hasActiveStrainPop(), true);
  let foundSprite: THREE.Sprite | null = null;
  rig.group.traverse((obj) => {
    if ((obj as THREE.Sprite).isSprite && obj.name === 'strain_pop_mono_stay') {
      foundSprite = obj as THREE.Sprite;
    }
  });
  assert.ok(foundSprite !== null);
  assert.equal((foundSprite as THREE.Sprite).userData.isNonSolidHelper, true);
  assert.equal((foundSprite as THREE.Sprite).userData.skipZebra, true);

  rig.update(0.15);
  assert.ok((foundSprite as THREE.Sprite).scale.x > 0.01);

  rig.setStrainHotspots([], true, false);
  assert.equal(rig.hasActiveStrainPop(), false);
  rig.dispose();
});

test('exports valid AutoCAD R12 3D centerlines DXF, JSON paths & bed-safe G-code with hotspot reinforcement', async () => {
  await initSparkyWasm();
  const bundle = buildEditablePathBundle('road_aero_13', {
    loadCase: 'bump_25g',
    riderMassKg: 90,
    solveContext: { tubeWallScale: 0.7 },
  });

  assert.equal(bundle.units, 'mm');
  assert.ok(bundle.frameCenterlines.length >= 6);
  assert.equal(bundle.cablePaths.length, 3);
  assert.equal(bundle.datumAxes.length, 4);
  assert.ok(bundle.stressHotspots.length > 0);
  assert.ok(bundle.printPasses.some((p) => p.role === 'stress_reinforcement'));

  const dxf = exportSkeletonToDXF(bundle);
  assert.ok(dxf.includes('AC1009'));
  assert.ok(dxf.includes('FRAME_CENTERLINES'));
  assert.ok(dxf.includes('CABLE_ROUTING'));
  assert.ok(dxf.includes('DATUM_AXLES'));
  assert.ok(dxf.includes('STRESS_HOTSPOTS'));
  assert.ok(dxf.includes('EOF'));
  assert.ok(!dxf.includes('NaN'));

  const json = exportPrintPathsToJSON(bundle);
  const parsed = JSON.parse(json) as { schema: string; modelId: string };
  assert.equal(parsed.schema, 'sparky-editable-paths/v1');
  assert.equal(parsed.modelId, 'road_aero_13');

  const gcode = exportPrintPathsToGCode(bundle, { bedSizeMm: 220, ribLayers: 3 });
  assert.ok(gcode.includes('G21 ; millimeters'));
  assert.ok(gcode.includes('M83 ; relative extrusion'));
  assert.ok(gcode.includes(';TYPE:STRESS_REINFORCEMENT'));
  assert.ok(gcode.includes(';LAYER:2'));
  const xyMatches = [...gcode.matchAll(/X(-?\d+\.\d+)\s+Y(-?\d+\.\d+)/g)];
  assert.ok(xyMatches.length > 6);
  for (const m of xyMatches) {
    const x = Number(m[1]);
    const y = Number(m[2]);
    assert.ok(x >= 0 && x <= 220);
    assert.ok(y >= 0 && y <= 220);
  }
});

test('exportMeshCreaseWireframeToDXF strips diagonal triangle soup and skips non-solid helpers', () => {
  const root = new THREE.Group();
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), new THREE.MeshBasicMaterial());
  box.userData.partId = 'frame_main';
  root.add(box);

  const helper = new THREE.Mesh(
    new THREE.PlaneGeometry(2.0, 2.0),
    new THREE.MeshBasicMaterial()
  );
  helper.userData.isNonSolidHelper = true;
  root.add(helper);

  const res = exportMeshCreaseWireframeToDXF(root, { thresholdDeg: 28 });
  // A cube has exactly 12 clean crease edges (NOT 18 with 6 diagonal triangle edges!)
  assert.equal(res.segmentCount, 12);
  assert.equal(res.layerCount, 1);
  assert.ok(res.dxf.includes('PART_FRAME_MAIN'));
  assert.ok(res.dxf.includes('EOF'));
});

test('yellow collision detector catches fork-crown / tire penetration mathematically and mounts yellow sprites', () => {
  const root = new THREE.Group();
  // Synthetic 20" front wheel (outerR=0.255m at [0.805, 0.255, 0])
  const wheelG = new THREE.Group();
  wheelG.userData.partId = 'c11_front_wheel';
  const tire = new THREE.Mesh(
    new THREE.TorusGeometry(0.23, 0.025, 10, 24),
    new THREE.MeshBasicMaterial()
  );
  tire.position.set(0.805, 0.255, 0);
  wheelG.add(tire);
  root.add(wheelG);

  // Deliberately colliding fork crown sitting 60mm inside the 20" tire
  const forkG = new THREE.Group();
  forkG.userData.partId = 'c11_fork';
  const badCrown = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.03, 0.11),
    new THREE.MeshBasicMaterial()
  );
  badCrown.position.set(0.72, 0.43, 0);
  forkG.add(badCrown);
  root.add(forkG);

  const hits = analyzeSceneGeometricCollisions('cargo_front_11', root);
  assert.ok(hits.length > 0);
  assert.equal(hits[0].severity, 'critical');
  assert.equal(hits[0].category, 'fork_crown_clearance');
  assert.ok(hits[0].penetrationMm >= 15);
  assert.ok(hits[0].measurement.includes('circum'));

  // Verify yellow 4-arc sprite mounts as non-solid helper and clears cleanly once fixed
  const rig = new EngineeringOverlayRig();
  rig.setCollisionHotspots(hits, true, true);
  assert.equal(rig.hasActiveCollisionPop(), true);
  let foundYellow = false;
  rig.group.traverse((o) => {
    if ((o as THREE.Sprite).isSprite && o.name.startsWith('collision_pop_')) {
      foundYellow = true;
      assert.equal(o.userData.isNonSolidHelper, true);
    }
  });
  assert.equal(foundYellow, true);
  rig.update(0.2);

  // Move fork crown cleanly above tire (y=0.54 -> r=297mm > 255mm) -> collision disappears!
  badCrown.position.set(0.74, 0.54, 0);
  const fixedHits = analyzeSceneGeometricCollisions('cargo_front_11', root);
  assert.equal(fixedHits.length, 0);
  rig.setCollisionHotspots(fixedHits, true, false);
  assert.equal(rig.hasActiveCollisionPop(), false);
  rig.dispose();
});

