import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  computeSeparationMTV,
  computeUnionBox,
  evaluateMechanicalFit,
  mergeClosestColliderBoxes,
  resolvePartMovement,
  type PhysicsPartSnapshot,
} from './partPhysics';
import {
  createCableHarness,
  createChamferedEnclosure,
  createConformalDecal,
  createFatWheel,
  createHardwareFasteners,
  createLoftedHull,
  createRollerChainLoop,
  createTrussPlateWithCutouts,
} from '../three/geometryHelpers';
import { createStudioMaterials, disposeStudioMaterials } from '../three/materials';

function makeBoxPart(
  id: string,
  basePos: [number, number, number],
  halfExtents: [number, number, number],
  mechanicalFits: PhysicsPartSnapshot['mechanicalFits'] = {}
): PhysicsPartSnapshot {
  const box = {
    min: [-halfExtents[0], -halfExtents[1], -halfExtents[2]] as [number, number, number],
    max: [halfExtents[0], halfExtents[1], halfExtents[2]] as [number, number, number],
  };
  return {
    id,
    name: id,
    visible: true,
    basePos,
    offset: [0, 0, 0],
    localColliders: [box],
    localUnionBox: box,
    mechanicalFits,
  };
}

test('computeUnionBox wraps compound boxes tightly', () => {
  const u = computeUnionBox([
    { min: [-0.2, 0.1, -0.1], max: [0.2, 0.3, 0.1] },
    { min: [-0.5, 0.0, -0.05], max: [0.1, 0.5, 0.2] },
  ]);
  assert.deepEqual(u.min, [-0.5, 0.0, -0.1]);
  assert.deepEqual(u.max, [0.2, 0.5, 0.2]);
});

test('computeSeparationMTV resolves overlap along minimum penetration axis', () => {
  const a = { min: [0.0, 0.0, 0.0] as [number, number, number], max: [1.0, 1.0, 1.0] as [number, number, number] };
  const b = { min: [0.85, -0.2, -0.2] as [number, number, number], max: [1.85, 1.2, 1.2] as [number, number, number] };
  const mtv = computeSeparationMTV(a, b, 0);
  assert.ok(mtv);
  assert.ok(Math.abs(mtv[0] - -0.15) < 1e-6);
  assert.equal(mtv[1], 0);
  assert.equal(mtv[2], 0);
});

test('non-fitting parts cannot pass through each other when dragged', () => {
  const wheel = makeBoxPart('wheel', [0.6, 0.33, 0], [0.25, 0.25, 0.1]);
  const tank = makeBoxPart('tank', [0.0, 0.33, 0], [0.2, 0.2, 0.1]);
  const result = resolvePartMovement('wheel', [-0.6, 0, 0], [wheel, tank], {
    magneticSnap: false,
  });

  // Wheel starts at x=0.6 (left edge 0.35), tank is at x=0 (right edge 0.20).
  // Moving wheel to x=0 would overlap; solver must stop wheel outside tank at x >= 0.45 (offset >= -0.15)
  const finalWheelX = wheel.basePos[0] + result.resolvedOffset[0];
  assert.ok(finalWheelX >= 0.448, `Expected wheel to stop outside tank, got x=${finalWheelX}`);
  assert.ok(result.blockedByIds.includes('tank'));
});

test('hollow compound frame allows battery inside bay while blocking collision with frame tubes', () => {
  // Hollow U-frame made of top rail (y=0.8) and bottom rail (y=0.3), leaving y=0.38..0.72 open
  const frame: PhysicsPartSnapshot = {
    id: 'frame',
    name: 'Frame',
    visible: true,
    basePos: [0, 0, 0],
    offset: [0, 0, 0],
    localColliders: [
      { min: [-0.3, 0.74, -0.1], max: [0.3, 0.84, 0.1] },
      { min: [-0.3, 0.24, -0.1], max: [0.3, 0.34, 0.1] },
    ],
    localUnionBox: { min: [-0.3, 0.24, -0.1], max: [0.3, 0.84, 0.1] },
    mechanicalFits: {},
  };
  const battery = makeBoxPart('battery', [0, 0.54, 0], [0.15, 0.12, 0.08]);
  battery.offset = [0, 0, 0.4]; // Start exploded out to +Z

  // Sliding battery straight inward along -Z into the open bay (y=0.42..0.66) succeeds freely
  const slideIn = resolvePartMovement('battery', [0, 0, 0], [frame, battery], {
    magneticSnap: false,
  });
  assert.ok(Math.abs(slideIn.resolvedOffset[2]) < 1e-4);
  assert.equal(slideIn.blockedByIds.length, 0);

  // Pushing battery UP (+Y) into the top frame tube is blocked cleanly
  battery.offset = [0, 0, 0];
  const pushUp = resolvePartMovement('battery', [0, 0.3, 0], [frame, battery], {
    magneticSnap: false,
  });
  assert.ok(pushUp.resolvedOffset[1] < 0.12, `Expected top rail to block battery upward, got dy=${pushUp.resolvedOffset[1]}`);
  assert.ok(pushUp.blockedByIds.includes('frame'));
});

