import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import * as THREE from 'three';
import {
  classifyMeshBudgetTier,
  measureRuntimeBudget,
  SceneLodController,
} from '../lodAndBudget';
import {
  measureTexelDensityStats,
  normalizeSceneTexelDensity,
} from '../texelDensity';
import { ZebraCurvatureRig } from '../zebraCurvatureShader';

function makePbrTexture(size = 256, repeat = 1): THREE.DataTexture {
  const data = new Uint8Array(size * size * 4).fill(128);
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.repeat.set(repeat, repeat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

describe('texelDensity — world-space UV normalization & seam hiding', () => {
  test('normalizes hero (512 px/m) and chassis (256 px/m) meshes without mutating shared Texture.repeat', () => {
    const sharedTex = makePbrTexture(256, 2);
    const sharedMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      normalMap: sharedTex,
      roughnessMap: sharedTex,
    });

    const root = new THREE.Group();

    // Large hero fairing (1.0 x 0.4 x 0.25 m)
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.4, 0.25), sharedMat);
    fairing.name = 'aero_fairing_shell';
    fairing.position.set(0, 0.6, 0);
    root.add(fairing);

    // Adjacent structural chassis rail (0.6 x 0.08 x 0.08 m)
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.08), sharedMat);
    chassis.name = 'frame_keel_rail';
    chassis.position.set(0, 0.35, 0);
    root.add(chassis);

    // Cylindrical tube whose UV seam should be aligned/hidden
    const forkTube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 16), sharedMat);
    forkTube.name = 'fork_stanchion';
    forkTube.position.set(0.5, 0.5, 0.1);
    root.add(forkTube);

    // Transparent glass canopy should be skipped completely
    const canopy = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 8),
      new THREE.MeshPhysicalMaterial({
        transparent: true,
        opacity: 0.35,
        normalMap: sharedTex,
      })
    );
    canopy.name = 'canopy_glass';
    root.add(canopy);

    const stats = normalizeSceneTexelDensity(root, {
      heroPxPerMeter: 512,
      chassisPxPerMeter: 256,
    });

    assert.equal(stats.meshCount, 3, 'transparent canopy must be skipped');
    assert.equal(stats.pass, true);
    assert.ok(stats.maxAdjacentRatio <= 2.25, `expected adjacent ratio <= 2.25, got ${stats.maxAdjacentRatio}`);
    assert.ok(stats.seamHiddenCount >= 1, 'cylindrical fork stanchion seam must be marked hidden');
    assert.equal(forkTube.userData.uvSeamHidden, true);
    assert.equal(sharedTex.repeat.x, 2, 'shared Texture.repeat.x must NEVER be mutated');
    assert.equal(sharedTex.repeat.y, 2, 'shared Texture.repeat.y must NEVER be mutated');
    assert.ok(Math.abs(fairing.userData.texelPxPerMeter - 512) < 12);
    assert.ok(Math.abs(chassis.userData.texelPxPerMeter - 256) < 12);

    // Idempotent second pass + read-only measurement agreement
    const second = normalizeSceneTexelDensity(root, {
      heroPxPerMeter: 512,
      chassisPxPerMeter: 256,
    });
    const measured = measureTexelDensityStats(root);
    assert.equal(second.medianPxPerMeter, stats.medianPxPerMeter);
    assert.equal(measured.meshCount, stats.meshCount);
    assert.equal(measured.pass, true);
    assert.equal(measured.seamHiddenCount, stats.seamHiddenCount);
  });

  test('clones shared BufferGeometry before scaling UVs so sibling meshes remain independent', () => {
    const tex = makePbrTexture(256, 1);
    const mat = new THREE.MeshStandardMaterial({ map: tex });
    const sharedGeo = new THREE.BoxGeometry(0.5, 0.5, 0.5);

    const root = new THREE.Group();
    const hero = new THREE.Mesh(sharedGeo, mat);
    hero.name = 'hero_tank';
    const chassis = new THREE.Mesh(sharedGeo, mat);
    chassis.name = 'frame_bracket';
    chassis.scale.set(0.25, 0.25, 0.25);
    root.add(hero, chassis);

    normalizeSceneTexelDensity(root, { heroPxPerMeter: 512, chassisPxPerMeter: 256 });
    assert.notEqual(hero.geometry, chassis.geometry, 'shared geometry must be cloned before UV edit');
    assert.ok(Math.abs(hero.userData.texelPxPerMeter - 512) < 15);
    assert.ok(Math.abs(chassis.userData.texelPxPerMeter - 256) < 15);
  });
});

