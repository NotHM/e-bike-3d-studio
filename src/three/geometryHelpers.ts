import * as THREE from 'three';
import type { BikeSubcomponentMeta, MechanicalFitRule, PartCategory } from '../types/studio';
import type { StudioMaterialLibrary } from './materials';

export type Vec3Tuple = [number, number, number];

export interface PartCostAndSubcomponents {
  priceUsd: number;
  subcomponents: BikeSubcomponentMeta[];
}

export interface SteeringTargetSpec {
  group: THREE.Group;
  /** Pivot point in `group.parent` local coordinates (usually pivotWorld - parentGroupBasePos). */
  pivotLocal: Vec3Tuple;
  /** Normalized axis around which `group` steers (right-hand rule: +angle turns left). */
  axisLocal: Vec3Tuple;
  /** Optional steering ratio multiplier (e.g. kingpin wheel sweep on trikes). */
  gain?: number;
}

export interface BuildContext {
  mat: StudioMaterialLibrary;
  registerPart: (
    id: string,
    name: string,
    category: PartCategory,
    desc: string,
    group: THREE.Group,
    explodeVec: Vec3Tuple,
    mechanicalFits?: Record<string, MechanicalFitRule>,
    details?: PartCostAndSubcomponents
  ) => void;
  setFrontWheelSpin: (g: THREE.Group) => void;
  setRearWheelSpin: (g: THREE.Group) => void;
  addFrontWheelSpin?: (g: THREE.Group, speedScale?: number) => void;
  addRearWheelSpin?: (g: THREE.Group, speedScale?: number) => void;
  addAnimatedCallback?: (
    fn: (dt: number, elapsedSec: number, speedMph: number, maxSpeed: number) => void
  ) => void;
  addSteeringTarget?: (spec: SteeringTargetSpec) => void;
  setCrankSpin: (g: THREE.Group) => void;
  addPedalCounter: (g: THREE.Group) => void;
  addHeadlightLens: (m: THREE.Mesh) => void;
  addTaillightLens: (m: THREE.Mesh) => void;
  setHeadlightBeam: (beam: THREE.Mesh, light: THREE.PointLight) => void;
  lightsOn: boolean;
  twoSeaterMode: boolean;
}

/**
 * Registers a child Group for mechanical steering around a local pivot & axis
 * without perturbing rest-pose geometry or explode/drag positions on its parent part.
 */
export function registerSteerableSubgroup(
  ctx: BuildContext,
  group: THREE.Group,
  pivotLocal: Vec3Tuple,
  axisLocal: Vec3Tuple,
  gain = 1
): void {
  const len = Math.hypot(axisLocal[0], axisLocal[1], axisLocal[2]) || 1;
  ctx.addSteeringTarget?.({
    group,
    pivotLocal,
    axisLocal: [axisLocal[0] / len, axisLocal[1] / len, axisLocal[2] / len],
    gain,
  });
}

/**
 * Moves all current children of `partGroup` into an inner steering carrier Group
 * pivoted cleanly around `pivotWorld - partBasePos` along `axisWorld`.
 */
export function wrapPartSteerPivot(
  ctx: BuildContext,
  partGroup: THREE.Group,
  partBasePos: Vec3Tuple,
  pivotWorld: Vec3Tuple,
  axisWorld: Vec3Tuple,
  gain = 1
): THREE.Group {
  const carrier = new THREE.Group();
  const children = [...partGroup.children];
  for (const child of children) {
    carrier.add(child);
  }
  partGroup.add(carrier);
  registerSteerableSubgroup(
    ctx,
    carrier,
    [
      pivotWorld[0] - partBasePos[0],
      pivotWorld[1] - partBasePos[1],
      pivotWorld[2] - partBasePos[2],
    ],
    axisWorld,
    gain
  );
  return carrier;
}

/**
 * Watertight structural tube with optional spherical weld joints at both endpoints
 * so mitered frame joints have zero hollow cylinder gaps.
 */
