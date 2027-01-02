import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import type {
  AeroBodyStyle,
  BikeSubcomponentMeta,
  CruiserDrivetrainMode,
  CruiserTankMode,
  MechanicalFitRule,
  ModelTTrim,
  PartCategory,
} from '../types/studio';
import type { StudioMaterialLibrary } from './materials';
import { createStructuralBatteryHubWheel } from './structuralBatteryHub';
import { createVolumetricHeadlightCone } from './volumetricLighting';

export type Vec3Tuple = [number, number, number];

export interface PartCostAndSubcomponents {
  priceUsd: number;
  subcomponents: BikeSubcomponentMeta[];
}

export type SteeringRole = 'fork' | 'wheel' | 'bars' | 'bar_left' | 'bar_right';

export interface SteeringTargetSpec {
  group: THREE.Group;
  /** Pivot point in `group.parent` local coordinates (usually pivotWorld - parentGroupBasePos). */
  pivotLocal: Vec3Tuple;
  /** Normalized axis around which `group` steers (right-hand rule: +angle turns left). */
  axisLocal: Vec3Tuple;
  /** Optional steering ratio multiplier (e.g. kingpin wheel sweep on trikes). */
  gain?: number;
  /** Explicit semantic steering role so rider IK always tracks handlebars, never fork/wheel fallback. */
  role?: SteeringRole;
}

export interface CompartmentTargetSpec {
  id: string;
  partId: string;
  label: string;
  group: THREE.Group;
  /** Pivot point in `group.parent` local coordinates. */
  pivotLocal: Vec3Tuple;
  /** Normalized hinge rotation axis (or ignored for slide motion). */
  axisLocal: Vec3Tuple;
  /** Maximum open angle in radians (for hinge compartments). */
  maxAngleRad: number;
  /** Linear slide vector when openRatio = 1 (for slide-out battery trays / gates). */
  slideVec?: Vec3Tuple;
  motionType: 'hinge' | 'slide';
  /** Rest position recorded at registration time so open/close never drifts. */
  restPos: Vec3Tuple;
}

export interface LabelAnchorSpec {
  id: string;
  partId: string;
  tier: 'part' | 'subpart';
  label: string;
  detail?: string;
  category: PartCategory;
  /** Live Object3D whose world matrix tracks explode, steering, folding & dragging. */
  targetObject: THREE.Object3D;
  /** Local-space point inside targetObject pointing cleanly to the exact surface feature. */
  localOffset: Vec3Tuple;
  /** Optional world-space preferred outward leader bias vector. */
  leaderDir?: Vec3Tuple;
}

export interface SubgroupExplodeSpec {
  group: THREE.Object3D;
  offset: Vec3Tuple;
  stage: 'macro' | 'detail';
  restPos: Vec3Tuple;
}

export interface WheelViewState {
  cutawayOn: boolean;
  explodeRatio: number;
  compartmentOpen: number;
  lightsOn: boolean;
  selectedPartId: string | null;
}

export function smoothstep01(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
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
  addLinkageCallback?: (fn: (steerRad: number) => void) => void;
  addCompartmentTarget?: (spec: CompartmentTargetSpec) => void;
  addLabelAnchor?: (spec: LabelAnchorSpec) => void;
  addSubgroupExplode?: (spec: SubgroupExplodeSpec) => void;
  setCrankSpin: (g: THREE.Group) => void;
  addPedalCounter: (g: THREE.Group) => void;
  addHeadlightLens: (m: THREE.Mesh) => void;
  addTaillightLens: (m: THREE.Mesh) => void;
  setHeadlightBeam: (beam: THREE.Mesh, light: THREE.PointLight) => void;
  lightsOn: boolean;
  twoSeaterMode: boolean;
  structuralHubMode?: boolean;
  /** When true (Classics view), build pure non-electric human-powered pedal variant */
  classicNonElectric?: boolean;
  /** When true (Cruiser E-Bike direct-drive toggle), omit chain/gears and mount forward cruiser footpegs */
  chainlessDirectDrive?: boolean;
  /** Cruiser E-Bike drivetrain variant: rear hub + chain, off-the-shelf BB mid-drive, or chainless direct-drive */
  cruiserDrivetrainMode?: CruiserDrivetrainMode;
  /** Cruiser teardrop tank interior function: lockable storage glovebox or removable external battery pack */
  cruiserTankMode?: CruiserTankMode;
  /** Optional Model T (scrambler_01) build trim variant */
  modelTTrim?: ModelTTrim;
  /** Optional modular aero bodywork style for Model Y (model_y_14) & Hubless Velomobile (velomobile_10) */
  aeroBodyStyle?: AeroBodyStyle;
  cutawayPlane?: THREE.Plane;
  /** Two orthogonal planes for 90° upper-front quarter-section cutaway (use with clipIntersection: true). */
  cutawayPlanes?: THREE.Plane[];
  /** Stepped cutaway plane sets offset progressively inward for layered rim-battery cross-sections. */
  cutawaySteppedPlanes?: [THREE.Plane[], THREE.Plane[]];
  getLightsOn?: () => boolean;
  getCutawayOn?: () => boolean;
  addExplodeCallback?: (fn: (explodeRatio: number) => void) => void;
  addViewStateCallback?: (fn: (state: WheelViewState) => void) => void;
}

/**
 * Registers a live 3D technical callout label anchored directly to an Object3D so it
 * tracks exploded views, steering, compartment folding, and manual part dragging automatically.
 */
export function registerLabelAnchor(
  ctx: BuildContext | undefined,
  opts: {
    id: string;
    partId: string;
    tier?: 'part' | 'subpart';
    label: string;
    detail?: string;
    category?: PartCategory;
    targetObject: THREE.Object3D;
    localOffset?: Vec3Tuple;
    leaderDir?: Vec3Tuple;
  }
): void {
  ctx?.addLabelAnchor?.({
    id: opts.id,
    partId: opts.partId,
    tier: opts.tier ?? 'subpart',
    label: opts.label,
    detail: opts.detail,
    category: opts.category ?? 'Chassis',
    targetObject: opts.targetObject,
    localOffset: opts.localOffset ?? [0, 0, 0],
    leaderDir: opts.leaderDir,
  });
}

/**
 * Registers an internal subgroup to translate smoothly along `offset` during Stage 1 ('macro')
 * or Stage 2 ('detail') of the exploded view without changing rest-pose (0%) geometry.
 */
export function registerSubgroupExplode(
  ctx: BuildContext | undefined,
  group: THREE.Object3D,
  offset: Vec3Tuple,
  stage: 'macro' | 'detail' = 'macro'
): void {
  ctx?.addSubgroupExplode?.({
    group,
    offset,
    stage,
    restPos: [group.position.x, group.position.y, group.position.z],
  });
}

/**
 * Registers an articulated openable compartment (hinged lid/door or slide-out tray/battery).
 */
