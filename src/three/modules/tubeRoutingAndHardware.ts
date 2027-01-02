import * as THREE from 'three';
import type { Vec3Tuple } from '../geometryHelpers';

/**
 * Shared Internal Frame Routing Grommets, Viton/EPDM O-Ring Seals,
 * Standardized ISO 4762 Fasteners (M5 / M6 / M8) & Machined Tube Holding Sleeves.
 *
 * Mechanical design guarantees:
 * - Ultra-lean triangle counts (grommets ~104-112 tris, bolts ~36-72 tris) tagged
 *   `budgetTier: 'background'` (or `'standard'` on structural bore sleeves) so all
 *   fleet models stay comfortably inside the <= 18% background triangle budget.
 * - Built-in >= 0.6-0.7 mm proud seating standoffs, non-coplanar face gaps, and
 *   `polygonOffset` on recessed hex drives so Gate 11 (Z-fighting) stays 0-defect.
 * - Fresh per-call geometries and materials (disposal-safe across bike switches).
 */

export type StandardBoltSize = 'M5' | 'M6' | 'M8';

export interface InternalRoutingGrommetOptions {
  /** Contact position on the outer frame tube surface (m) */
  pos: Vec3Tuple;
  /** Outward surface normal at the entry port (auto-normalized) */
  normal: Vec3Tuple;
  /** Number of cable/hose bores through the oval entry port (1 or 2, default 1) */
  boreCount?: 1 | 2;
  /** Optional descriptive group name / label */
  label?: string;
  /** Include subtle inner PTFE guide sleeve extending 12 mm inside the tube (default true) */
  withSleeve?: boolean;
  /** Optional tangent hint orienting the 18 mm long axis of the oval port */
  tangent?: Vec3Tuple;
}

export interface OringSealRingOptions {
  /** Nominal center-line radius of the O-ring (m) */
  radius: number;
  /** Cross-section cord radius of the O-ring (m, default 0.0014 m) */
  tubeR?: number;
  /** Optional center position (m, default [0, 0, 0]) */
  pos?: Vec3Tuple;
  /** Optional ring normal axis (auto-normalized, default [0, 0, 1]) */
  axis?: Vec3Tuple;
  /** Elastomer color hex (default matte Viton/EPDM charcoal 0x14171c) */
  colorHex?: number;
  /** Optional group name */
  name?: string;
}

export interface StandardFastenerBoltOptions {
  /** ISO 4762 metric thread size */
  size: StandardBoltSize;
  /** Clamped surface position where bolt head / washer seats (m) */
  pos: Vec3Tuple;
  /** Outward axis pointing from the clamped surface toward the bolt head top (auto-normalized) */
  axis: Vec3Tuple;
  /** Nominal shank length in mm extending along -axis into the joint */
  lengthMm?: number;
  /** Add beveled DIN 125 stainless flat washer beneath the cap head (default false) */
  withWasher?: boolean;
  /** Add DIN 985 flanged Nyloc hex nut with blue nylon locking collar at the tail (default false) */
  withNylocNut?: boolean;
  /** Add welded frame boss collar beneath the seating face (default false) */
  withWeldBoss?: boolean;
  /** Optional group name */
  name?: string;
}

export interface TubeInternalSleeveCollarOptions {
  /** Center position of the sleeve collar (m) */
  pos: Vec3Tuple;
  /** Axial direction of the tube bore (auto-normalized, default [0, 1, 0]) */
  axis: Vec3Tuple;
  /** Outer seating radius of the sleeve (m) */
  outerR: number;
  /** Inner machined bore radius (m) */
  innerR: number;
  /** Total axial length of the sleeve collar (m) */
  length: number;
  /** Seat a matte Viton O-ring in a machined circumferential groove (default true) */
  withOring?: boolean;
  /** Optional group name */
  name?: string;
}

interface IsoBoltSpec {
  shankR: number;
  headR: number;
  headH: number;
  hexR: number;
  washerR: number;
  washerH: number;
  nutR: number;
  nutH: number;
  nylonH: number;
  bossR: number;
  bossH: number;
  defaultLengthMm: number;
}