export function createTubeBetween(
  p1: Vec3Tuple,
  p2: Vec3Tuple,
  radius: number,
  mat: THREE.Material,
  radialSegs = 12,
  capJoints = true
): THREE.Object3D {
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();
  if (len < 0.0001) return new THREE.Group();

  const geo = new THREE.CylinderGeometry(radius, radius, len, radialSegs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  if (!capJoints) return mesh;

  const group = new THREE.Group();
  group.add(mesh);
  const jointGeo = new THREE.SphereGeometry(radius * 1.01, Math.max(8, radialSegs), 8);
  const j1 = new THREE.Mesh(jointGeo, mat);
  j1.position.copy(v1);
  j1.castShadow = true;
  const j2 = new THREE.Mesh(jointGeo, mat);
  j2.position.copy(v2);
  j2.castShadow = true;
  group.add(j1, j2);
  return group;
}

/**
 * Watertight curved tube with rounded hemispherical end-caps (unless closed loop).
 */
export function createCurvedTube(
  points: Vec3Tuple[],
  radius: number,
  mat: THREE.Material,
  tubularSegs = 28,
  radialSegs = 10,
  closed = false
): THREE.Group {
  const group = new THREE.Group();
  const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vecs, closed);
  const geo = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, closed);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  if (!closed && vecs.length >= 2) {
    const capGeo = new THREE.SphereGeometry(radius, Math.max(8, radialSegs), 8);
    const c1 = new THREE.Mesh(capGeo, mat);
    c1.position.copy(vecs[0]);
    const c2 = new THREE.Mesh(capGeo, mat);
    c2.position.copy(vecs[vecs.length - 1]);
    group.add(c1, c2);
  }
  return group;
}

/**
 * Watertight continuous extruded mudguard arc with beveled solid rim edges (zero disjoint slabs).
 */
export function createFenderArc(
  cx: number,
  cy: number,
  radius: number,
  width: number,
  startAngle: number,
  endAngle: number,
  mat: THREE.Material,
  thickness = 0.011
): THREE.Group {
  const group = new THREE.Group();
  const rIn = radius - thickness * 0.5;
  const rOut = radius + thickness * 0.5;
  const segs = 28;

  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const a = startAngle + (endAngle - startAngle) * (i / segs);
    const x = cx + Math.cos(a) * rOut;
    const y = cy + Math.sin(a) * rOut;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = segs; i >= 0; i--) {
    const a = startAngle + (endAngle - startAngle) * (i / segs);
    shape.lineTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
  }
  shape.closePath();

  const innerDepth = Math.max(0.02, width - 0.008);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 24,
  });
  geo.translate(0, 0, -innerDepth * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  return group;
}

/**
 * Watertight solid 3D ventilated brake rotor with drilled cooling holes, 6 mounting bolts, and inner carrier spider.
 */
export function createDiscBrake(
  radius: number,
  mat: THREE.Material,
  hubMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  const rotorShape = new THREE.Shape();
  rotorShape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const holePath = new THREE.Path();
  holePath.absarc(0, 0, radius * 0.64, 0, Math.PI * 2, true);
  rotorShape.holes.push(holePath);

  // Staggered cross-drilled cooling & mud-clearing perforations on braking track
  const ventCount = 18;
  for (let i = 0; i < ventCount; i++) {
    const a = (i / ventCount) * Math.PI * 2;
    const rRing = i % 2 === 0 ? radius * 0.88 : radius * 0.76;
    const vent = new THREE.Path();
    vent.absarc(Math.cos(a) * rRing, Math.sin(a) * rRing, radius * 0.042, 0, Math.PI * 2, true);
    rotorShape.holes.push(vent);
  }

  const rotorGeo = new THREE.ExtrudeGeometry(rotorShape, {
    depth: 0.004,
    bevelEnabled: true,
    bevelThickness: 0.0005,
    bevelSize: 0.0005,
    bevelSegments: 1,
    curveSegments: 24,
  });
  rotorGeo.translate(0, 0, -0.002);
  const outer = new THREE.Mesh(rotorGeo, mat);
  outer.castShadow = true;
  g.add(outer);

  // Inner 6 swept carrier spider arms + mounting flange + hex bolts
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(radius * 0.64, 0.011, 0.0045), mat);
    spoke.position.set(Math.cos(a) * radius * 0.36, Math.sin(a) * radius * 0.36, 0);
    spoke.rotation.z = a + 0.16;
    g.add(spoke);

    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.007, 6), hubMat);
    bolt.rotation.x = Math.PI / 2;
    bolt.position.set(Math.cos(a) * radius * 0.24, Math.sin(a) * radius * 0.24, 0);
    g.add(bolt);
  }

  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.29, radius * 0.29, 0.006, 18),
    hubMat
  );
  hub.rotation.x = Math.PI / 2;
  g.add(hub);
  return g;
}

/**
 * Watertight hydraulic disc brake caliper body with twin pistons and banjo bolt.
 */
