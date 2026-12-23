import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSeparationMTV,
  computeUnionBox,
  evaluateMechanicalFit,
  mergeClosestColliderBoxes,
  resolvePartMovement,
  type PhysicsPartSnapshot,
} from './partPhysics';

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