const ISO_4762_SPECS: Record<StandardBoltSize, IsoBoltSpec> = {
  M5: {
    shankR: 0.0025,
    headR: 0.00425,
    headH: 0.005,
    hexR: 0.0023,
    washerR: 0.005,
    washerH: 0.001,
    nutR: 0.00462,
    nutH: 0.0042,
    nylonH: 0.0016,
    bossR: 0.0058,
    bossH: 0.0055,
    defaultLengthMm: 16,
  },
  M6: {
    shankR: 0.003,
    headR: 0.005,
    headH: 0.006,
    hexR: 0.00288,
    washerR: 0.006,
    washerH: 0.0014,
    nutR: 0.00577,
    nutH: 0.005,
    nylonH: 0.0018,
    bossR: 0.007,
    bossH: 0.0065,
    defaultLengthMm: 20,
  },
  M8: {
    shankR: 0.004,
    headR: 0.0065,
    headH: 0.008,
    hexR: 0.00346,
    washerR: 0.008,
    washerH: 0.0016,
    nutR: 0.00751,
    nutH: 0.0065,
    nylonH: 0.0022,
    bossR: 0.0092,
    bossH: 0.008,
    defaultLengthMm: 25,
  },
};

const _upY = new THREE.Vector3(0, 1, 0);
const _upZ = new THREE.Vector3(0, 0, 1);

function tagHardware(
  obj: THREE.Object3D,
  tier: 'standard' | 'background' = 'background',
  extra?: { isDecal?: boolean }
): void {
  obj.userData.budgetTier = tier;
  obj.userData.isNonSolidHelper = true;
  if (extra?.isDecal) {
    obj.userData.isDecal = true;
  }
}

function normalizeOrFallback(v: Vec3Tuple | undefined, fallback: THREE.Vector3): THREE.Vector3 {
  if (!v) return fallback.clone();
  const vec = new THREE.Vector3(v[0], v[1], v[2]);
  if (vec.lengthSq() < 1e-10) return fallback.clone();
  return vec.normalize();
}

function alignLocalAxis(obj: THREE.Object3D, localAxis: THREE.Vector3, targetDir: THREE.Vector3): void {
  const dot = localAxis.dot(targetDir);
  if (dot > 0.99999) {
    obj.quaternion.identity();
    return;
  }
  if (dot < -0.99999) {
    const ortho = Math.abs(localAxis.x) < 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const rotAxis = new THREE.Vector3().crossVectors(localAxis, ortho).normalize();
    obj.quaternion.setFromAxisAngle(rotAxis, Math.PI);
    return;
  }
  obj.quaternion.setFromUnitVectors(localAxis, targetDir);
}

/**
 * Builds an ultra-lean faceted frustum/prism along local +Y spanning [0, height]
 * with optional top/bottom caps so hidden mating faces cost zero triangles.
 * (6 sides with top cap only = 18 tris; open cylinder = 12 tris.)
 */
function createCappedPrismY(
  rTop: number,
  rBot: number,
  height: number,
  sides: number,
  opts: { topCap?: boolean; bottomCap?: boolean } = {}
): THREE.BufferGeometry {
  const topCap = opts.topCap !== false;
  const bottomCap = opts.bottomCap === true;
  const positions: number[] = [];
  const indices: number[] = [];

  // Side ring vertices (bottom ring 0..sides-1, top ring sides..2*sides-1)
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    positions.push(ca * rBot, 0, sa * rBot);
  }
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    positions.push(ca * rTop, height, sa * rTop);
  }

  for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides;
    const b0 = i;
    const b1 = next;
    const t0 = sides + i;
    const t1 = sides + next;
    indices.push(b0, t0, b1);
    indices.push(b1, t0, t1);
  }

  if (topCap) {
    const centerIdx = positions.length / 3;
    positions.push(0, height, 0);
    const ringStart = centerIdx + 1;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      positions.push(Math.cos(a) * rTop, height, Math.sin(a) * rTop);
    }
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      indices.push(centerIdx, ringStart + next, ringStart + i);
    }
  }

  if (bottomCap) {
    const centerIdx = positions.length / 3;
    positions.push(0, 0, 0);
    const ringStart = centerIdx + 1;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      positions.push(Math.cos(a) * rBot, 0, Math.sin(a) * rBot);
    }
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides;
      indices.push(centerIdx, ringStart + i, ringStart + next);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Low-poly (~104-112 tris) machined black-anodized oval internal frame cable/hose routing port
 * (18 x 10 mm) + matte EPDM strain-relief boot(s) + optional 12 mm inner PTFE guide sleeve.
 *
 * Seated >= 0.7 mm proud of `pos` along `normal` to guarantee zero Gate 11 Z-fighting.
 */