export function registerCompartmentSubgroup(
  ctx: BuildContext,
  opts: {
    id: string;
    partId: string;
    label: string;
    group: THREE.Group;
    pivotLocal: Vec3Tuple;
    axisLocal?: Vec3Tuple;
    maxAngleDeg?: number;
    slideVec?: Vec3Tuple;
    motionType?: 'hinge' | 'slide';
  }
): void {
  const rawAxis = opts.axisLocal ?? [0, 0, 1];
  const len = Math.hypot(rawAxis[0], rawAxis[1], rawAxis[2]) || 1;
  ctx.addCompartmentTarget?.({
    id: opts.id,
    partId: opts.partId,
    label: opts.label,
    group: opts.group,
    pivotLocal: opts.pivotLocal,
    axisLocal: [rawAxis[0] / len, rawAxis[1] / len, rawAxis[2] / len],
    maxAngleRad: ((opts.maxAngleDeg ?? 75) * Math.PI) / 180,
    slideVec: opts.slideVec,
    motionType: opts.motionType ?? (opts.slideVec ? 'slide' : 'hinge'),
    restPos: [opts.group.position.x, opts.group.position.y, opts.group.position.z],
  });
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
  gain = 1,
  role?: SteeringRole
): void {
  const len = Math.hypot(axisLocal[0], axisLocal[1], axisLocal[2]) || 1;
  ctx.addSteeringTarget?.({
    group,
    pivotLocal,
    axisLocal: [axisLocal[0] / len, axisLocal[1] / len, axisLocal[2] / len],
    gain,
    role,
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
  gain = 1,
  role?: SteeringRole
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
    gain,
    role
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
 * Watertight tapered structural tube (r1 at p1 -> r2 at p2) with optional hemispherical weld joints.
 */
export function createTaperedTubeBetween(
  p1: Vec3Tuple,
  p2: Vec3Tuple,
  r1: number,
  r2: number,
  mat: THREE.Material,
  radialSegs = 12,
  capJoints = true
): THREE.Object3D {
  const v1 = new THREE.Vector3(p1[0], p1[1], p1[2]);
  const v2 = new THREE.Vector3(p2[0], p2[1], p2[2]);
  const dir = new THREE.Vector3().subVectors(v2, v1);
  const len = dir.length();
  if (len < 0.0001) return new THREE.Group();

  const geo = new THREE.CylinderGeometry(r2, r1, len, radialSegs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  if (!capJoints) return mesh;

  const group = new THREE.Group();
  group.add(mesh);
  const j1 = new THREE.Mesh(new THREE.SphereGeometry(r1 * 1.005, Math.max(8, radialSegs), 6), mat);
  j1.position.copy(v1);
  j1.castShadow = true;
  const j2 = new THREE.Mesh(new THREE.SphereGeometry(r2 * 1.005, Math.max(8, radialSegs), 6), mat);
  j2.position.copy(v2);
  j2.castShadow = true;
  group.add(j1, j2);
  return group;
}

/**
 * Compact chamfered TIG weld bead / reinforcement collar ring oriented along `axisDir`.
 */
export function createWeldCollar(
  pos: Vec3Tuple,
  axisDir: Vec3Tuple,
  radius: number,
  mat: THREE.Material
): THREE.Mesh {
  const beadR = Math.max(0.0022, radius * 0.14);
  const geo = new THREE.TorusGeometry(radius + beadR * 0.35, beadR, 6, 14);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  const dir = new THREE.Vector3(axisDir[0], axisDir[1], axisDir[2]);
  if (dir.lengthSq() > 1e-6) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.normalize());
  }
  mesh.userData.isNonSolidHelper = true;
  return mesh;
}

/**
 * Crisp 2-piece floating ventilated brake rotor (triangle-lean for phone-edge budgets):
 * - Outer stainless braking track (0.65R..1.0R) with 12 angled radial heat-dissipation slots
 * - Dark anodized scalloped 6-arm inner carrier spider (0.25R..0.67R) + T25 Torx bolts
 * - 6 stainless floating bobbins at r = 0.655R linking carrier arms to braking track
 */
export function createDiscBrake(
  radius: number,
  mat: THREE.Material,
  hubMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Outer stainless braking track with 12 angled radial parallelogram cooling slots
  const trackShape = new THREE.Shape();
  trackShape.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const trackHole = new THREE.Path();
  trackHole.absarc(0, 0, radius * 0.65, 0, Math.PI * 2, true);
  trackShape.holes.push(trackHole);

  const slotCount = 12;
  const rIn = radius * 0.72;
  const rOut = radius * 0.93;
  const wHalf = radius * 0.024;
  const skew = 0.16;
  for (let i = 0; i < slotCount; i++) {
    const a0 = (i / slotCount) * Math.PI * 2;
    const a1 = a0 + skew;
    const cos0 = Math.cos(a0);
    const sin0 = Math.sin(a0);
    const cos1 = Math.cos(a1);
    const sin1 = Math.sin(a1);
    const slot = new THREE.Path();
    slot.moveTo(cos0 * rIn - sin0 * wHalf, sin0 * rIn + cos0 * wHalf);
    slot.lineTo(cos1 * rOut - sin1 * wHalf, sin1 * rOut + cos1 * wHalf);
    slot.lineTo(cos1 * rOut + sin1 * wHalf, sin1 * rOut - cos1 * wHalf);
    slot.lineTo(cos0 * rIn + sin0 * wHalf, sin0 * rIn - cos0 * wHalf);
    slot.closePath();
    trackShape.holes.push(slot);
  }

  const trackGeo = new THREE.ExtrudeGeometry(trackShape, {
    depth: 0.004,
    bevelEnabled: false,
    curveSegments: 16,
  });
  trackGeo.translate(0, 0, -0.002);
  const outer = new THREE.Mesh(trackGeo, mat);
  outer.castShadow = true;
  g.add(outer);

  // Scalloped 6-arm dark anodized inner carrier spider (r = 0.25R..0.67R)
  const carrierShape = new THREE.Shape();
  const cSteps = 24;
  for (let i = 0; i <= cSteps; i++) {
    const a = (i / cSteps) * Math.PI * 2;
    const lobe = 0.5 + 0.5 * Math.cos(a * 6);
    const rc = radius * (0.43 + Math.pow(lobe, 1.35) * 0.245);
    const x = Math.cos(a) * rc;
    const y = Math.sin(a) * rc;
    if (i === 0) carrierShape.moveTo(x, y);
    else carrierShape.lineTo(x, y);
  }
  const cBore = new THREE.Path();
  cBore.absarc(0, 0, radius * 0.22, 0, Math.PI * 2, true);
  carrierShape.holes.push(cBore);

  const carrierGeo = new THREE.ExtrudeGeometry(carrierShape, {
    depth: 0.0046,
    bevelEnabled: false,
    curveSegments: 10,
  });
  carrierGeo.translate(0, 0, -0.0023);
  const carrier = new THREE.Mesh(carrierGeo, hubMat);
  carrier.castShadow = true;
  g.add(carrier);

  // 6 stainless steel floating bobbins + 6 ISO 44mm BCD T25 Torx bolts (6-seg helpers)
  const bobbinGeo = new THREE.CylinderGeometry(radius * 0.056, radius * 0.056, 0.0068, 6);
  bobbinGeo.rotateX(Math.PI / 2);
  const boltGeo = new THREE.CylinderGeometry(0.0038, 0.0038, 0.0074, 6);
  boltGeo.rotateX(Math.PI / 2);
  const bobbinR = radius * 0.655;
  const bcdR = radius * 0.305;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const bobbin = new THREE.Mesh(bobbinGeo, mat);
    bobbin.position.set(Math.cos(a) * bobbinR, Math.sin(a) * bobbinR, 0);
    bobbin.userData.isNonSolidHelper = true;
    g.add(bobbin);

    const bolt = new THREE.Mesh(boltGeo, mat);
    bolt.position.set(Math.cos(a + Math.PI / 6) * bcdR, Math.sin(a + Math.PI / 6) * bcdR, 0);
    bolt.userData.isNonSolidHelper = true;
    g.add(bolt);
  }

  return g;
}

/**
 * Watertight slotted twin-piston hydraulic disc brake caliper with symmetric slim opposed
 * halves straddling a central 6mm rotor throat (total width 27mm, inboard protrusion <= 13.5mm),
 * upper radial bridge, banjo eyelet + copper crush washers + hose barb, bleed dust cap, and pad pin.
 */
export function createHydraulicCaliper(
  mat: THREE.Material,
  boltMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();

  // Convex chamfered caliper-half profile in XY, extruded 9mm thick and centered at z = 0
  const halfShape = new THREE.Shape();
  halfShape.moveTo(-0.023, -0.017);
  halfShape.lineTo(0.023, -0.017);
  halfShape.lineTo(0.029, -0.008);
  halfShape.lineTo(0.029, 0.008);
  halfShape.lineTo(0.022, 0.019);
  halfShape.lineTo(-0.022, 0.019);
  halfShape.lineTo(-0.029, 0.008);
  halfShape.lineTo(-0.029, -0.008);
  halfShape.closePath();

  const halfGeo = new THREE.ExtrudeGeometry(halfShape, {
    depth: 0.009,
    bevelEnabled: false,
    curveSegments: 1,
  });
  halfGeo.translate(0, 0, -0.0045);

  const padGeo = new THREE.BoxGeometry(0.032, 0.022, 0.001);
  const pistonGeo = new THREE.CylinderGeometry(0.0098, 0.0112, 0.002, 8);

  // Symmetric slim opposed caliper halves at z = ±0.0085 (total width <= 27mm)
  [-1, 1].forEach((side) => {
    const half = new THREE.Mesh(halfGeo, mat);
    half.position.z = side * 0.0085;
    half.castShadow = true;
    half.receiveShadow = true;
    g.add(half);

    const pad = new THREE.Mesh(padGeo, boltMat);
    pad.position.set(0, -0.0025, side * 0.0035);
    g.add(pad);

    const pistonCap = new THREE.Mesh(pistonGeo, boltMat);
    pistonCap.rotation.x = side * (Math.PI / 2);
    pistonCap.position.set(0, -0.002, side * 0.0125);
    g.add(pistonCap);
  });

  // Upper radial bridge connecting both halves cleanly outside the rotor perimeter (y = +0.017)
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.007, 0.026), mat);
  bridge.position.set(0, 0.017, 0);
  bridge.castShadow = true;
  bridge.receiveShadow = true;
  g.add(bridge);

  // Stainless pad-retaining pin spanning both halves through upper bridge
  const padPin = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0018, 0.026, 6), boltMat);
  padPin.rotation.x = Math.PI / 2;
  padPin.position.set(0, 0.013, 0);
  padPin.userData.isNonSolidHelper = true;
  g.add(padPin);

  // Stainless hex banjo bolt + copper crush washers + banjo eyelet + angled hose-exit barb
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.85,
    roughness: 0.28,
  });
  const banjo = new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.012, 6), boltMat);
  banjo.position.set(0.013, 0.0245, 0);
  g.add(banjo);

  const washerGeo = new THREE.CylinderGeometry(0.0062, 0.0062, 0.0012, 8);
  [0.0212, 0.0268].forEach((wy) => {
    const w = new THREE.Mesh(washerGeo, copperMat);
    w.position.set(0.013, wy, 0);
    w.userData.isNonSolidHelper = true;
    g.add(w);
  });
  const eyelet = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.0042, 8), boltMat);
  eyelet.position.set(0.013, 0.024, 0);
  eyelet.userData.isNonSolidHelper = true;
  g.add(eyelet);

  const barb = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0034, 0.011, 6), boltMat);
  barb.rotation.z = -1.15;
  barb.position.set(0.0195, 0.0262, 0);
  barb.userData.isNonSolidHelper = true;
  g.add(barb);

  // Tapered stainless hydraulic bleed nipple + black rubber dust cap
  const bleedNipple = new THREE.Mesh(new THREE.CylinderGeometry(0.0018, 0.0034, 0.0085, 6), boltMat);
  bleedNipple.position.set(-0.012, 0.024, 0);
  g.add(bleedNipple);
  const dustCap = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.003, 0.0055, 6), mat);
  dustCap.position.set(-0.012, 0.0285, 0);
  dustCap.userData.isNonSolidHelper = true;
  g.add(dustCap);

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
  structuralBatteryHub?: boolean;
  structuralBatteryMode?: 'hub_motor' | 'battery_only';
  wheelCenterWorld?: Vec3Tuple;
  /** Optional owning part ID to automatically register axial wheel sub-part callout labels. */
  partId?: string;
  /** Optional label category override (defaults to Powertrain when motor/battery, else Wheels). */
  labelCategory?: PartCategory;
  ctx?: BuildContext;
}