describe('lodAndBudget — tier classification, LOD hysteresis & triangle budgets', () => {
  test('classifies hero, standard, and background meshes accurately', () => {
    const mat = new THREE.MeshStandardMaterial();
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 0.1), mat);
    frameMesh.name = 'm05_frame_spine';
    const rotorMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.004, 16), mat);
    rotorMesh.name = 'front_disc_rotor';
    const rackMesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.3), mat);
    rackMesh.name = 'rear_cargo_deck';
    const nippleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.003, 0.003, 0.01, 6), mat, 32);
    nippleInst.name = 'spoke_nipple_batch';
    const microTagged = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 4), mat);
    microTagged.name = 'unnamed_detail';
    microTagged.userData.sparkyProceduralMicro = true;

    assert.equal(classifyMeshBudgetTier(frameMesh), 'hero');
    assert.equal(classifyMeshBudgetTier(rotorMesh), 'hero');
    assert.equal(classifyMeshBudgetTier(rackMesh), 'standard');
    assert.equal(classifyMeshBudgetTier(nippleInst), 'background');
    assert.equal(classifyMeshBudgetTier(microTagged), 'background');
  });

  test('SceneLodController transitions 0 -> 1 -> 2 with ±0.35m hysteresis and restores visibility on reset()', () => {
    const mat = new THREE.MeshStandardMaterial();
    const root = new THREE.Group();

    const heroFrame = new THREE.Mesh(new THREE.BoxGeometry(1, 0.2, 0.2), mat);
    heroFrame.name = 'aero_frame_tube';

    const subMicroBolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.003, 0.003, 0.006, 6), mat, 24);
    subMicroBolts.name = 'bolt_micro_ring';

    const biggerBgFin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.01), mat);
    biggerBgFin.name = 'heatsink_fin_cluster';

    const hiddenFastener = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), mat);
    hiddenFastener.name = 'hidden_washer';
    hiddenFastener.visible = false;

    root.add(heroFrame, subMicroBolts, biggerBgFin, hiddenFastener);

    const lod = new SceneLodController({ nearDistanceM: 5.0, farDistanceM: 12.0, hysteresisM: 0.35 });
    lod.attach(root);

    // Tier 0 (< 5.0 m): full detail
    assert.equal(lod.update(3.0), 0);
    assert.equal(heroFrame.visible, true);
    assert.equal(subMicroBolts.visible, true);
    assert.equal(biggerBgFin.visible, true);
    assert.equal(hiddenFastener.visible, false, 'originally hidden mesh stays hidden');

    // Hysteresis around 5.0 m: 5.2 m stays Tier 0
    assert.equal(lod.update(5.2), 0);
    assert.equal(subMicroBolts.visible, true);

    // Tier 1 (8.0 m): sub-micro hidden, larger background & hero remain visible
    assert.equal(lod.update(8.0), 1);
    assert.equal(heroFrame.visible, true);
    assert.equal(subMicroBolts.visible, false);
    assert.equal(biggerBgFin.visible, true);

    // Hysteresis around 5.0 m going inward & 12.0 m going outward: stays Tier 1
    assert.equal(lod.update(4.8), 1);
    assert.equal(lod.update(12.2), 1);

    // Tier 2 (16.0 m): all background hidden, hero stays visible
    assert.equal(lod.update(16.0), 2);
    assert.equal(heroFrame.visible, true);
    assert.equal(subMicroBolts.visible, false);
    assert.equal(biggerBgFin.visible, false);

    // Hysteresis around 12.0 m going inward: 11.8 m stays Tier 2
    assert.equal(lod.update(11.8), 2);

    // Reset restores exact base visibility
    lod.reset();
    assert.equal(lod.getActiveTier(), 0);
    assert.equal(subMicroBolts.visible, true);
    assert.equal(biggerBgFin.visible, true);
    assert.equal(hiddenFastener.visible, false);
  });

  test('measureRuntimeBudget counts standard + InstancedMesh tris and enforces backgroundTriPct <= 18%', () => {
    const heroMat = new THREE.MeshStandardMaterial({ color: 0x111111 });
    const glassMat = new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.4 });
    const root = new THREE.Group();

    // Sphere(16, 12) = 352 tris (hero)
    const heroShell = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), heroMat);
    heroShell.name = 'hero_aero_shell';

    // BoxGeometry = 12 tris (standard)
    const standDeck = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.02, 0.2), heroMat);
    standDeck.name = 'cargo_deck';

    // InstancedMesh of 4 boxes = 4 * 12 = 48 tris (background: 48 / 412 = 11.7% <= 18%)
    const bolts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), heroMat, 4);
    bolts.name = 'fastener_bolts';

    // Two overlapping transparent panels
    const glassA = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), glassMat);
    glassA.name = 'windscreen_outer';
    const glassB = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), glassMat);
    glassB.name = 'windscreen_inner';

    root.add(heroShell, standDeck, bolts, glassA, glassB);

    const report = measureRuntimeBudget(root, 0);
    const expectedHero = 352;
    const expectedStandard = 12 + 12 + 12;
    const expectedBg = 48;
    assert.equal(report.heroTriangles, expectedHero);
    assert.equal(report.standardTriangles, expectedStandard);
    assert.equal(report.backgroundTriangles, expectedBg);
    assert.equal(report.totalTriangles, expectedHero + expectedStandard + expectedBg);
    assert.equal(report.drawCalls, 5);
    assert.equal(report.instancedBatches, 1);
    assert.equal(report.uniqueMaterials, 2);
    assert.equal(report.transparentMeshes, 2);
    assert.equal(report.maxStackedTransparentLayers, 2);
    assert.equal(report.pass, true);

    // Oversized background batch (> 18%) triggers pass = false
    const bloatedBg = new THREE.InstancedMesh(new THREE.BoxGeometry(0.01, 0.01, 0.01), heroMat, 40);
    bloatedBg.name = 'excess_weld_beads';
    root.add(bloatedBg);
    const failReport = measureRuntimeBudget(root, 0);
    assert.ok(failReport.backgroundTriPct > 18);
    assert.equal(failReport.pass, false);
  });
});