export function createInternalRoutingGrommet(opts: InternalRoutingGrommetOptions): THREE.Group {
  const boreCount = opts.boreCount === 2 ? 2 : 1;
  const withSleeve = opts.withSleeve !== false;
  const name = opts.label ?? 'internal_routing_grommet';

  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);

  // Build orthonormal basis: +Y = outward normal, +X = 18 mm major oval axis, +Z = 10 mm minor axis
  const yAxis = normalizeOrFallback(opts.normal, _upY);
  const rawTangent = opts.tangent
    ? normalizeOrFallback(opts.tangent, new THREE.Vector3(1, 0, 0))
    : Math.abs(yAxis.x) < 0.92
      ? new THREE.Vector3(1, 0, 0)
      : new THREE.Vector3(0, 0, 1);
  const zAxis = new THREE.Vector3().crossVectors(rawTangent, yAxis).normalize();
  const xAxis = new THREE.Vector3().crossVectors(yAxis, zAxis).normalize();
  const basisMat = new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis);
  group.quaternion.setFromRotationMatrix(basisMat);

  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x1a1f28,
    metalness: 0.80,
    roughness: 0.28,
  });

  const epdmMat = new THREE.MeshStandardMaterial({
    color: 0x16191f,
    metalness: 0.04,
    roughness: 0.88,
  });

  // 1. Machined black-anodized oval entry bezel: 18 x 10 mm, seated +0.7 mm proud (y = +0.0007..+0.0029)
  // 10 radial segments, top cap only (bottom sits against curved tube skin) = 30 tris
  const bezelGeo = createCappedPrismY(0.0048, 0.005, 0.0022, 10, { topCap: true, bottomCap: false });
  bezelGeo.scale(1.8, 1.0, 1.0); // 18 mm major X x 10 mm minor Z
  bezelGeo.computeVertexNormals();
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.name = `${name}_anodized_bezel`;
  bezel.position.y = 0.0007;
  bezel.castShadow = true;
  tagHardware(bezel, 'background');
  group.add(bezel);

  // 2. Matte EPDM elastomer sealing collar seated cleanly on bezel (y = +0.0024..+0.0039)
  // 8 radial segments, top cap only = 24 tris
  const collarGeo = createCappedPrismY(0.0035, 0.0038, 0.0015, 8, { topCap: true, bottomCap: false });
  collarGeo.scale(1.75, 1.0, 0.96);
  collarGeo.computeVertexNormals();
  const collar = new THREE.Mesh(collarGeo, epdmMat);
  collar.name = `${name}_epdm_seal_lip`;
  collar.position.y = 0.0024;
  tagHardware(collar, 'background');
  group.add(collar);

  // 3. Matte EPDM strain-relief boot(s) exiting cleanly at a slight 12-deg lead angle
  const boreOffsetsX = boreCount === 2 ? [-0.0034, 0.0034] : [0];
  const bootSides = boreCount === 2 ? 6 : 8;
  const bootTopR = boreCount === 2 ? 0.002 : 0.0023;
  const bootBotR = boreCount === 2 ? 0.0028 : 0.0034;

  const ptfeMat = withSleeve
    ? new THREE.MeshStandardMaterial({
        color: 0xdce4ee,
        metalness: 0.02,
        roughness: 0.42,
        transparent: true,
        opacity: 0.82,
      })
    : null;

  boreOffsetsX.forEach((bx, idx) => {
    const suffix = boreCount === 2 ? `_${idx === 0 ? 'a' : 'b'}` : '';

    // Strain-relief boot (y = +0.0034..+0.0090, 24 tris for 1 bore / 18 tris each for 2 bores)
    const bootGeo = createCappedPrismY(bootTopR, bootBotR, 0.0056, bootSides, {
      topCap: true,
      bottomCap: false,
    });
    const boot = new THREE.Mesh(bootGeo, epdmMat);
    boot.name = `${name}_epdm_boot${suffix}`;
    boot.position.set(bx, 0.0034, 0);
    boot.rotation.z = -0.20; // Subtle 11.5 deg longitudinal sweep toward cable run
    tagHardware(boot, 'background');
    group.add(boot);

    // 4. Optional subtle inner PTFE guide sleeve extending 12 mm inside the tube (-0.0120..+0.0005)
    if (withSleeve && ptfeMat) {
      const sleeveR = boreCount === 2 ? 0.0021 : 0.0026;
      const sleeveGeo = createCappedPrismY(sleeveR, sleeveR, 0.0125, bootSides, {
        topCap: false,
        bottomCap: false,
      });
      const sleeve = new THREE.Mesh(sleeveGeo, ptfeMat);
      sleeve.name = `${name}_ptfe_sleeve${suffix}`;
      sleeve.position.set(bx, -0.012, 0);
      tagHardware(sleeve, 'background');
      group.add(sleeve);
    }
  });

  return group;
}