test('mechanical fit allows axle and dropout overlap inside aligned socket, blocks when misaligned', () => {
  const fork = makeBoxPart('fork', [0.6, 0.33, 0], [0.06, 0.08, 0.11]);
  const wheel = makeBoxPart('wheel', [0.6, 0.33, 0], [0.25, 0.25, 0.08], {
    fork: {
      maxSocketOverlap: 0.2,
      alignmentTolerance: 0.06,
      slideAxis: [1, 0, 0],
    },
  });
  wheel.offset = [0.22, 0, 0];

  // Aligned along X slideAxis -> wheel seats into fork dropout
  const fitCheck = evaluateMechanicalFit(wheel, [0, 0, 0], fork, [0, 0, 0]);
  assert.equal(fitCheck.withinSocket, true);
  const seated = resolvePartMovement('wheel', [0, 0, 0], [fork, wheel], {
    magneticSnap: false,
  });
  assert.ok(Math.abs(seated.resolvedOffset[0]) < 1e-3);

  // Misaligned vertically by 0.18m -> outside tolerance, collision prevents interpenetration
  wheel.offset = [0.35, 0.18, 0];
  const misaligned = resolvePartMovement('wheel', [0, 0.18, 0], [fork, wheel], {
    magneticSnap: false,
  });
  assert.ok(misaligned.resolvedOffset[0] > 0.25, 'Misaligned wheel should be blocked outside fork');
  assert.ok(misaligned.blockedByIds.includes('fork'));
});

test('floor plane prevents dragging parts underground', () => {
  const wheel = makeBoxPart('wheel', [0.6, 0.33, 0], [0.3, 0.33, 0.07]);
  const res = resolvePartMovement('wheel', [0, -0.5, 0], [wheel], {
    floorY: 0,
    magneticSnap: false,
  });
  assert.ok(Math.abs(res.resolvedOffset[1]) < 1e-6);
  assert.equal(res.hitFloor, true);
});

test('fast drag sweep does not tunnel through thin solid panels or rotors', () => {
  const rotor = makeBoxPart('rotor', [0, 0.4, 0], [0.12, 0.12, 0.003]);
  const caliper = makeBoxPart('caliper', [0, 0.4, 0.18], [0.05, 0.05, 0.04]);

  // Single massive -Z drag trying to cross right past the 6mm rotor
  const res = resolvePartMovement('caliper', [0, 0, -0.65], [rotor, caliper], {
    magneticSnap: false,
  });

  const finalZ = caliper.basePos[2] + res.resolvedOffset[2];
  assert.ok(
    finalZ >= 0.042,
    `Expected caliper to stop on +Z face of thin rotor (z >= 0.042), got z=${finalZ}`
  );
  assert.ok(res.blockedByIds.includes('rotor'));
});

test('multi-box collider stops accurately without stale-transform double jumps', () => {
  const frame: PhysicsPartSnapshot = {
    id: 'frame',
    name: 'Frame',
    visible: true,
    basePos: [0, 0, 0],
    offset: [0, 0, 0],
    localColliders: [
      { min: [-0.2, 0.25, -0.05], max: [0.2, 0.35, 0.05] },
      { min: [-0.2, 0.35, -0.05], max: [0.2, 0.45, 0.05] },
    ],
    localUnionBox: { min: [-0.2, 0.25, -0.05], max: [0.2, 0.45, 0.05] },
    mechanicalFits: {},
  };
  const battery = makeBoxPart('battery', [0, 0.35, 0.3], [0.1, 0.08, 0.06]);

  const res = resolvePartMovement('battery', [0, 0, -0.35], [frame, battery], {
    magneticSnap: false,
  });
  const finalZ = battery.basePos[2] + res.resolvedOffset[2];
  // Frame maxZ = 0.05, battery halfZ = 0.06 -> flush contact is z = 0.11 (no over-push beyond 0.12)
  assert.ok(finalZ >= 0.108 && finalZ <= 0.115, `Expected clean flush Z ~ 0.11, got ${finalZ}`);
  assert.ok(res.blockedByIds.includes('frame'));
});