export function createHydraulicCaliper(
  mat: THREE.Material,
  boltMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.044, 0.036), mat);
  body.castShadow = true;
  g.add(body);

  const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.042, 14), boltMat);
  piston.rotation.x = Math.PI / 2;
  g.add(piston);

  const banjo = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.016, 8), boltMat);
  banjo.position.set(0.02, 0.026, 0);
  g.add(banjo);
  return g;
}

export interface FatWheelOptions {
  outerR?: number;
  tubeR?: number;
  rimColorMat: THREE.Material;
  spokeStyle?: 'split5' | 'wire' | 'split5_silver' | 'aero_disc';
  treadStyle?: 'knobby' | 'mx_knobby' | 'street';
  hasMotor?: boolean;
  discSide?: number;
  discR?: number;
  showReflector?: boolean;
  showSidewallStripe?: boolean;
  showCassette?: boolean;
}

export function createFatWheel(opts: FatWheelOptions, m: StudioMaterialLibrary): THREE.Group {
  const {
    outerR = 0.33,
    tubeR = 0.068,
    rimColorMat,
    spokeStyle = 'split5',
    treadStyle = 'knobby',
    hasMotor = false,
    discSide = -1,
    discR = 0.11,
    showReflector = true,
    showSidewallStripe = false,
    showCassette = true,
  } = opts;

  const spinG = new THREE.Group();
  const majorR = outerR - tubeR;

  // Main tire carcass
  const tire = new THREE.Mesh(new THREE.TorusGeometry(majorR, tubeR, 18, 44), m.tireRubber);
  tire.castShadow = true;
  tire.receiveShadow = true;
  spinG.add(tire);

  // Tread blocks seated solidly into tire crown (zero floating gaps)
  if (treadStyle === 'knobby' || treadStyle === 'mx_knobby') {
    const knobCount = treadStyle === 'mx_knobby' ? 38 : 34;
    const lugW = treadStyle === 'mx_knobby' ? 0.014 : 0.012;
    const lugH = treadStyle === 'mx_knobby' ? 0.024 : 0.022;
    const lugD = treadStyle === 'mx_knobby' ? tubeR * 1.28 : tubeR * 1.32;
    for (let i = 0; i < knobCount; i++) {
      const a = (i / knobCount) * Math.PI * 2;
      const rx = Math.cos(a) * (outerR - 0.011);
      const ry = Math.sin(a) * (outerR - 0.011);
      const k = new THREE.Mesh(new THREE.BoxGeometry(lugH, lugW, lugD), m.tireRubber);
      k.position.set(rx, ry, 0);
      k.rotation.z = a;
      spinG.add(k);
    }
  } else {
    // Street tire center rib + angled grooves
    const centerRib = new THREE.Mesh(
      new THREE.TorusGeometry(outerR - 0.004, 0.006, 8, 44),
      m.tireRubber
    );
    spinG.add(centerRib);
  }

  // Watertight LatheGeometry double-wall rim profile (replaces open cylinder)
  const rimOuterR = majorR - tubeR * 0.56;
  const rimInnerR = rimOuterR - 0.022;
  const hw = tubeR * 0.72;
  const rimProfile = [
    new THREE.Vector2(rimOuterR + 0.004, -hw),
    new THREE.Vector2(rimInnerR, -hw * 0.78),
    new THREE.Vector2(rimInnerR, hw * 0.78),
    new THREE.Vector2(rimOuterR + 0.004, hw),
    new THREE.Vector2(rimOuterR + 0.008, hw * 0.92),
    new THREE.Vector2(rimOuterR - 0.003, hw * 0.65),
    new THREE.Vector2(rimOuterR - 0.003, -hw * 0.65),
    new THREE.Vector2(rimOuterR + 0.008, -hw * 0.92),
    new THREE.Vector2(rimOuterR + 0.004, -hw),
  ];
  const rimGeo = new THREE.LatheGeometry(rimProfile, 36);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, rimColorMat);
  rim.castShadow = true;
  rim.receiveShadow = true;
  spinG.add(rim);

  // Brass tire valve stem seated cleanly into rim inner bed
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0036, 0.018, 8), m.steel);
  valve.position.set(0, -(rimInnerR - 0.007), 0);
  spinG.add(valve);

  if (spokeStyle === 'split5_silver' || showSidewallStripe) {
    const stripeR = showSidewallStripe ? majorR + tubeR * 0.28 : rimOuterR + 0.004;
    const stripeZ = showSidewallStripe ? tubeR * 0.88 : hw;
    [-stripeZ, stripeZ].forEach((z) => {
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(stripeR, 0.0035, 8, 40),
        m.silverAluminum
      );
      stripe.position.z = z;
      spinG.add(stripe);
    });
  }

  if (spokeStyle === 'aero_disc') {
    // Sculpted watertight aero disc wheel cover (matching AWW urban scooter)
    const coverGeo = new THREE.CylinderGeometry(rimInnerR + 0.006, rimInnerR + 0.006, 0.068, 36);
    coverGeo.rotateX(Math.PI / 2);
    const cover = new THREE.Mesh(coverGeo, m.matteBlack);
    cover.castShadow = true;
    spinG.add(cover);

    // Machined center hub ring + 5 lug bolts
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.006, 8, 24), m.silverAluminum);
    capRing.position.z = 0.036;
    spinG.add(capRing);
    const capRingB = capRing.clone();
    capRingB.position.z = -0.036;
    spinG.add(capRingB);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.082, 8), m.chrome);
      lug.rotation.x = Math.PI / 2;
      lug.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0);
      spinG.add(lug);
    }
  } else if (spokeStyle === 'wire') {
    const wireCount = 24;
    const hubFlangeR = hasMotor ? 0.095 : 0.034;
    for (let i = 0; i < wireCount; i++) {
      const a = (i / wireCount) * Math.PI * 2;
      const side = i % 2 === 0 ? 1 : -1;
      const aRim = a + side * 0.14;
      spinG.add(
        createTubeBetween(
          [Math.cos(a) * hubFlangeR, Math.sin(a) * hubFlangeR, side * 0.038],
          [Math.cos(aRim) * rimInnerR, Math.sin(aRim) * rimInnerR, 0],
          0.0022,
          m.chrome,
          6,
          false
        )
      );
    }
  } else {
    for (let i = 0; i < 5; i++) {
      const baseA = (i / 5) * Math.PI * 2;
      [-0.09, 0.09].forEach((off) => {
        const a = baseA + off;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(rimInnerR * 0.96, 0.016, 0.024), m.rimBlack);
        sp.position.set(Math.cos(a) * rimInnerR * 0.5, Math.sin(a) * rimInnerR * 0.5, 0);
        sp.rotation.z = a;
        sp.castShadow = true;
        spinG.add(sp);
      });
    }
  }

  if (hasMotor) {
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.118, 28), m.matteBlack);
    motor.rotation.x = Math.PI / 2;
    motor.castShadow = true;
    spinG.add(motor);

    // Side stator flange rings
    [-0.058, 0.058].forEach((z) => {
      const flange = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.006, 8, 28), m.silverAluminum);
      flange.position.z = z;
      spinG.add(flange);
    });

    // Cassette cogs tucked inside z = 0.064..0.092 (clears swingarm at z = ±0.108)
    if (showCassette) {
      for (let i = 0; i < 6; i++) {
        const r = 0.058 - i * 0.006;
        const cog = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.004, 20), m.steel);
        cog.rotation.x = Math.PI / 2;
        cog.position.z = 0.066 + i * 0.005;
        spinG.add(cog);
      }
    }
  } else {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 18), m.matteBlack);
    hub.rotation.x = Math.PI / 2;
    spinG.add(hub);
  }

  // Axle shaft + outer locknuts seated flush against dropout faces
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.195, 12), m.steel);
  axle.rotation.x = Math.PI / 2;
  spinG.add(axle);

  [-0.096, 0.096].forEach((z) => {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 6), m.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.z = z;
    spinG.add(nut);
  });

  const rotor = createDiscBrake(discR, m.steel, m.matteBlack);
  rotor.position.z = discSide * 0.068;
  spinG.add(rotor);

  if (showReflector && spokeStyle !== 'aero_disc') {
    const reflAngle = spokeStyle === 'wire' ? Math.PI * 0.5 : 0.09;
    const reflR = spokeStyle === 'wire' ? rimInnerR - 0.014 : rimInnerR * 0.68;
    const reflGroup = new THREE.Group();
    reflGroup.rotation.z = reflAngle;

    const reflClip = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.032), m.matteBlack);
    reflClip.position.set(reflR, 0, 0);
    reflGroup.add(reflClip);

    const refl = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.048, 0.01), m.amberReflector);
    refl.position.set(reflR, 0, 0.014);
    reflGroup.add(refl);

    if (spokeStyle === 'wire') {
      const reflBracket = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.012), m.matteBlack);
      reflBracket.position.set(reflR + 0.012, 0, 0);
      reflGroup.add(reflBracket);
    }

    spinG.add(reflGroup);
  }

  return spinG;
}