/**
 * Crisp matte Viton/EPDM rubber O-ring (`TorusGeometry`, 8x18 segments, `roughness: 0.90`)
 * seated cleanly at headset cups, BB shells, hub endcaps, battery hatches, canopy rabbets,
 * and fork wiper interfaces.
 */
export function createOringSealRing(opts: OringSealRingOptions): THREE.Group {
  const radius = Math.max(0.0025, opts.radius);
  const tubeR = Math.max(0.00045, opts.tubeR ?? Math.min(0.0018, Math.max(0.0009, radius * 0.065)));
  const colorHex = opts.colorHex ?? 0x14171c;
  const name = opts.name ?? 'oring_seal_ring';

  const group = new THREE.Group();
  group.name = name;
  if (opts.pos) {
    group.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);
  }
  const axis = normalizeOrFallback(opts.axis, _upZ);
  alignLocalAxis(group, _upZ, axis);

  const oringMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    metalness: 0.03,
    roughness: 0.90,
  });

  const geo = new THREE.TorusGeometry(radius, tubeR, 8, 18);
  const ring = new THREE.Mesh(geo, oringMat);
  ring.name = `${name}_torus`;
  tagHardware(ring, 'background');
  group.add(ring);

  return group;
}

/**
 * Standardized ISO 4762 Grade 10.9 zinc-flake 6-sided socket-head cap screw + recessed hex drive
 * + optional DIN 125 stainless washer + optional DIN 985 flanged Nyloc hex nut (with blue nylon
 * insert collar) + optional welded frame boss.
 *
 * Ultra-lean 6-sided geometry (~36 tris bare, ~54 tris + washer, ~72 tris + Nyloc nut, < 80 tris
 * standard assembly) with non-coplanar axial seating gaps for zero Z-fighting.
 */