export function createFatWheel(opts: FatWheelOptions, m: StudioMaterialLibrary): THREE.Group {
  if (
    opts.structuralBatteryMode === 'battery_only' ||
    (opts.structuralBatteryHub && (opts.ctx?.structuralHubMode ?? true))
  ) {
    return createStructuralBatteryHubWheel(opts, m, opts.ctx);
  }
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
    partId,
    labelCategory,
    ctx,
  } = opts;

  const spinG = new THREE.Group();
  const tireLayerG = new THREE.Group();
  const rimLayerG = new THREE.Group();
  const spokeLayerG = new THREE.Group();
  const hubLayerG = new THREE.Group();
  const rotorLayerG = new THREE.Group();
  const cassetteLayerG = new THREE.Group();
  spinG.add(tireLayerG, rimLayerG, spokeLayerG, hubLayerG, rotorLayerG, cassetteLayerG);
  const majorR = outerR - tubeR;

  // Multi-point LatheGeometry tire carcass profile (bead hook, curved sidewall,
  // shoulder chamfer, flat-ish contact crown) kept strictly within outerR for exact y=0 grounding.
  const crownInset = treadStyle === 'street' ? 0.0025 : 0.0055;
  const crownR = outerR - crownInset;
  const rimOuterR = majorR - tubeR * 0.56;
  const rimInnerR = rimOuterR - 0.022;
  const hw = tubeR * 0.72;
  const beadR = rimOuterR - 0.001;
  const tireHalfW = tubeR * 0.98;
  const tireProfile: THREE.Vector2[] = [
    new THREE.Vector2(beadR, -hw * 0.84),
    new THREE.Vector2(rimOuterR + 0.003, -hw * 0.94),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.14, -hw * 0.92),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.34, -tireHalfW * 0.99), // sidewall scuff rib
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.4, -tireHalfW * 0.95),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.58, -tireHalfW),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.78, -tireHalfW * 0.88),
    new THREE.Vector2(crownR - tubeR * 0.11, -tireHalfW * 0.62),
    new THREE.Vector2(crownR - tubeR * 0.035, -tireHalfW * 0.36),
    new THREE.Vector2(crownR - tubeR * 0.008, -tireHalfW * 0.14),
    new THREE.Vector2(crownR, 0),
    new THREE.Vector2(crownR - tubeR * 0.008, tireHalfW * 0.14),
    new THREE.Vector2(crownR - tubeR * 0.035, tireHalfW * 0.36),
    new THREE.Vector2(crownR - tubeR * 0.11, tireHalfW * 0.62),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.78, tireHalfW * 0.88),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.58, tireHalfW),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.4, tireHalfW * 0.95),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.34, tireHalfW * 0.99),
    new THREE.Vector2(rimOuterR + (crownR - rimOuterR) * 0.14, hw * 0.92),
    new THREE.Vector2(rimOuterR + 0.003, hw * 0.94),
    new THREE.Vector2(beadR, hw * 0.84),
    new THREE.Vector2(beadR, -hw * 0.84),
  ];
  const tireGeo = new THREE.LatheGeometry(tireProfile, 40);
  tireGeo.rotateX(Math.PI / 2);
  tireGeo.computeVertexNormals();
  const tire = new THREE.Mesh(tireGeo, m.tireRubber);
  tire.castShadow = true;
  tire.receiveShadow = true;
  tireLayerG.add(tire);

  // Instanced staggered multi-row tread blocks seated cleanly into crown (isNonSolidHelper keeps voxelizer fast)
  const _treadDummy = new THREE.Object3D();
  _treadDummy.rotation.order = 'ZYX';
  if (treadStyle === 'knobby' || treadStyle === 'mx_knobby') {
    const isMx = treadStyle === 'mx_knobby';
    const rowCount = isMx ? 32 : 28;
    const lugW = isMx ? 0.022 : 0.02;
    const lugH = isMx ? 0.009 : 0.008;
    const lugD = isMx ? tubeR * 0.46 : tubeR * 0.48;
    const shoulderZ = tireHalfW * 0.54;
    const totalInstances = rowCount * 3;
    const treadGeo = new THREE.BoxGeometry(lugH, lugW, lugD);
    const treadInst = new THREE.InstancedMesh(treadGeo, m.tireRubber, totalInstances);
    treadInst.castShadow = true;
    treadInst.receiveShadow = true;
    treadInst.userData.isNonSolidHelper = true;

    let idx = 0;
    const centerR = outerR - lugH * 0.5;
    const shoulderR = crownR - tubeR * 0.075;
    for (let i = 0; i < rowCount; i++) {
      const a = (i / rowCount) * Math.PI * 2;
      const aOff = (0.5 / rowCount) * Math.PI * 2;

      // Center block (wide, chunky, alternating slight lateral stagger; outer face strictly at outerR)
      const cLat = (i % 2 === 0 ? 1 : -1) * tireHalfW * 0.08;
      _treadDummy.position.set(Math.cos(a) * centerR, Math.sin(a) * centerR, cLat);
      _treadDummy.rotation.set(0, 0, a);
      _treadDummy.scale.set(1, i % 2 === 0 ? 1.08 : 0.94, 1.05);
      _treadDummy.updateMatrix();
      treadInst.setMatrixAt(idx++, _treadDummy.matrix);

      // Left & right staggered shoulder lugs aligned tangent to curved sidewall (Rx=yaw around normal, Ry=slope tilt, Rz=wheel angle)
      [-1, 1].forEach((side) => {
        const as = a + (side > 0 ? aOff * 0.5 : -aOff * 0.5);
        _treadDummy.position.set(Math.cos(as) * shoulderR, Math.sin(as) * shoulderR, side * shoulderZ);
        _treadDummy.rotation.set(side * 0.14, -side * 0.22, as);
        _treadDummy.scale.set(0.95, 0.96, isMx ? 0.92 : 0.85);
        _treadDummy.updateMatrix();
        treadInst.setMatrixAt(idx++, _treadDummy.matrix);
      });
    }
    treadInst.instanceMatrix.needsUpdate = true;
    treadInst.computeBoundingSphere();
    tireLayerG.add(treadInst);
  } else {
    // Street tire center slick rib + flush tangent chevron shoulder ribs
    const centerRib = new THREE.Mesh(
      new THREE.TorusGeometry(outerR - 0.0025, 0.0025, 6, 36),
      m.tireRubber
    );
    centerRib.userData.isNonSolidHelper = true;
    tireLayerG.add(centerRib);

    const chevronCount = 32;
    const ribGeo = new THREE.PlaneGeometry(tireHalfW * 0.42, 0.0068);
    ribGeo.rotateY(Math.PI / 2);
    const ribMat = m.tireRubber.clone();
    ribMat.side = THREE.DoubleSide;
    const ribInst = new THREE.InstancedMesh(ribGeo, ribMat, chevronCount * 2);
    ribInst.userData.isNonSolidHelper = true;
    let idx = 0;
    const ribR = crownR - tubeR * 0.036;
    for (let i = 0; i < chevronCount; i++) {
      const a = (i / chevronCount) * Math.PI * 2;
      [-1, 1].forEach((side) => {
        const as = a + side * 0.015;
        _treadDummy.position.set(
          Math.cos(as) * ribR,
          Math.sin(as) * ribR,
          side * tireHalfW * 0.34
        );
        // ZYX order: Rx spins chevron flat in tangent YZ plane, Ry tilts flush to curved tire shoulder, Rz places at wheel angle
        _treadDummy.rotation.set(side * 0.42, -side * 0.14, as);
        _treadDummy.scale.set(1, 1, 1);
        _treadDummy.updateMatrix();
        ribInst.setMatrixAt(idx++, _treadDummy.matrix);
      });
    }
    ribInst.instanceMatrix.needsUpdate = true;
    ribInst.computeBoundingSphere();
    tireLayerG.add(ribInst);
  }

  // Watertight LatheGeometry double-wall rim profile (replaces open cylinder)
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
  rimLayerG.add(rim);

  // Brass tire valve stem + threaded knurled locknut + cap seated cleanly into rim inner bed
  const valveStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0034, 0.0038, 0.016, 6),
    m.copperAnodized
  );
  valveStem.position.set(0, -(rimInnerR - 0.007), 0);
  rimLayerG.add(valveStem);

  const valveNut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0062, 0.0062, 0.0032, 6),
    m.cncBillet
  );
  valveNut.position.set(0, -(rimInnerR - 0.002), 0);
  valveNut.userData.isNonSolidHelper = true;
  rimLayerG.add(valveNut);

  const valveCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0048, 0.0048, 0.007, 6),
    m.copperAnodized
  );
  valveCap.position.set(0, -(rimInnerR - 0.017), 0);
  valveCap.userData.isNonSolidHelper = true;
  rimLayerG.add(valveCap);

  if (spokeStyle === 'split5_silver' || showSidewallStripe) {
    const stripeR = showSidewallStripe ? majorR + tubeR * 0.28 : rimOuterR + 0.004;
    const stripeZ = showSidewallStripe ? tubeR * 0.88 : hw;
    [-stripeZ, stripeZ].forEach((z) => {
      const stripe = new THREE.Mesh(
        new THREE.TorusGeometry(stripeR, 0.0035, 8, 40),
        m.silverAluminum
      );
      stripe.position.z = z;
      (showSidewallStripe ? tireLayerG : rimLayerG).add(stripe);
    });
  }

  if (spokeStyle === 'aero_disc') {
    // Sculpted watertight aero disc wheel cover (matching utility cargo moped)
    const coverGeo = new THREE.CylinderGeometry(rimInnerR + 0.006, rimInnerR + 0.006, 0.068, 36);
    coverGeo.rotateX(Math.PI / 2);
    const cover = new THREE.Mesh(coverGeo, m.matteBlack);
    cover.castShadow = true;
    spokeLayerG.add(cover);

    // Machined center hub ring + 5 lug bolts
    const capRing = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.006, 8, 24), m.silverAluminum);
    capRing.position.z = 0.036;
    spokeLayerG.add(capRing);
    const capRingB = capRing.clone();
    capRingB.position.z = -0.036;
    spokeLayerG.add(capRingB);

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const lug = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.082, 8), m.chrome);
      lug.rotation.x = Math.PI / 2;
      lug.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0);
      spokeLayerG.add(lug);
    }
  } else if (spokeStyle === 'wire') {
    const wireCount = 32;
    const hubFlangeR = hasMotor ? 0.098 : 0.036;
    const flangeZ = hasMotor ? 0.052 : 0.038;

    // Flanged hub spoke rings
    [-flangeZ, flangeZ].forEach((fz) => {
      const flangeRing = new THREE.Mesh(
        new THREE.TorusGeometry(hubFlangeR, 0.0045, 8, 28),
        m.cncBillet
      );
      flangeRing.position.z = fz;
      flangeRing.userData.isNonSolidHelper = true;
      spokeLayerG.add(flangeRing);
    });

    // Instanced 3-cross tangent laced spokes + brass nipples (lean 4-seg wire)
    const spokeGeo = new THREE.CylinderGeometry(0.0018, 0.0018, 1, 4);
    const nippleGeo = new THREE.CylinderGeometry(0.0032, 0.0032, 0.012, 6, 1, true);
    const spokeInst = new THREE.InstancedMesh(spokeGeo, m.chrome, wireCount);
    const nippleInst = new THREE.InstancedMesh(nippleGeo, m.copperAnodized, wireCount);
    spokeInst.userData.isNonSolidHelper = true;
    nippleInst.userData.isNonSolidHelper = true;

    const p1 = new THREE.Vector3();
    const p2 = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion();
    const mat4 = new THREE.Matrix4();
    const scaleVec = new THREE.Vector3();
    const mid = new THREE.Vector3();

    // 3-cross angular offset (~67.5° / 1.18 rad for 32-spoke 3-cross)
    const crossOffsetRad = (3 / (wireCount / 2)) * Math.PI * 1.18;
    for (let i = 0; i < wireCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const leadTrail = Math.floor(i / 2) % 2 === 0 ? 1 : -1;
      const a = (i / wireCount) * Math.PI * 2;
      const aRim = a + leadTrail * crossOffsetRad;
      const rimZ = side * 0.008;

      p1.set(Math.cos(a) * hubFlangeR, Math.sin(a) * hubFlangeR, side * flangeZ);
      p2.set(Math.cos(aRim) * (rimInnerR + 0.002), Math.sin(aRim) * (rimInnerR + 0.002), rimZ);
      dir.subVectors(p2, p1);
      const len = dir.length();
      dir.normalize();
      quat.setFromUnitVectors(up, dir);
      mid.copy(p1).add(p2).multiplyScalar(0.5);
      scaleVec.set(1, len, 1);
      mat4.compose(mid, quat, scaleVec);
      spokeInst.setMatrixAt(i, mat4);

      // Brass nipple seated against inner rim bed
      mid.copy(p2).addScaledVector(dir, -0.007);
      scaleVec.set(1, 1, 1);
      mat4.compose(mid, quat, scaleVec);
      nippleInst.setMatrixAt(i, mat4);
    }
    spokeInst.instanceMatrix.needsUpdate = true;
    nippleInst.instanceMatrix.needsUpdate = true;
    spokeInst.computeBoundingSphere();
    nippleInst.computeBoundingSphere();
    spokeLayerG.add(spokeInst, nippleInst);

    // One thin structural spoke reference mesh ensures rim stays in the same connectivity cluster
    // if spokeInst is marked isNonSolidHelper for fast collider voxelization.
    [-1, 1].forEach((side) => {
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + (side > 0 ? 0.2 : -0.2);
        spokeLayerG.add(
          createTubeBetween(
            [Math.cos(a) * hubFlangeR, Math.sin(a) * hubFlangeR, side * flangeZ],
            [Math.cos(a) * (rimInnerR + 0.004), Math.sin(a) * (rimInnerR + 0.004), 0],
            0.0018,
            m.chrome,
            5,
            false
          )
        );
      }
    });
  } else {
    for (let i = 0; i < 5; i++) {
      const baseA = (i / 5) * Math.PI * 2;
      [-0.09, 0.09].forEach((off) => {
        const a = baseA + off;
        const sp = new THREE.Mesh(new THREE.BoxGeometry(rimInnerR * 0.96, 0.016, 0.024), m.rimBlack);
        sp.position.set(Math.cos(a) * rimInnerR * 0.5, Math.sin(a) * rimInnerR * 0.5, 0);
        sp.rotation.z = a;
        sp.castShadow = true;
        spokeLayerG.add(sp);
      });
    }
  }

  if (hasMotor) {
    const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.118, 28), m.matteBlack);
    motor.rotation.x = Math.PI / 2;
    motor.castShadow = true;
    hubLayerG.add(motor);

    // Side stator flange rings
    [-0.058, 0.058].forEach((z) => {
      const flange = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.006, 8, 28), m.silverAluminum);
      flange.position.z = z;
      hubLayerG.add(flange);
    });

    // Toothed ISO 606 (12.70 mm pitch) cassette cogs tucked inside z = 0.064..0.092 (clears swingarm at z = ±0.108)
    if (showCassette) {
      const isoPitch = 0.0127;
      const cogTeeth = [28, 24, 21, 18, 16, 14, 12];
      for (let i = 0; i < cogTeeth.length; i++) {
        const t = cogTeeth[i];
        const rp = isoPitch / (2 * Math.sin(Math.PI / t));
        const cog = new THREE.Mesh(buildSprocketGeometry(rp, t, 0.0019), m.steel);
        cog.position.z = 0.061 + i * 0.0048;
        cog.userData.isNonSolidHelper = true;
        cassetteLayerG.add(cog);
      }
    }
  } else {
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 18), m.matteBlack);
    hub.rotation.x = Math.PI / 2;
    hubLayerG.add(hub);
  }

  // Axle shaft + outer locknuts seated flush against dropout faces
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.195, 12), m.steel);
  axle.rotation.x = Math.PI / 2;
  hubLayerG.add(axle);

  [-0.096, 0.096].forEach((z) => {
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.012, 6), m.chrome);
    nut.rotation.x = Math.PI / 2;
    nut.position.z = z;
    hubLayerG.add(nut);
  });

  const rotor = createDiscBrake(discR, m.steel, m.matteBlack);
  const rotorBaseZ = discSide * 0.072;
  rotor.position.z = rotorBaseZ;
  rotorLayerG.add(rotor);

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

    spokeLayerG.add(reflGroup);
  }

  // Stage-2 axial wheel-layer explode + golden dashed axle centerline (zero extra triangles!)
  if (ctx) {
    const outSign = discSide >= 0 ? -1 : 1;
    const axisGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, -0.34),
      new THREE.Vector3(0, 0, 0.34),
    ]);
    const axisMat = new THREE.LineDashedMaterial({
      color: 0xf59e0b,
      dashSize: 0.022,
      gapSize: 0.016,
      transparent: true,
      opacity: 0,
    });
    const axisLine = new THREE.Line(axisGeo, axisMat);
    axisLine.computeLineDistances();
    axisLine.userData.isNonSolidHelper = true;
    spinG.add(axisLine);

    ctx.addExplodeCallback?.((r) => {
      const r2 = smoothstep01(0.38, 1.0, r);
      axisMat.opacity = Math.min(0.6, r2 * 0.68);
      rotorLayerG.position.z = discSide * r2 * 0.2;
      spokeLayerG.position.z = outSign * r2 * 0.09;
      rimLayerG.position.z = outSign * r2 * 0.17;
      tireLayerG.position.z = outSign * r2 * 0.26;
      if (hasMotor && showCassette) {
        cassetteLayerG.position.z = r2 * 0.2;
      }
    });

    if (partId) {
      const cat: PartCategory = labelCategory ?? (hasMotor ? 'Powertrain' : 'Wheels');
      const spokeLabel =
        spokeStyle === 'aero_disc'
          ? 'Aero Disc Cover'
          : spokeStyle === 'wire'
            ? '32-Spoke Wire Web'
            : 'Split-5 Mag Spokes';
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_tire`,
        partId,
        label: treadStyle === 'street' ? 'Street Tire' : 'Knobby Tire',
        detail: `${Math.round(outerR * 2000)}mm OD pneumatic tire carcass`,
        category: cat,
        targetObject: tireLayerG,
        localOffset: [0, outerR * 0.92, 0],
        leaderDir: [0, 1, 0],
      });
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_rim`,
        partId,
        label: 'Double-Wall Rim',
        detail: 'Profiled alloy rim bed & brass valve stem',
        category: cat,
        targetObject: rimLayerG,
        localOffset: [rimOuterR * 0.72, rimOuterR * 0.72, 0],
        leaderDir: [0.6, 0.8, 0],
      });
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_spokes`,
        partId,
        label: spokeLabel,
        detail: 'Load-bearing radial/3-cross wheel web',
        category: cat,
        targetObject: spokeLayerG,
        localOffset: [-rimInnerR * 0.55, rimInnerR * 0.45, 0],
        leaderDir: [-0.7, 0.7, 0],
      });
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_hub`,
        partId,
        label: hasMotor ? 'Hub Motor & Axle' : 'Wheel Hub & Axle',
        detail: hasMotor ? 'Direct-drive hub motor shell & chromoly axle' : 'Sealed bearing hub shell & chromoly axle',
        category: cat,
        targetObject: hubLayerG,
        localOffset: [0, 0, 0],
        leaderDir: [0, -1, 0],
      });
      registerLabelAnchor(ctx, {
        id: `${partId}_lbl_rotor`,
        partId,
        label: `${Math.round(discR * 2000)}mm Disc Rotor`,
        detail: 'Ventilated stainless hydraulic brake rotor',
        category: cat,
        targetObject: rotorLayerG,
        localOffset: [discR * 0.65, -discR * 0.65, rotorBaseZ],
        leaderDir: [0.6, -0.8, discSide * 0.4],
      });
      if (hasMotor && showCassette) {
        registerLabelAnchor(ctx, {
          id: `${partId}_lbl_cassette`,
          partId,
          label: '7-Speed ISO Cassette',
          detail: '12–28T 12.70mm-pitch hardened steel cogs',
          category: cat,
          targetObject: cassetteLayerG,
          localOffset: [0.04, -0.04, 0.08],
          leaderDir: [0.4, -0.6, 0.8],
        });
      }
    }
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
  ringR: number,
  partId?: string,
  armLen = 0.17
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

  // Note: chainring is rendered as a true ISO 606 12.70 mm toothed sprocket inside createRollerChainLoop
  // (no overlapping solid cylinder obscuring teeth!).
  const isoPitch = 0.0127;
  const frontTeeth = Math.max(
    24,
    Math.min(54, Math.round(Math.PI / Math.asin(Math.min(0.95, isoPitch / (2 * Math.max(0.03, ringR))))))
  );
  const frontRp = isoPitch / (2 * Math.sin(Math.PI / frontTeeth));
  const frontSprocketSpin = new THREE.Mesh(
    buildSprocketGeometry(frontRp, frontTeeth, 0.0028),
    m.matteBlack
  );
  frontSprocketSpin.position.z = chainZ;
  frontSprocketSpin.castShadow = true;
  frontSprocketSpin.userData.isNonSolidHelper = true;
  crankSpinGroup.add(frontSprocketSpin);

  const guard = new THREE.Mesh(
    new THREE.TorusGeometry(frontRp + 0.007, 0.0042, 8, 36),
    m.anodizedGunmetal
  );
  guard.position.z = chainZ + 0.0065;
  crankSpinGroup.add(guard);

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

  // Exact ISO 606 / ANSI #410 (12.70 mm pitch) rear cog + animated instanced roller chain loop
  const rearTeeth = 16;
  const cogR = isoPitch / (2 * Math.sin(Math.PI / rearTeeth));
  const chainLoop = createRollerChainLoop(
    [bx, by, 0],
    [rx, ry, 0],
    frontRp,
    cogR,
    chainZ,
    m.matteBlack,
    m.steel,
    { skipFrontSprocket: true, animatedCtx: ctx, frontTeeth, rearTeeth }
  );
  dtG.add(chainLoop);

  const der = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.022), m.matteBlack);
  der.position.set(rx + 0.015, ry - 0.06, chainZ + 0.006);
  der.rotation.z = 0.22;
  dtG.add(der);

  // Stage-2 detail separation + automatic sub-part labels for drivetrain
  registerSubgroupExplode(ctx, chainLoop, [0, 0, 0.09], 'detail');
  registerSubgroupExplode(ctx, der, [-0.04, -0.05, 0.14], 'detail');
  if (partId) {
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_chainring`,
      partId,
      label: `${frontTeeth}T Chainring & Guard`,
      detail: 'ISO 12.70mm alloy sprocket with bash ring',
      category: 'Drivetrain',
      targetObject: crankSpinGroup,
      localOffset: [0, ringR * 0.9, chainZ],
      leaderDir: [0.4, 0.6, 0.6],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_chain`,
      partId,
      label: 'ISO 12.7mm Roller Chain',
      detail: 'Animated precision roller chain loop',
      category: 'Drivetrain',
      targetObject: chainLoop,
      localOffset: [(bx + rx) * 0.5, (by + ry) * 0.5 + 0.06, chainZ],
      leaderDir: [0, 0.8, 0.6],
    });
    registerLabelAnchor(ctx, {
      id: `${partId}_lbl_derailleur`,
      partId,
      label: 'Rear Derailleur',
      detail: '7-speed chain tensioner & index cage',
      category: 'Drivetrain',
      targetObject: der,
      localOffset: [0, -0.03, 0.01],
      leaderDir: [-0.6, -0.8, 0.4],
    });
  }

  return dtG;
}