test('mergeClosestColliderBoxes keeps spatially separated regions hollow', () => {
  const spreadBoxes = Array.from({ length: 60 }, (_, idx) => {
    const x = (idx % 2 === 0 ? -1 : 1) * 0.4 + (idx % 5) * 0.02;
    const y = 0.2 + Math.floor(idx / 10) * 0.06;
    return {
      min: [x - 0.01, y - 0.01, -0.02] as [number, number, number],
      max: [x + 0.01, y + 0.01, 0.02] as [number, number, number],
    };
  });
  const reduced = mergeClosestColliderBoxes(spreadBoxes, 20);
  assert.equal(reduced.length, 20);
  // Every reduced box should stay strictly on either the left (-X) or right (+X) rail, leaving x=0 open
  for (const b of reduced) {
    assert.ok(!(b.min[0] < -0.1 && b.max[0] > 0.1), 'Hollow center gap must stay unobstructed');
  }
});

test('industrial-design geometry helpers build valid meshes and preserve exact wheel outerR', () => {
  const g = globalThis as unknown as { document?: unknown };
  if (typeof g.document === 'undefined') {
    const noopCtx = new Proxy(
      {
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        createLinearGradient: () => ({ addColorStop: () => undefined }),
        createRadialGradient: () => ({ addColorStop: () => undefined }),
      },
      { get: (t, p) => (p in t ? (t as Record<string | symbol, unknown>)[p] : () => undefined) }
    );
    g.document = {
      createElement: () => ({ width: 256, height: 256, getContext: () => noopCtx }),
    };
  }

  const m = createStudioMaterials(1);
  try {
    // 1. Upgraded LatheGeometry fat wheel preserves exact outer radius & marks instanced tread helper
    for (const style of ['knobby', 'mx_knobby', 'street'] as const) {
      const wheel = createFatWheel(
        { outerR: 0.33, tubeR: 0.068, rimColorMat: m.rimBlack, treadStyle: style, spokeStyle: 'wire' },
        m
      );
      const box = new THREE.Box3().setFromObject(wheel);
      const minY = box.min.y;
      assert.ok(
        Math.abs(minY + 0.33) < 0.015,
        `Expected ${style} wheel minY ~ -0.33, got ${minY}`
      );
      let hasInstancedTread = false;
      wheel.traverse((o) => {
        if ((o as THREE.InstancedMesh).isInstancedMesh && o.userData.isNonSolidHelper) {
          hasInstancedTread = true;
        }
      });
      assert.equal(hasInstancedTread, true, `Expected InstancedMesh helper on ${style} wheel`);
    }

    // 2. createLoftedHull produces indexed mesh with outward normals & UVs
    const hull = createLoftedHull(
      [
        { x: -0.2, points: [[0, 0.05], [0.06, 0], [0, -0.05], [-0.06, 0]] },
        { x: 0.2, points: [[0, 0.08], [0.09, 0], [0, -0.08], [-0.09, 0]] },
      ],
      true,
      m.carbonTwill
    );
    assert.ok(hull.geometry.getIndex()!.count > 0);
    assert.ok(hull.geometry.getAttribute('normal')!.count > 0);
    assert.ok(hull.geometry.getAttribute('uv')!.count > 0);

    // 3. createChamferedEnclosure with louvers, seam, and corner bolts
    const enc = createChamferedEnclosure(0.24, 0.14, 0.12, 0.018, m.anodizedGunmetal, {
      louvers: 4,
      boltMat: m.cncBillet,
      seamMat: m.matteBlack,
    });
    assert.ok(enc.children.length >= 4);

    // 4. createConformalDecal conforms to mesh & handles empty fallback safely
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 16), m.candyRed);
    const decal = createConformalDecal(cyl, [0, 0, 0.1], [0, 0, 0], [0.08, 0.04, 0.06], m.neutralPlateDark);
    assert.equal(decal.userData.isDecal, true);
    assert.ok((decal.material as THREE.Material).polygonOffset);
    const emptyFallback = createConformalDecal(
      new THREE.Mesh(new THREE.BufferGeometry(), m.matteBlack),
      [0, 0, 0],
      [0, 0, 0],
      [0.05, 0.05, 0.05],
      m.matteBlack
    );
    assert.ok(emptyFallback.geometry.getAttribute('position')!.count > 0);

    // 5. createCableHarness with P-clamps
    const harness = createCableHarness(
      [[0, 0, 0], [0.2, 0.1, 0.02], [0.4, 0.05, 0.04]],
      0.004,
      m.matteBlack,
      [[0.2, 0.1, 0.02]],
      m.cncBillet
    );
    assert.ok(harness.children.length >= 4);

    // 6. createRollerChainLoop with sprockets + instanced links/rollers
    const chain = createRollerChainLoop([0, 0.3, 0], [-0.55, 0.33, 0], 0.105, 0.045, 0.08, m.matteBlack, m.steel);
    let instCount = 0;
    chain.traverse((o) => {
      if ((o as THREE.InstancedMesh).isInstancedMesh) instCount++;
    });
    assert.equal(instCount, 2);

    // 7. createHardwareFasteners
    const bolts = createHardwareFasteners(
      [{ pos: [0, 0, 0], dir: [0, 1, 0] }, { pos: [0.05, 0, 0], dir: [1, 0, 0] }],
      0.004,
      0.004,
      m.chrome
    );
    assert.equal(bolts.count, 2);
    assert.equal(bolts.userData.isNonSolidHelper, true);

    // 8. createTrussPlateWithCutouts
    const truss = createTrussPlateWithCutouts(
      [[0, 0], [0.2, 0], [0.2, 0.1], [0, 0.1]],
      [[[0.05, 0.025], [0.15, 0.025], [0.15, 0.075], [0.05, 0.075]]],
      0.01,
      m.silverAluminum
    );
    assert.ok(truss.geometry.getAttribute('position')!.count > 0);
  } finally {
    disposeStudioMaterials(m);
  }
});