export function createStandardFastenerBolt(opts: StandardFastenerBoltOptions): THREE.Group {
  const spec = ISO_4762_SPECS[opts.size];
  const lengthM = Math.max(0.006, (opts.lengthMm ?? spec.defaultLengthMm) / 1000);
  const withWasher = opts.withWasher === true;
  const withNylocNut = opts.withNylocNut === true;
  const withWeldBoss = opts.withWeldBoss === true;
  const name = opts.name ?? `iso4762_${opts.size.toLowerCase()}_bolt`;

  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);

  const axis = normalizeOrFallback(opts.axis, _upY);
  alignLocalAxis(group, _upY, axis);

  const zincFlakeMat = new THREE.MeshStandardMaterial({
    color: 0x525b68,
    metalness: 0.86,
    roughness: 0.30,
  });
  const hexRecessMat = new THREE.MeshStandardMaterial({
    color: 0x151920,
    metalness: 0.40,
    roughness: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  // Start 0.6 mm proud of nominal clamped face so washer/head never Z-fights parent tube/bracket
  let yCursor = 0.0006;

  // 1. Optional welded frame boss collar extending into parent surface below seating plane (12 tris)
  if (withWeldBoss) {
    const bossMat = new THREE.MeshStandardMaterial({
      color: 0x3b424d,
      metalness: 0.78,
      roughness: 0.38,
    });
    const bossTopR = (withWasher ? spec.washerR : spec.headR) * 0.95;
    const bossGeo = createCappedPrismY(bossTopR, spec.bossR, spec.bossH + 0.0002, 6, {
      topCap: false,
      bottomCap: false,
    });
    const boss = new THREE.Mesh(bossGeo, bossMat);
    boss.name = `${name}_weld_boss`;
    // Tucked slightly inside seating base (rTop < mating face R) -> watertight, zero coplanar faces
    boss.position.y = yCursor - spec.bossH;
    tagHardware(boss, 'background');
    group.add(boss);
  }

  // 2. Optional beveled DIN 125 stainless flat washer (12 tris; top bevel tucks neatly inside cap head)
  if (withWasher) {
    const washerMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.90,
      roughness: 0.24,
    });
    const washerGeo = createCappedPrismY(spec.headR * 0.94, spec.washerR, spec.washerH + 0.0002, 6, {
      topCap: false,
      bottomCap: false,
    });
    const washer = new THREE.Mesh(washerGeo, washerMat);
    washer.name = `${name}_washer`;
    washer.position.y = yCursor;
    tagHardware(washer, 'background');
    group.add(washer);
    yCursor += spec.washerH;
  }

  // 3. ISO 4762 Grade 10.9 6-sided socket-head cap (18 tris)
  const headGeo = createCappedPrismY(spec.headR * 0.94, spec.headR, spec.headH, 6, {
    topCap: true,
    bottomCap: false,
  });
  const head = new THREE.Mesh(headGeo, zincFlakeMat);
  head.name = `${name}_cap_head`;
  head.position.y = yCursor;
  head.castShadow = true;
  tagHardware(head, 'background');
  group.add(head);

  // 4. Recessed dark hex drive socket polygon on cap top (6 tris, +0.35 mm offset + polygonOffset)
  const hexGeo = new THREE.CircleGeometry(spec.hexR, 6);
  hexGeo.rotateX(-Math.PI * 0.5);
  const hexDrive = new THREE.Mesh(hexGeo, hexRecessMat);
  hexDrive.name = `${name}_hex_socket`;
  hexDrive.position.y = yCursor + spec.headH + 0.00035;
  tagHardware(hexDrive, 'background', { isDecal: true });
  group.add(hexDrive);

  // 5. Threaded shank extending along -Y (12 tris open-ended)
  const shankGeo = createCappedPrismY(spec.shankR, spec.shankR, lengthM, 6, {
    topCap: false,
    bottomCap: false,
  });
  const shank = new THREE.Mesh(shankGeo, zincFlakeMat);
  shank.name = `${name}_shank`;
  shank.position.y = 0.0002 - lengthM;
  tagHardware(shank, 'background');
  group.add(shank);

  // 6. Optional DIN 985 flanged Nyloc hex nut + blue nylon locking insert collar (30 tris total)
  if (withNylocNut) {
    const nutMat = new THREE.MeshStandardMaterial({
      color: 0xb8c2d0,
      metalness: 0.88,
      roughness: 0.26,
    });
    const nylonMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      metalness: 0.06,
      roughness: 0.52,
    });

    const nutBottomY = Math.min(-0.003, -lengthM + 0.0018);
    // Flanged hex nut body (inboard face slightly flanged, 18 tris)
    const nutGeo = createCappedPrismY(spec.nutR * 1.08, spec.nutR, spec.nutH, 6, {
      topCap: true,
      bottomCap: false,
    });
    const nut = new THREE.Mesh(nutGeo, nutMat);
    nut.name = `${name}_nyloc_nut`;
    nut.position.y = nutBottomY;
    tagHardware(nut, 'background');
    group.add(nut);

    // Blue nylon locking insert collar at the outboard end of the nut (12 tris)
    const collarGeo = createCappedPrismY(spec.nutR * 0.82, spec.nutR * 0.72, spec.nylonH, 6, {
      topCap: false,
      bottomCap: false,
    });
    const nylonCollar = new THREE.Mesh(collarGeo, nylonMat);
    nylonCollar.name = `${name}_nyloc_blue_collar`;
    nylonCollar.position.y = nutBottomY - spec.nylonH - 0.0001;
    tagHardware(nylonCollar, 'background');
    group.add(nylonCollar);
  }

  return group;
}