export function attachHeadlightBeam(
  ctx: BuildContext,
  parentGroup: THREE.Group,
  x: number,
  y: number,
  z: number
): void {
  const beam = createVolumetricHeadlightCone({
    radius: 0.48,
    length: 1.95,
    colorHex: 0xfff3d1,
    intensity: 0.85,
  });
  beam.mesh.userData.isNonSolidHelper = true;
  beam.mesh.position.set(x, y, z);
  beam.mesh.rotation.z = Math.PI / 2 - 0.18;
  beam.mesh.visible = ctx.lightsOn;
  parentGroup.add(beam.mesh);

  ctx.addAnimatedCallback?.((_dt, elapsedSec) => {
    if (beam.mesh.visible) {
      beam.update(elapsedSec);
    }
  });

  const ptLight = new THREE.PointLight(0xfffbeb, ctx.lightsOn ? 2.4 : 0, 4.5);
  ptLight.position.set(x + 0.15, y, z);
  parentGroup.add(ptLight);

  ctx.setHeadlightBeam(beam.mesh, ptLight);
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

export function buildExtendedTwoSeater(ctx: BuildContext, cfg: TwoSeaterConfig): void {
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

// ---------------------------------------------------------------------------
// Industrial-Design Procedural CAD Primitives
// ---------------------------------------------------------------------------

function resampleClosedLoop(
  pts: Array<[number, number]>,
  targetCount: number
): Array<[number, number]> {
  if (pts.length === targetCount) return pts;
  if (pts.length === 0) return Array.from({ length: targetCount }, () => [0, 0]);
  if (pts.length === 1) return Array.from({ length: targetCount }, () => pts[0]);

  const out: Array<[number, number]> = [];
  const n = pts.length;
  for (let i = 0; i < targetCount; i++) {
    const f = (i / targetCount) * n;
    const i0 = Math.floor(f) % n;
    const i1 = (i0 + 1) % n;
    const t = f - Math.floor(f);
    out.push([
      pts[i0][0] + (pts[i1][0] - pts[i0][0]) * t,
      pts[i0][1] + (pts[i1][1] - pts[i0][1]) * t,
    ]);
  }
  return out;
}

/**
 * Indexed smooth lofted skin between longitudinal X stations whose `points` are
 * `[y, z]` closed cross-section coordinates in the YZ plane. Automatically
 * enforces consistent outward triangle winding and computes UVs + vertex normals.
 */
export function createLoftedHull(
  stations: Array<{ x: number; points: Array<[number, number]> }>,
  closedEnds: boolean,
  mat: THREE.Material
): THREE.Mesh {
  if (stations.length < 2) {
    const empty = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    return empty;
  }

  const ringCount = Math.max(
    3,
    ...stations.map((s) => s.points.length)
  );
  const resampled = stations.map((s) => ({
    x: s.x,
    points: resampleClosedLoop(s.points, ringCount),
  }));

  // Compute centroid of each station for outward winding verification
  const centroids = resampled.map((s) => {
    let sy = 0;
    let sz = 0;
    for (const [py, pz] of s.points) {
      sy += py;
      sz += pz;
    }
    return new THREE.Vector3(s.x, sy / ringCount, sz / ringCount);
  });

  // Determine whether natural (a, b, c) winding points outward or inward
  let outwardVotes = 0;
  const _p0 = new THREE.Vector3();
  const _p1 = new THREE.Vector3();
  const _p2 = new THREE.Vector3();
  const _e1 = new THREE.Vector3();
  const _e2 = new THREE.Vector3();
  const _n = new THREE.Vector3();
  const _rad = new THREE.Vector3();

  for (let si = 0; si < resampled.length - 1; si++) {
    const s0 = resampled[si];
    const s1 = resampled[si + 1];
    const cMid = centroids[si].clone().add(centroids[si + 1]).multiplyScalar(0.5);
    for (let pi = 0; pi < ringCount; pi++) {
      const pn = (pi + 1) % ringCount;
      _p0.set(s0.x, s0.points[pi][0], s0.points[pi][1]);
      _p1.set(s1.x, s1.points[pi][0], s1.points[pi][1]);
      _p2.set(s0.x, s0.points[pn][0], s0.points[pn][1]);
      _e1.subVectors(_p1, _p0);
      _e2.subVectors(_p2, _p0);
      _n.crossVectors(_e1, _e2);
      _rad.subVectors(_p0, cMid);
      outwardVotes += _n.dot(_rad) >= 0 ? 1 : -1;
    }
  }
  const flipWinding = outwardVotes < 0;

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const minX = resampled[0].x;
  const spanX = Math.max(1e-5, resampled[resampled.length - 1].x - minX);
  const stride = ringCount + 1;

  for (let si = 0; si < resampled.length; si++) {
    const st = resampled[si];
    const u = Math.max(0, Math.min(1, (st.x - minX) / spanX));
    for (let pi = 0; pi <= ringCount; pi++) {
      const [py, pz] = st.points[pi % ringCount];
      positions.push(st.x, py, pz);
      uvs.push(u, pi / ringCount);
    }
  }

  for (let si = 0; si < resampled.length - 1; si++) {
    const row0 = si * stride;
    const row1 = (si + 1) * stride;
    for (let pi = 0; pi < ringCount; pi++) {
      const a = row0 + pi;
      const b = row1 + pi;
      const c = row1 + pi + 1;
      const d = row0 + pi + 1;
      if (flipWinding) {
        indices.push(a, d, b, b, d, c);
      } else {
        indices.push(a, b, d, b, c, d);
      }
    }
  }

  if (closedEnds) {
    // Start cap (faces toward first station outward direction, opposite next station)
    const startCenterIdx = positions.length / 3;
    const cStart = centroids[0];
    positions.push(cStart.x, cStart.y, cStart.z);
    uvs.push(0.5, 0.5);

    const startCapIndices: number[] = [];
    const endDir = new THREE.Vector3().subVectors(centroids[0], centroids[1]).normalize();
    if (endDir.lengthSq() < 1e-6) endDir.set(-1, 0, 0);

    for (let pi = 0; pi < ringCount; pi++) {
      const pn = (pi + 1) % ringCount;
      const pA = resampled[0].points[pi];
      const pB = resampled[0].points[pn];
      _p0.set(cStart.x, cStart.y, cStart.z);
      _p1.set(resampled[0].x, pA[0], pA[1]);
      _p2.set(resampled[0].x, pB[0], pB[1]);
      _e1.subVectors(_p1, _p0);
      _e2.subVectors(_p2, _p0);
      _n.crossVectors(_e1, _e2);
      if (_n.dot(endDir) >= 0) {
        startCapIndices.push(startCenterIdx, pi, pn);
      } else {
        startCapIndices.push(startCenterIdx, pn, pi);
      }
    }
    indices.push(...startCapIndices);

    // End cap
    const lastIdx = resampled.length - 1;
    const lastRow = lastIdx * stride;
    const endCenterIdx = positions.length / 3;
    const cEnd = centroids[lastIdx];
    positions.push(cEnd.x, cEnd.y, cEnd.z);
    uvs.push(0.5, 0.5);

    const endOutDir = new THREE.Vector3()
      .subVectors(centroids[lastIdx], centroids[lastIdx - 1])
      .normalize();
    if (endOutDir.lengthSq() < 1e-6) endOutDir.set(1, 0, 0);

    for (let pi = 0; pi < ringCount; pi++) {
      const pn = (pi + 1) % ringCount;
      const pA = resampled[lastIdx].points[pi];
      const pB = resampled[lastIdx].points[pn];
      _p0.set(cEnd.x, cEnd.y, cEnd.z);
      _p1.set(resampled[lastIdx].x, pA[0], pA[1]);
      _p2.set(resampled[lastIdx].x, pB[0], pB[1]);
      _e1.subVectors(_p1, _p0);
      _e2.subVectors(_p2, _p0);
      _n.crossVectors(_e1, _e2);
      if (_n.dot(endOutDir) >= 0) {
        indices.push(endCenterIdx, lastRow + pi, lastRow + pn);
      } else {
        indices.push(endCenterIdx, lastRow + pn, lastRow + pi);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Instanced ISO socket-head cap screws oriented from +Y along each transform `dir`.
 * Marked `userData.isNonSolidHelper = true` to keep collider voxelization fast.
 */
export function createHardwareFasteners(
  transforms: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }>,
  radius: number,
  headHeight: number,
  mat: THREE.Material
): THREE.InstancedMesh {
  // Crisp 6-sided flanged hex-head bolt (24 tris/bolt vs 120-tri lathe — lean background budget)
  const geo = new THREE.CylinderGeometry(radius * 0.96, radius * 1.04, headHeight, 6);
  geo.computeVertexNormals();

  const count = Math.max(1, transforms.length);
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.count = transforms.length;
  inst.userData.isNonSolidHelper = true;
  inst.castShadow = false;
  inst.receiveShadow = true;

  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const scale = new THREE.Vector3(1, 1, 1);
  const mat4 = new THREE.Matrix4();
  const tint = new THREE.Color();

  for (let i = 0; i < transforms.length; i++) {
    const t = transforms[i];
    dir.set(t.dir[0], t.dir[1], t.dir[2]);
    if (dir.lengthSq() < 1e-8) dir.set(0, 1, 0);
    dir.normalize();
    quat.setFromUnitVectors(up, dir);
    pos.set(t.pos[0], t.pos[1], t.pos[2]).addScaledVector(dir, headHeight * 0.35);
    mat4.compose(pos, quat, scale);
    inst.setMatrixAt(i, mat4);

    // Deterministic subtle per-bolt machined brightness variation (0.88..1.04)
    const hash = Math.sin(i * 12.9898 + t.pos[0] * 78.233 + t.pos[2] * 37.719) * 43758.5453;
    const v = 0.88 + (hash - Math.floor(hash)) * 0.16;
    tint.setRGB(v, v, v);
    inst.setColorAt(i, tint);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * True rounded/beveled enclosure built via ExtrudeGeometry with optional
 * side cooling louvers, recessed panel seam band, and corner socket-head bolts.
 */
export function createChamferedEnclosure(
  w: number,
  h: number,
  d: number,
  radius: number,
  mat: THREE.Material,
  opts?: {
    louvers?: number;
    boltMat?: THREE.Material;
    seamMat?: THREE.Material;
    bevel?: number;
  }
): THREE.Group {
  const group = new THREE.Group();
  const bevel = Math.min(opts?.bevel ?? Math.min(w, h, d) * 0.06, Math.min(w, h, d) * 0.2);
  const hw = Math.max(0.005, w * 0.5 - bevel);
  const hh = Math.max(0.005, h * 0.5 - bevel);
  const r = Math.max(0.002, Math.min(radius, hw * 0.9, hh * 0.9));
  const innerDepth = Math.max(0.004, d - bevel * 2);

  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -innerDepth * 0.5);

  const body = new THREE.Mesh(geo, mat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  if (opts?.seamMat) {
    const seamGeo = new THREE.BoxGeometry(w + 0.001, h + 0.001, Math.max(0.003, d * 0.04));
    const seam = new THREE.Mesh(seamGeo, opts.seamMat);
    seam.userData.isNonSolidHelper = true;
    group.add(seam);
  }

  if (opts?.louvers && opts.louvers > 0) {
    const count = Math.floor(opts.louvers);
    const louverMat = opts.seamMat ?? mat;
    const louverSpan = w * 0.56;
    const louverH = Math.min(0.006, (h * 0.52) / Math.max(1, count * 2));
    const louverD = 0.004;
    const lGeo = new THREE.BoxGeometry(louverSpan, louverH, louverD);
    const lInst = new THREE.InstancedMesh(lGeo, louverMat, count * 2);
    lInst.userData.isNonSolidHelper = true;
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const ly = -h * 0.24 + t * h * 0.48;
      [-1, 1].forEach((side) => {
        dummy.position.set(0, ly, side * (d * 0.5 + 0.0005));
        dummy.rotation.set(side * 0.22, 0, 0);
        dummy.updateMatrix();
        lInst.setMatrixAt(idx++, dummy.matrix);
      });
    }
    lInst.instanceMatrix.needsUpdate = true;
    lInst.computeBoundingSphere();
    group.add(lInst);
  }

  if (opts?.boltMat) {
    const bx = Math.max(0.008, w * 0.5 - Math.max(r, bevel) - 0.01);
    const by = Math.max(0.008, h * 0.5 - Math.max(r, bevel) - 0.01);
    const bz = d * 0.5;
    const boltRadius = Math.max(0.0025, Math.min(0.0055, Math.min(w, h) * 0.032));
    const boltTransforms: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
    for (const side of [-1, 1] as const) {
      for (const sx of [-1, 1] as const) {
        for (const sy of [-1, 1] as const) {
          boltTransforms.push({
            pos: [sx * bx, sy * by, side * bz],
            dir: [0, 0, side],
          });
        }
      }
    }
    group.add(createHardwareFasteners(boltTransforms, boltRadius, boltRadius * 0.9, opts.boltMat));
  }

  return group;
}

/**
 * Conformal decal mesh wrapped onto `targetMesh` via `DecalGeometry` with
 * polygonOffset to prevent Z-fighting on curved tanks/fairings.
 * Falls back safely if `targetMesh` geometry is empty.
 */
export function createConformalDecal(
  targetMesh: THREE.Mesh,
  pos: Vec3Tuple,
  euler: Vec3Tuple,
  size: Vec3Tuple,
  mat: THREE.Material
): THREE.Mesh {
  const decalMat = mat.clone();
  if ('polygonOffset' in decalMat) {
    decalMat.polygonOffset = true;
    decalMat.polygonOffsetFactor = -3;
    decalMat.polygonOffsetUnits = -3;
  }

  let geo: THREE.BufferGeometry;
  const srcPos = targetMesh.geometry?.getAttribute('position');
  if (!srcPos || srcPos.count === 0) {
    geo = new THREE.PlaneGeometry(Math.max(0.001, size[0]), Math.max(0.001, size[1]));
  } else {
    try {
      targetMesh.updateMatrixWorld(true);
      const orientation = new THREE.Euler(euler[0], euler[1], euler[2]);
      const decalPos = new THREE.Vector3(pos[0], pos[1], pos[2]);
      const decalSize = new THREE.Vector3(size[0], size[1], size[2]);
      const projected = new DecalGeometry(targetMesh, decalPos, orientation, decalSize);
      const outPos = projected.getAttribute('position');
      if (outPos && outPos.count > 0) {
        geo = projected;
      } else {
        projected.dispose();
        geo = new THREE.PlaneGeometry(Math.max(0.001, size[0]), Math.max(0.001, size[1]));
      }
    } catch {
      geo = new THREE.PlaneGeometry(Math.max(0.001, size[0]), Math.max(0.001, size[1]));
    }
  }

  const mesh = new THREE.Mesh(geo, decalMat);
  if (geo instanceof THREE.PlaneGeometry) {
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.set(euler[0], euler[1], euler[2]);
  }
  mesh.userData.isDecal = true;
  mesh.userData.isNonSolidHelper = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Hydraulic brake hose, throttle cable, or wiring loom with rounded end-caps
 * and optional P-clamp brackets positioned at `clampAnchors`.
 */
export function createCableHarness(
  points: Vec3Tuple[],
  radius: number,
  mat: THREE.Material,
  clampAnchors?: Vec3Tuple[],
  clampMat?: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  if (points.length < 2) return group;

  const vecs = points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const curve = new THREE.CatmullRomCurve3(vecs);
  const tubularSegs = Math.max(10, Math.min(36, points.length * 6));
  const tubeGeo = new THREE.TubeGeometry(curve, tubularSegs, radius, 6, false);
  const tube = new THREE.Mesh(tubeGeo, mat);
  tube.castShadow = true;
  tube.userData.isNonSolidHelper = true;
  group.add(tube);

  // Metallic compression olives & tapered rubber strain-relief boots at both hose ends
  const yAxis = new THREE.Vector3(0, 1, 0);
  const oliveMat = clampMat ?? mat;
  const oliveGeo = new THREE.CylinderGeometry(radius * 1.38, radius * 1.38, Math.max(0.006, radius * 2.2), 6);
  const bootGeo = new THREE.CylinderGeometry(radius * 1.15, radius * 1.55, Math.max(0.009, radius * 3.0), 6);
  (
    [
      [vecs[0], curve.getTangent(0).normalize(), 1],
      [vecs[vecs.length - 1], curve.getTangent(1).normalize(), -1],
    ] as const
  ).forEach(([pt, tan, sign]) => {
    const endG = new THREE.Group();
    endG.position.copy(pt);
    endG.quaternion.setFromUnitVectors(yAxis, tan);
    const olive = new THREE.Mesh(oliveGeo, oliveMat);
    olive.position.y = sign * radius * 0.4;
    olive.userData.isNonSolidHelper = true;
    const boot = new THREE.Mesh(bootGeo, mat);
    boot.position.y = sign * radius * 2.3;
    if (sign < 0) boot.rotation.z = Math.PI;
    boot.userData.isNonSolidHelper = true;
    endG.add(olive, boot);
    group.add(endG);
  });

  if (clampAnchors && clampAnchors.length > 0) {
    const cMat = clampMat ?? mat;
    const bandGeo = new THREE.TorusGeometry(radius * 1.45, Math.max(0.0016, radius * 0.42), 5, 10);
    const tabGeo = new THREE.BoxGeometry(radius * 1.5, radius * 3.2, Math.max(0.003, radius * 1.1));
    const screwGeo = new THREE.CylinderGeometry(radius * 0.48, radius * 0.48, Math.max(0.004, radius * 1.5), 6);
    screwGeo.rotateX(Math.PI / 2);
    const samples = 20;
    const samplePts = curve.getPoints(samples);
    const zAxis = new THREE.Vector3(0, 0, 1);

    for (const anchor of clampAnchors) {
      const aVec = new THREE.Vector3(anchor[0], anchor[1], anchor[2]);
      let bestIdx = 0;
      let bestDistSq = Infinity;
      for (let i = 0; i < samplePts.length; i++) {
        const dSq = samplePts[i].distanceToSquared(aVec);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
      const tangent = curve.getTangent(bestIdx / samples).normalize();
      const clampGroup = new THREE.Group();
      clampGroup.position.copy(aVec);
      clampGroup.quaternion.setFromUnitVectors(zAxis, tangent);

      const band = new THREE.Mesh(bandGeo, cMat);
      band.userData.isNonSolidHelper = true;
      const tab = new THREE.Mesh(tabGeo, cMat);
      tab.position.set(0, radius * 1.6, 0);
      tab.userData.isNonSolidHelper = true;
      const screw = new THREE.Mesh(screwGeo, mat);
      screw.position.set(0, radius * 2.25, 0);
      screw.userData.isNonSolidHelper = true;
      clampGroup.add(band, tab, screw);
      group.add(clampGroup);
    }
  }

  return group;
}

export function buildSprocketGeometry(radius: number, teeth: number, thickness: number): THREE.ExtrudeGeometry {
  const outerR = radius + 0.0035;
  const rootR = Math.max(0.012, radius - 0.004);
  const shape = new THREE.Shape();
  const steps = teeth * 2;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const r = i % 2 === 0 ? outerR : rootR;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  // Center bore + 5 weight-relief holes on larger sprockets
  const boreR = Math.max(0.008, radius * 0.24);
  const bore = new THREE.Path();
  bore.absarc(0, 0, boreR, 0, Math.PI * 2, true);
  shape.holes.push(bore);

  if (radius >= 0.075) {
    const holeCount = 5;
    const ringDist = radius * 0.58;
    const holeR = radius * 0.17;
    for (let i = 0; i < holeCount; i++) {
      const a = (i / holeCount) * Math.PI * 2;
      const hole = new THREE.Path();
      hole.absarc(Math.cos(a) * ringDist, Math.sin(a) * ringDist, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: 2,
  });
  geo.translate(0, 0, -thickness * 0.5);
  return geo;
}

/**
 * Toothed ISO 606 (12.70 mm pitch) front chainring & rear cog sprockets connected
 * by a continuous inner structural chain loop plus instanced roller chain link
 * plates and rollers aligned strictly on the chordal pitch circles.
 */
export function createRollerChainLoop(
  bbPos: Vec3Tuple,
  rearAxlePos: Vec3Tuple,
  ringR: number,
  cogR: number,
  z: number,
  mat: THREE.Material,
  linkMat: THREE.Material,
  opts?: {
    skipFrontSprocket?: boolean;
    skipRearSprocket?: boolean;
    animatedCtx?: BuildContext;
    frontTeeth?: number;
    rearTeeth?: number;
  }
): THREE.Group {
  const g = new THREE.Group();
  const [bx, by] = bbPos;
  const [rx, ry] = rearAxlePos;

  // Exact ISO 606 / ANSI #410 (12.70 mm) chordal pitch circle radii
  const isoPitch = 0.0127;
  const frontTeeth =
    opts?.frontTeeth ??
    Math.max(18, Math.min(54, Math.round(Math.PI / Math.asin(Math.min(0.95, isoPitch / (2 * Math.max(0.025, ringR)))))));
  const rearTeeth =
    opts?.rearTeeth ??
    Math.max(11, Math.min(28, Math.round(Math.PI / Math.asin(Math.min(0.95, isoPitch / (2 * Math.max(0.02, cogR)))))));
  const rFront = isoPitch / (2 * Math.sin(Math.PI / frontTeeth));
  const rRear = isoPitch / (2 * Math.sin(Math.PI / rearTeeth));

  if (!opts?.skipFrontSprocket) {
    const frontSprocket = new THREE.Mesh(buildSprocketGeometry(rFront, frontTeeth, 0.0028), mat);
    frontSprocket.position.set(bx, by, z);
    frontSprocket.castShadow = true;
    frontSprocket.userData.isNonSolidHelper = true;
    g.add(frontSprocket);
  }

  let rearSprocket: THREE.Mesh | null = null;
  if (!opts?.skipRearSprocket) {
    rearSprocket = new THREE.Mesh(buildSprocketGeometry(rRear, rearTeeth, 0.0028), mat);
    rearSprocket.position.set(rx, ry, z);
    rearSprocket.castShadow = true;
    rearSprocket.userData.isNonSolidHelper = true;
    g.add(rearSprocket);
  }

  // Tangent-wrapped closed chain path around front & rear chordal pitch circles
  const dx = bx - rx;
  const dy = by - ry;
  const dist = Math.hypot(dx, dy);
  const pathPts: THREE.Vector3[] = [];

  if (dist > Math.abs(rFront - rRear) + 0.01) {
    const baseAngle = Math.atan2(dy, dx);
    const alpha = Math.asin(Math.max(-0.98, Math.min(0.98, (rFront - rRear) / dist)));
    const topStart = baseAngle + Math.PI * 0.5 - alpha;
    const botStart = baseAngle - Math.PI * 0.5 + alpha;

    const frontArcSegs = 16;
    let a0 = botStart;
    let a1 = topStart;
    while (a1 < a0) a1 += Math.PI * 2;
    for (let i = 0; i <= frontArcSegs; i++) {
      const a = a0 + (a1 - a0) * (i / frontArcSegs);
      pathPts.push(new THREE.Vector3(bx + Math.cos(a) * rFront, by + Math.sin(a) * rFront, z));
    }

    const rearArcSegs = 12;
    let r0 = topStart;
    let r1 = botStart;
    while (r1 < r0) r1 += Math.PI * 2;
    for (let i = 0; i <= rearArcSegs; i++) {
      const a = r0 + (r1 - r0) * (i / rearArcSegs);
      pathPts.push(new THREE.Vector3(rx + Math.cos(a) * rRear, ry + Math.sin(a) * rRear, z));
    }
  } else {
    pathPts.push(
      new THREE.Vector3(bx, by + rFront, z),
      new THREE.Vector3(rx, ry + rRear, z),
      new THREE.Vector3(rx - rRear, ry, z),
      new THREE.Vector3(rx, ry - rRear, z),
      new THREE.Vector3(bx, by - rFront, z),
      new THREE.Vector3(bx + rFront, by, z)
    );
  }

  const curve = new THREE.CatmullRomCurve3(pathPts, true, 'centripetal', 0.15);

  // Continuous inner structural chain core loop (keeps audit connectivity intact)
  const coreTube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 32, 0.0022, 4, true),
    mat
  );
  coreTube.castShadow = true;
  g.add(coreTube);

  // Exact even integer ISO 12.70 mm roller link count
  const chainLen = curve.getLength();
  const linkCount = Math.max(24, Math.min(320, 2 * Math.round(chainLen / (2 * isoPitch))));

  const plateMat = linkMat.clone();
  plateMat.side = THREE.DoubleSide;
  const plateGeo = new THREE.PlaneGeometry(isoPitch * 0.94, 0.0098);
  const plateInst = new THREE.InstancedMesh(plateGeo, plateMat, linkCount * 2);
  plateInst.userData.isNonSolidHelper = true;

  const rollerGeo = new THREE.CylinderGeometry(0.00388, 0.00388, 0.0038, 4, 1, true);
  rollerGeo.rotateX(Math.PI / 2);
  const rollerInst = new THREE.InstancedMesh(rollerGeo, mat, linkCount);
  rollerInst.userData.isNonSolidHelper = true;

  const dummy = new THREE.Object3D();
  const pt = new THREE.Vector3();
  const tan = new THREE.Vector3();

  const updateChainLinks = (phaseU: number) => {
    let pIdx = 0;
    for (let i = 0; i < linkCount; i++) {
      const u = (((i / linkCount) + phaseU) % 1 + 1) % 1;
      curve.getPointAt(u, pt);
      curve.getTangentAt(u, tan);
      const angleZ = Math.atan2(tan.y, tan.x);
      const zOffset = i % 2 === 0 ? 0.0028 : 0.0041;

      dummy.position.set(pt.x, pt.y, z);
      dummy.rotation.set(0, 0, angleZ);
      dummy.updateMatrix();
      rollerInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(pt.x, pt.y, z + zOffset);
      dummy.updateMatrix();
      plateInst.setMatrixAt(pIdx++, dummy.matrix);

      dummy.position.set(pt.x, pt.y, z - zOffset);
      dummy.updateMatrix();
      plateInst.setMatrixAt(pIdx++, dummy.matrix);
    }
    plateInst.instanceMatrix.needsUpdate = true;
    rollerInst.instanceMatrix.needsUpdate = true;
  };

  updateChainLinks(0);
  plateInst.computeBoundingSphere();
  rollerInst.computeBoundingSphere();
  g.add(plateInst, rollerInst);

  // Sync live chain travel & rear sprocket rotation during Drive mode
  if (opts?.animatedCtx?.addAnimatedCallback) {
    let chainPhase = 0;
    opts.animatedCtx.addAnimatedCallback((dt, _elapsed, speedMph) => {
      if (speedMph <= 0.05) return;
      const wheelDeltaRad = -speedMph * 0.51 * dt;
      const linearTravel = wheelDeltaRad * rRear;
      chainPhase = (chainPhase - linearTravel / chainLen) % 1;
      updateChainLinks(chainPhase);
      if (rearSprocket) rearSprocket.rotation.z += wheelDeltaRad;
    });
  }

  return g;
}

/**
 * Laser-cut gusset / truss plate with beveled lightening hole cutouts, centered at z=0.
 */
export function createTrussPlateWithCutouts(
  outerPts: Array<[number, number]>,
  holes: Array<Array<[number, number]>>,
  depth: number,
  mat: THREE.Material
): THREE.Mesh {
  const shape = new THREE.Shape();
  outerPts.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  for (const holePts of holes) {
    if (holePts.length < 3) continue;
    const hole = new THREE.Path();
    holePts.forEach(([x, y], idx) => {
      if (idx === 0) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    });
    hole.closePath();
    shape.holes.push(hole);
  }

  const bevelSize = Math.min(0.0025, depth * 0.22);
  const innerDepth = Math.max(0.002, depth - bevelSize * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevelSize > 0.0004,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
    curveSegments: 12,
  });
  geo.translate(0, 0, -innerDepth * 0.5);

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