export function createCoilShock(
  pTop: Vec3Tuple,
  pBot: Vec3Tuple,
  collarMat: THREE.Material,
  m: StudioMaterialLibrary,
  piggyback = false
): THREE.Group {
  const g = new THREE.Group();
  const v1 = new THREE.Vector3(pTop[0], pTop[1], pTop[2]);
  const v2 = new THREE.Vector3(pBot[0], pBot[1], pBot[2]);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();

  const innerG = new THREE.Group();
  const damperBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, len * 0.56, 14),
    m.matteBlack
  );
  damperBody.position.y = len * 0.18;
  innerG.add(damperBody);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, len * 0.96, 10), m.chrome);
  innerG.add(shaft);

  const topCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.023, 0.023, 0.032, 16),
    collarMat
  );
  topCollar.position.y = len * 0.38;
  innerG.add(topCollar);

  const botCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.028, 16),
    collarMat
  );
  botCollar.position.y = -len * 0.36;
  innerG.add(botCollar);

  const coils = 8;
  for (let i = 0; i < coils; i++) {
    const t = -0.3 + (i / (coils - 1)) * 0.62;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.022, 0.0055, 8, 16),
      m.frameBlack
    );
    ring.rotation.x = Math.PI / 2 + 0.12;
    ring.position.y = t * len;
    innerG.add(ring);
  }

  if (piggyback) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.024, 0.026), collarMat);
    bridge.position.set(0.016, len * 0.36, 0);
    innerG.add(bridge);

    const res = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.095, 14),
      collarMat
    );
    res.position.set(0.032, len * 0.25, 0);
    innerG.add(res);
  }

  [len * 0.48, -len * 0.48].forEach((y) => {
    const eye = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.024, 12),
      m.matteBlack
    );
    eye.rotation.x = Math.PI / 2;
    eye.position.y = y;
    innerG.add(eye);
  });

  innerG.position.copy(v1).add(v2).multiplyScalar(0.5);
  innerG.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir.normalize());
  g.add(innerG);
  return g;
}