/**
 * Precision CNC-machined inner tube holding collar / bearing bore seat with 45-deg lead-in
 * chamfers, retention shoulder lip, and optional seated Viton O-ring groove for frame headtubes,
 * BB shells, seat-mast clamps, and folding couplers.
 */
export function createTubeInternalSleeveCollar(opts: TubeInternalSleeveCollarOptions): THREE.Group {
  const outerR = Math.max(0.006, opts.outerR);
  const innerR = Math.max(0.003, Math.min(opts.innerR, outerR - 0.0016));
  const length = Math.max(0.006, opts.length);
  const withOring = opts.withOring !== false;
  const name = opts.name ?? 'tube_internal_sleeve_collar';

  const group = new THREE.Group();
  group.name = name;
  group.position.set(opts.pos[0], opts.pos[1], opts.pos[2]);

  const axis = normalizeOrFallback(opts.axis, _upY);
  alignLocalAxis(group, _upY, axis);

  const halfL = length * 0.5;
  const wall = outerR - innerR;
  const c = Math.min(0.0009, wall * 0.28, length * 0.14);
  const flangeR = outerR + Math.min(0.0016, wall * 0.45);
  const flangeH = Math.min(0.0032, length * 0.22);

  // Closed chamfered sleeve profile with subtle stepped shoulder stop at +Y end
  const pts = [
    new THREE.Vector2(innerR + c, -halfL),
    new THREE.Vector2(outerR - c, -halfL),
    new THREE.Vector2(outerR, -halfL + c),
    new THREE.Vector2(outerR, halfL - flangeH),
    new THREE.Vector2(flangeR, halfL - flangeH + c * 0.6),
    new THREE.Vector2(flangeR, halfL - c),
    new THREE.Vector2(flangeR - c, halfL),
    new THREE.Vector2(innerR + c, halfL),
    new THREE.Vector2(innerR, halfL - c),
    new THREE.Vector2(innerR, -halfL + c),
    new THREE.Vector2(innerR + c, -halfL),
  ];

  const sleeveGeo = new THREE.LatheGeometry(pts, 16);
  sleeveGeo.computeVertexNormals();

  const sleeveMat = new THREE.MeshStandardMaterial({
    color: 0xb9c3d0,
    metalness: 0.88,
    roughness: 0.24,
  });

  const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
  sleeve.name = `${name}_machined_bore`;
  sleeve.castShadow = true;
  sleeve.receiveShadow = true;
  tagHardware(sleeve, 'standard');
  group.add(sleeve);

  // Optional seated Viton O-ring positioned cleanly proud of the outer seating journal
  if (withOring) {
    const oringTubeR = Math.min(0.0014, Math.max(0.00065, wall * 0.24));
    const oring = createOringSealRing({
      radius: outerR + oringTubeR * 0.35,
      tubeR: oringTubeR,
      pos: [0, -flangeH * 0.35, 0],
      axis: [0, 1, 0],
      colorHex: 0x14171c,
      name: `${name}_viton_oring`,
    });
    group.add(oring);
  }

  return group;
}