describe('zebraCurvatureShader — Class-A reflection stripes & lossless material restore', () => {
  test('applies Zebra ShaderMaterial to solid meshes, skips overlays/volumetrics/glass, and restores exact material refs', () => {
    const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xc81d18, clearcoat: 1.0 });
    const trimMatA = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const trimMatB = new THREE.MeshStandardMaterial({ color: 0xf97316 });
    const glassMat = new THREE.MeshPhysicalMaterial({ transparent: true, opacity: 0.35 });
    const volMat = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending });
    const overlayMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    const root = new THREE.Group();

    const solidTank = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), paintMat);
    solidTank.name = 'chopper_tank';

    const multiMatShell = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.2), [trimMatA, trimMatB]);
    multiMatShell.name = 'fairing_panel';

    const canopyGlass = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 8), glassMat);
    canopyGlass.name = 'fighter_canopy';

    const volumetricBeam = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.8, 16), volMat);
    volumetricBeam.name = 'volumetric_headlight_cone';
    volumetricBeam.userData.isVolumetricLight = true;

    const overlayGroup = new THREE.Group();
    overlayGroup.userData.isEngineeringOverlay = true;
    const cogBall = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), overlayMat);
    overlayGroup.add(cogBall);

    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), trimMatA);
    floorMesh.name = 'studio_reflective_floor';
    floorMesh.userData.skipZebra = true;

    root.add(solidTank, multiMatShell, canopyGlass, volumetricBeam, overlayGroup, floorMesh);

    const zebra = new ZebraCurvatureRig({ stripeFrequency: 16 });
    assert.equal(zebra.isEnabled(), false);

    // Enable Zebra mode
    zebra.setEnabled(root, true);
    assert.equal(zebra.isEnabled(), true);
    assert.equal(solidTank.material, zebra.material);
    assert.equal(multiMatShell.material, zebra.material);

    // Skipped helpers & transparent canopy keep original materials untouched
    assert.equal(canopyGlass.material, glassMat);
    assert.equal(volumetricBeam.material, volMat);
    assert.equal(cogBall.material, overlayMat);
    assert.equal(floorMesh.material, trimMatA);

    // Idempotent repeated enable does NOT corrupt cached original materials
    zebra.setEnabled(root, true);
    assert.equal(solidTank.material, zebra.material);

    // Reapply onto a newly added bike mesh while enabled
    const newFenderMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0 });
    const newFender = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.12), newFenderMat);
    newFender.name = 'front_fender';
    root.add(newFender);
    zebra.reapplyIfEnabled(root);
    assert.equal(newFender.material, zebra.material);

    // Disable Zebra mode -> exact original object & array references restored 100% losslessly!
    zebra.setEnabled(root, false);
    assert.equal(zebra.isEnabled(), false);
    assert.equal(solidTank.material, paintMat);
    assert.ok(Array.isArray(multiMatShell.material));
    assert.equal((multiMatShell.material as THREE.Material[])[0], trimMatA);
    assert.equal((multiMatShell.material as THREE.Material[])[1], trimMatB);
    assert.equal(newFender.material, newFenderMat);

    // Dispose after re-enabling also restores cleanly
    zebra.setEnabled(root, true);
    assert.equal(solidTank.material, zebra.material);
    zebra.dispose();
    assert.equal(zebra.isEnabled(), false);
    assert.equal(solidTank.material, paintMat);
  });
});