export function createLeatherToolRoll(
  m: StudioMaterialLibrary,
  radius = 0.068,
  length = 0.26
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, length, 22),
    m.stitchLeather
  );
  body.rotation.x = Math.PI / 2;
  body.castShadow = true;
  g.add(body);

  [-length / 2, length / 2].forEach((z) => {
    const cap = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.96, 0.004, 8, 22),
      m.silverAluminum
    );
    cap.position.z = z;
    g.add(cap);
  });

  [-length * 0.28, length * 0.28].forEach((z) => {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(radius + 0.003, 0.006, 8, 22),
      m.matteBlack
    );
    strap.position.z = z;
    g.add(strap);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.026, 0.022), m.chrome);
    buckle.position.set(radius + 0.004, 0.01, z);
    g.add(buckle);
  });

  return g;
}

/**
 * Watertight drivetrain assembly with full bottom-bracket spindle, crank spider,
 * pedal axles connecting arms to pedal bodies, and continuous closed roller chain loop.
 */
export function buildDrivetrainAssembly(
  ctx: BuildContext,
  bbPos: Vec3Tuple,
  rearAxlePos: Vec3Tuple,
  ringR: number
): THREE.Group {
  const { mat: m } = ctx;
  const dtG = new THREE.Group();
  const [bx, by] = bbPos;
  const [rx, ry] = rearAxlePos;

  const chainZ = 0.08;
  const armZ = 0.118;
  const pedalZ = 0.168;

  const crankSpinGroup = new THREE.Group();
  crankSpinGroup.position.set(bx, by, 0);
  dtG.add(crankSpinGroup);
  ctx.setCrankSpin(crankSpinGroup);

  // Solid steel bottom-bracket spindle passing cleanly through BB shell
  const bbSpindle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.012, 0.012, armZ * 2 + 0.012, 12),
    m.steel
  );
  bbSpindle.rotation.x = Math.PI / 2;
  crankSpinGroup.add(bbSpindle);

  // Chainring & 5-bolt spider
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(ringR, ringR, 0.006, 28), m.matteBlack);
  ring.rotation.x = Math.PI / 2;
  ring.position.z = chainZ;
  crankSpinGroup.add(ring);

  const guard = new THREE.Mesh(
    new THREE.TorusGeometry(ringR + 0.005, 0.006, 8, 28),
    m.frameBlack
  );
  guard.position.z = chainZ + 0.007;
  crankSpinGroup.add(guard);

  const armLen = 0.145;
  [1, -1].forEach((side) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.026, armLen, 0.014), m.frameBlack);
    arm.position.set(0, side * (armLen * 0.45), side * armZ);
    arm.castShadow = true;
    crankSpinGroup.add(arm);

    const boltCap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.018, 10), m.chrome);
    boltCap.rotation.x = Math.PI / 2;
    boltCap.position.set(0, 0, side * armZ);
    crankSpinGroup.add(boltCap);

    // Pedal spindle bridging crank arm tip to pedal center
    const pedalSpindle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.006, 0.006, Math.abs(pedalZ - armZ) + 0.02, 10),
      m.steel
    );
    pedalSpindle.rotation.x = Math.PI / 2;
    pedalSpindle.position.set(0, side * (armLen * 0.9), side * ((armZ + pedalZ) * 0.5));
    crankSpinGroup.add(pedalSpindle);

    const pedalPivot = new THREE.Group();
    pedalPivot.position.set(0, side * (armLen * 0.9), side * pedalZ);
    const pedalBody = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.018, 0.082), m.matteBlack);
    pedalBody.castShadow = true;
    pedalPivot.add(pedalBody);

    [-0.048, 0.048].forEach((px) => {
      const pRef = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.012, 0.055), m.amberReflector);
      pRef.position.set(px, 0, 0);
      pedalPivot.add(pRef);
    });

    crankSpinGroup.add(pedalPivot);
    ctx.addPedalCounter(pedalPivot);
  });

  // Closed continuous roller chain loop wrapping chainring -> rear cassette -> derailleur cage
  const cogR = 0.045;
  const chainLoopPts: Vec3Tuple[] = [
    [bx, by + ringR * 0.92, chainZ],
    [rx, ry + cogR, chainZ],
    [rx - cogR, ry, chainZ],
    [rx + 0.01, ry - 0.068, chainZ],
    [bx, by - ringR * 0.92, chainZ],
    [bx + ringR * 0.92, by, chainZ],
  ];
  dtG.add(createCurvedTube(chainLoopPts, 0.0038, m.matteBlack, 44, 6, true));

  const der = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.022), m.matteBlack);
  der.position.set(rx + 0.015, ry - 0.06, chainZ + 0.006);
  der.rotation.z = 0.22;
  dtG.add(der);

  return dtG;
}