test('structural battery hub wheel preserves exact outerR, counter-rotates stator, and explodes axially', () => {
  const g = globalThis as unknown as { document?: unknown };
  if (typeof g.document === 'undefined') {
    const noopCtx = new Proxy(
      {
        fillStyle: '#000',
        strokeStyle: '#000',
        lineWidth: 1,
        font: '12px sans-serif',
        textAlign: 'left',
        textBaseline: 'alphabetic',
        createLinearGradient: () => ({ addColorStop: () => undefined }),
        createRadialGradient: () => ({ addColorStop: () => undefined }),
      },
      { get: (t, p) => (p in t ? (t as Record<string | symbol, unknown>)[p] : () => undefined) }
    );
    g.document = {
      createElement: () => ({ width: 256, height: 256, getContext: () => noopCtx }),
    };
  }

  const m = createStudioMaterials(1);
  try {
    const animCbs: Array<(dt: number, elapsedSec: number, speedMph: number, maxSpeed: number) => void> = [];
    const explodeCbs: Array<(ratio: number) => void> = [];
    const wheel = createFatWheel(
      {
        outerR: 0.32,
        tubeR: 0.065,
        rimColorMat: m.rimBlack,
        treadStyle: 'street',
        hasMotor: true,
        structuralBatteryHub: true,
        ctx: {
          mat: m,
          lightsOn: true,
          twoSeaterMode: false,
          structuralHubMode: true,
          registerPart: () => undefined,
          setFrontWheelSpin: () => undefined,
          setRearWheelSpin: () => undefined,
          setCrankSpin: () => undefined,
          addPedalCounter: () => undefined,
          addHeadlightLens: () => undefined,
          addTaillightLens: () => undefined,
          setHeadlightBeam: () => undefined,
          getLightsOn: () => true,
          addAnimatedCallback: (fn) => {
            animCbs.push(fn);
          },
          addExplodeCallback: (fn) => {
            explodeCbs.push(fn);
          },
        },
      },
      m
    );

    const box = new THREE.Box3().setFromObject(wheel);
    assert.ok(Math.abs(box.min.y + 0.32) < 0.015, `Expected minY ~ -0.32, got ${box.min.y}`);
    assert.ok(animCbs.length >= 1, 'Expected animated callback for stator counter-rotation and energy orbs');
    assert.ok(explodeCbs.length >= 1, 'Expected axial explode callback for structural battery layers');

    // Step animation and axial explode without throwing or producing NaN
    wheel.rotation.z = 0.75;
    animCbs[0](0.016, 1.2, 20, 28);
    explodeCbs[0](1.0);
    wheel.updateMatrixWorld(true);
    let maxZ = -Infinity;
    let minZ = Infinity;
    wheel.traverse((o) => {
      if ((o as THREE.Group).isGroup) {
        maxZ = Math.max(maxZ, o.position.z);
        minZ = Math.min(minZ, o.position.z);
      }
    });
    assert.ok(maxZ > 0.1 && minZ < -0.1, `Expected axial Z layer separation, got [${minZ}, ${maxZ}]`);
  } finally {
    disposeStudioMaterials(m);
  }
});