export function attachHeadlightBeam(
  ctx: BuildContext,
  parentGroup: THREE.Group,
  x: number,
  y: number,
  z: number
): void {
  const beamGeo = new THREE.ConeGeometry(0.45, 1.85, 24, 1, true);
  beamGeo.translate(0, -0.925, 0);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.userData.isNonSolidHelper = true;
  beam.position.set(x, y, z);
  beam.rotation.z = Math.PI / 2 - 0.18;
  beam.visible = ctx.lightsOn;
  parentGroup.add(beam);

  const ptLight = new THREE.PointLight(0xfffbeb, ctx.lightsOn ? 2.4 : 0, 4.5);
  ptLight.position.set(x + 0.15, y, z);
  parentGroup.add(ptLight);

  ctx.setHeadlightBeam(beam, ptLight);
}

export interface TwoSeaterConfig {
  id: string;
  ox: number;
  oy: number;
  riderLen: number;
  passLen: number;
  stepY: number;
  backHeight: number;
  backLean: number;
  frontLift?: number;
  pipingMat: THREE.Material;
  cowlMat: THREE.Material;
  supportMounts?: [Vec3Tuple, Vec3Tuple][];
  pegPos?: Vec3Tuple;
  mechanicalFits?: Record<string, MechanicalFitRule>;
}

export function buildBosozokuTwoSeater(ctx: BuildContext, cfg: TwoSeaterConfig): void {
  const { mat: m } = ctx;
  const g = new THREE.Group();
  const sub = new THREE.Group();
  sub.position.set(cfg.ox, cfg.oy, 0);
  g.add(sub);

  const rLen = cfg.riderLen;
  // Ensure the 2-person seat extends cleanly back over the rear wheel zone
  const pLen = Math.max(cfg.passLen, 0.36);
  const stepY = cfg.stepY;
  // Balanced contoured 2P passenger lumbar backrest (proportional over rear wheel)
  const bH = Math.min(cfg.backHeight, 0.28);
  const bLean = cfg.backLean * 0.48;
  const frontLift = cfg.frontLift ?? 0;
  const seatW = 0.21;
  const halfW = seatW / 2;

  const shape = new THREE.Shape();
  shape.moveTo(rLen, frontLift);
  shape.lineTo(0.02, 0.0);
  shape.lineTo(-pLen - 0.03, stepY - 0.01);
  shape.lineTo(-pLen - 0.04 + bLean, stepY + bH);
  shape.quadraticCurveTo(
    -pLen - 0.01 + bLean,
    stepY + bH + 0.04,
    -pLen + 0.03 + bLean,
    stepY + bH + 0.01
  );
  shape.lineTo(-pLen + 0.065, stepY + 0.105);
  shape.quadraticCurveTo(-pLen + 0.04, stepY + 0.075, -0.02, stepY + 0.075);
  shape.quadraticCurveTo(0.03, stepY + 0.075, 0.05, 0.082);
  shape.lineTo(rLen - 0.02, frontLift + 0.078);
  shape.quadraticCurveTo(rLen + 0.02, frontLift + 0.04, rLen, frontLift);
  shape.closePath();

  const coreGeo = new THREE.ExtrudeGeometry(shape, {
    depth: seatW,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  coreGeo.translate(0, 0, -halfW);
  const coreMesh = new THREE.Mesh(coreGeo, m.sandanWhite);
  coreMesh.castShadow = true;
  coreMesh.receiveShadow = true;
  sub.add(coreMesh);

  const addPleat = (x: number, y: number, width: number, radius: number) => {
    const pleat = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 12),
      m.sandanWhite
    );
    pleat.rotation.x = Math.PI / 2;
    pleat.position.set(x, y, 0);
    pleat.castShadow = true;
    sub.add(pleat);
  };

  for (let i = 0; i < 5; i++) {
    const t = (i + 0.5) / 5;
    addPleat(0.05 + t * (rLen - 0.08), 0.082 + t * frontLift, seatW * 0.94, 0.014);
  }
  const passPleats = Math.max(5, Math.round(pLen / 0.055));
  for (let i = 0; i < passPleats; i++) {
    const t = (i + 0.5) / passPleats;
    addPleat(-0.02 - t * (pLen - 0.08), stepY + 0.078, seatW * 0.95, 0.0145);
  }

  const backPleats = 6;
  const bx0 = -pLen + 0.065;
  const by0 = stepY + 0.12;
  const bx1 = -pLen + 0.028 + bLean;
  const by1 = stepY + bH - 0.01;
  for (let i = 0; i < backPleats; i++) {
    const t = i / (backPleats - 1);
    addPleat(bx0 + (bx1 - bx0) * t, by0 + (by1 - by0) * t, seatW * (0.94 - t * 0.14), 0.015);
  }

  [-halfW - 0.012, halfW + 0.012].forEach((z) => {
    sub.add(
      createCurvedTube(
        [
          [rLen - 0.01, frontLift + 0.075, z],
          [0.05, 0.082, z],
          [-0.01, stepY + 0.078, z],
          [-pLen + 0.065, stepY + 0.11, z],
          [-pLen + 0.045 + bLean * 0.5, stepY + bH * 0.55, z * 0.96],
          [-pLen + 0.025 + bLean, stepY + bH + 0.012, z * 0.88],
        ],
        0.006,
        cfg.pipingMat,
        36,
        8
      )
    );
    sub.add(
      createCurvedTube(
        [
          [rLen, frontLift + 0.01, z],
          [0.02, 0.008, z],
          [-pLen - 0.02, stepY, z],
          [-pLen - 0.035 + bLean * 0.5, stepY + bH * 0.52, z * 0.96],
          [-pLen - 0.03 + bLean, stepY + bH + 0.008, z * 0.88],
        ],
        0.006,
        cfg.pipingMat,
        36,
        8
      )
    );
  });

  sub.add(
    createCurvedTube(
      [
        [-pLen + 0.025 + bLean, stepY + bH + 0.012, -halfW * 0.92],
        [-pLen - 0.005 + bLean, stepY + bH + 0.028, 0],
        [-pLen + 0.025 + bLean, stepY + bH + 0.012, halfW * 0.92],
      ],
      0.006,
      cfg.pipingMat,
      14,
      8
    )
  );

  // Welded under-seat structural carrier subframe + chrome passenger grab loop
  const railZ = halfW * 0.86;
  [-railZ, railZ].forEach((z) => {
    sub.add(
      createTubeBetween(
        [rLen * 0.55, frontLift - 0.014, z],
        [-pLen - 0.04, stepY - 0.014, z],
        0.011,
        m.frameBlack,
        10
      )
    );
  });
  [-0.02, -pLen * 0.5, -pLen - 0.02].forEach((cx, idx) => {
    const cy = idx === 0 ? -0.012 : stepY - 0.014;
    sub.add(createTubeBetween([cx, cy, -railZ], [cx, cy, railZ], 0.01, m.frameBlack, 8));
  });
  sub.add(
    createCurvedTube(
      [
        [-pLen - 0.02, stepY + 0.02, -railZ],
        [-pLen - 0.14, stepY + 0.045, -railZ * 0.85],
        [-pLen - 0.17, stepY + 0.055, 0],
        [-pLen - 0.14, stepY + 0.045, railZ * 0.85],
        [-pLen - 0.02, stepY + 0.02, railZ],
      ],
      0.01,
      m.chrome,
      20,
      8
    )
  );

  const cowlShape = new THREE.Shape();
  cowlShape.moveTo(-pLen + 0.02, stepY - 0.015);
  cowlShape.lineTo(-pLen - 0.15, stepY + 0.045);
  cowlShape.lineTo(-pLen - 0.17, stepY + 0.075);
  cowlShape.lineTo(-pLen - 0.04, stepY + 0.068);
  cowlShape.closePath();

  const cowlGeo = new THREE.ExtrudeGeometry(cowlShape, {
    depth: seatW + 0.01,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  cowlGeo.translate(0, 0, -(seatW + 0.01) / 2);
  const cowlMesh = new THREE.Mesh(cowlGeo, cfg.cowlMat);
  cowlMesh.castShadow = true;
  sub.add(cowlMesh);

  [-halfW - 0.014, halfW + 0.014].forEach((z) => {
    sub.add(
      createTubeBetween(
        [-pLen - 0.02, stepY + 0.04, z],
        [-pLen - 0.155, stepY + 0.068, z],
        0.005,
        cfg.pipingMat,
        8
      )
    );
  });

  cfg.supportMounts?.forEach(([p1, p2]) => {
    g.add(createTubeBetween(p1, p2, 0.011, m.frameBlack, 10));
  });

  if (cfg.pegPos) {
    const [px, py, pz] = cfg.pegPos;
    [-1, 1].forEach((side) => {
      const brk = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.034, 0.022), m.frameBlack);
      brk.position.set(px, py, side * pz);
      g.add(brk);

      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.095, 14), m.tireRubber);
      peg.rotation.x = Math.PI / 2;
      peg.position.set(px, py, side * (pz + 0.055));
      peg.castShadow = true;
      g.add(peg);

      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.012, 14), m.chrome);
      endCap.rotation.x = Math.PI / 2;
      endCap.position.set(px, py, side * (pz + 0.105));
      g.add(endCap);
    });
  }

  ctx.registerPart(
    cfg.id,
    '2-Person Extended Rear Saddle & Supports',
    'Custom 2-Seater',
    'Extended two-person stepped tandem saddle cantilevered cleanly over the rear wheel with welded tubular steel carrier rails, diagonal chassis support struts, chrome grab bar, and passenger pegs.',
    g,
    [-0.22, 0.42, 0],
    cfg.mechanicalFits,
    {
      priceUsd: 295,
      subcomponents: [
        {
          id: `${cfg.id}_foam_core`,
          name: 'Extended 2-Person Dual-Density Foam Deck',
          role: 'Extends cushioned seating rearward over the rear tire for comfortable two-rider tandem capacity.',
          priceUsd: 95,
        },
        {
          id: `${cfg.id}_vinyl_shell`,
          name: 'Tuck-and-Roll Pearl Vinyl & Piping',
          role: 'Weather-sealed pleated marine-grade upholstery with lumbar kick-up and contrast perimeter piping.',
          priceUsd: 85,
        },
        {
          id: `${cfg.id}_rear_supports`,
          name: 'Under-Seat Steel Subframe & Diagonal Support Struts',
          role: 'Cantilevered tubular steel carrier rails and triangulated chassis struts transferring passenger load above the rear wheel.',
          priceUsd: 85,
        },
        {
          id: `${cfg.id}_passenger_pegs`,
          name: 'Folding Passenger Footpegs & Chrome Grab Rail',
          role: 'Knurled rubberized rear passenger footrests and rear chrome grab loop for second-rider stability.',
          priceUsd: 30,
        },
      ],
    }
  );
}
