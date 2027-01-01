import * as THREE from 'three';
import {
  generateInstanceMatrices,
  type InstanceBatchBuffers,
} from '../wasm/wasmBridge';
import type { Vec3Tuple } from './geometryHelpers';

export interface FastenerTransform {
  pos: Vec3Tuple;
  dir: Vec3Tuple;
}

export interface InstancedTreadOptions {
  outerR: number;
  halfWidth: number;
  rowCount?: number;
  lugHeight?: number;
  lugWidth?: number;
  lugDepth?: number;
  style?: 'knobby' | 'mx_knobby' | 'street';
  seed?: number;
}

export interface InstancedCoolingFinsOptions {
  center?: Vec3Tuple;
  innerRadius: number;
  outerRadius: number;
  finCount: number;
  finThickness?: number;
  finHeight?: number;
  axis?: 'x' | 'y' | 'z';
  mode?: 'radial' | 'linear';
  span?: number;
  seed?: number;
}

const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _pos = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _scale = new THREE.Vector3(1, 1, 1);

function deterministicWearShade(index: number, minShade = 0.9, maxShade = 1.04): number {
  const hash = Math.sin(index * 12.9898 + 78.233) * 43758.5453;
  const frac = hash - Math.floor(hash);
  return minShade + frac * (maxShade - minShade);
}

/**
 * Hydrates a single-draw-call `THREE.InstancedMesh` from a packed WASM `InstanceBatchBuffers`
 * (16 floats/instance column-major matrices + 3 floats/instance linear RGB wear/tint colors).
 */
function buildInstancedFromBatch(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  batch: InstanceBatchBuffers,
  castShadow = true,
  receiveShadow = true
): THREE.InstancedMesh {
  const count = Math.max(0, Math.min(batch.count, Math.floor(batch.matrices.length / 16)));
  const inst = new THREE.InstancedMesh(geometry, material, Math.max(1, count));
  inst.count = count;
  inst.castShadow = castShadow;
  inst.receiveShadow = receiveShadow;
  inst.userData.isNonSolidHelper = true;

  const hasColors = batch.colors.length >= count * 3;
  for (let i = 0; i < count; i++) {
    _mat4.fromArray(batch.matrices, i * 16);
    inst.setMatrixAt(i, _mat4);
    if (hasColors) {
      _color.setRGB(batch.colors[i * 3], batch.colors[i * 3 + 1], batch.colors[i * 3 + 2]);
    } else {
      const s = deterministicWearShade(i);
      _color.setRGB(s, s, s);
    }
    inst.setColorAt(i, _color);
  }

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Builds a lean 10-segment beveled hex-socket SHCS (Socket Head Cap Screw) LatheGeometry:
 * flanged seat washer -> vertical knurled barrel -> 45 deg top chamfer -> recessed socket cup.
 */
function buildBeveledShcsGeometry(radius: number, headHeight: number): THREE.LatheGeometry {
  const rFlange = radius * 1.14;
  const rBody = radius;
  const rChamfer = radius * 0.84;
  const rSocket = radius * 0.52;
  const hFlange = headHeight * 0.16;
  const hChamfer = headHeight * 0.84;
  const hSocketBot = headHeight * 0.44;

  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.0001, 0),
    new THREE.Vector2(rFlange, 0),
    new THREE.Vector2(rFlange, hFlange),
    new THREE.Vector2(rBody, hFlange),
    new THREE.Vector2(rBody, hChamfer),
    new THREE.Vector2(rChamfer, headHeight),
    new THREE.Vector2(rSocket, headHeight),
    new THREE.Vector2(rSocket * 0.94, hSocketBot),
    new THREE.Vector2(0.0001, hSocketBot),
  ];
  const geo = new THREE.LatheGeometry(profile, 10);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Single-draw-call beveled hex-socket SHCS fastener batch with per-instance metallic wear tinting.
 */
export function createInstancedFastenerBatch(
  transforms: FastenerTransform[],
  radius: number,
  headHeight: number,
  mat: THREE.Material
): THREE.InstancedMesh {
  const geo = buildBeveledShcsGeometry(radius, headHeight);
  const count = transforms.length;
  const inst = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
  inst.count = count;
  inst.castShadow = false;
  inst.receiveShadow = true;
  inst.userData.isNonSolidHelper = true;

  for (let i = 0; i < count; i++) {
    const { pos, dir } = transforms[i];
    _pos.set(pos[0], pos[1], pos[2]);
    _dir.set(dir[0], dir[1], dir[2]);
    if (_dir.lengthSq() < 1e-8) _dir.set(0, 1, 0);
    else _dir.normalize();
    _quat.setFromUnitVectors(_up, _dir);
    _mat4.compose(_pos, _quat, _scale);
    inst.setMatrixAt(i, _mat4);

    // Subtle machined-bolt brightness/patina variation per fastener
    const shade = deterministicWearShade(i, 0.9, 1.04);
    _color.setRGB(shade, shade, Math.min(1.06, shade * 1.01));
    inst.setColorAt(i, _color);
  }

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Builds a lean chamfered tread-lug prism (beveled crown & flared root) for tire instancing.
 */
function buildChamferedLugGeometry(
  lugHeight: number,
  lugWidth: number,
  lugDepth: number
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const hh = lugHeight * 0.5;
  const hw = lugWidth * 0.5;
  const topW = hw * 0.78;
  shape.moveTo(-hh, -hw);
  shape.lineTo(hh, -topW);
  shape.lineTo(hh, topW);
  shape.lineTo(-hh, hw);
  shape.closePath();

  const bevel = Math.min(0.0012, lugHeight * 0.14, lugDepth * 0.08);
  const innerD = Math.max(0.002, lugDepth - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 1,
  });
  geo.translate(0, 0, -innerD * 0.5);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Single-draw-call WASM-generated chamfered tire tread lug batch (`tire_lugs`).
 */
export function createInstancedTreadBatch(
  opts: InstancedTreadOptions,
  mat: THREE.Material
): THREE.InstancedMesh {
  const style = opts.style ?? 'knobby';
  const styleCode = style === 'mx_knobby' ? 2 : style === 'street' ? 0 : 1;
  const rowCount = opts.rowCount ?? (style === 'mx_knobby' ? 32 : style === 'street' ? 32 : 28);
  const lugHeight = opts.lugHeight ?? (style === 'mx_knobby' ? 0.009 : style === 'street' ? 0.003 : 0.008);
  const lugWidth = opts.lugWidth ?? (style === 'mx_knobby' ? 0.022 : style === 'street' ? 0.007 : 0.02);
  const lugDepth = opts.lugDepth ?? opts.halfWidth * (style === 'street' ? 0.42 : 0.48);

  const batch = generateInstanceMatrices('tire_lugs', {
    outerR: opts.outerR,
    radius: opts.outerR,
    halfWidth: opts.halfWidth,
    rowCount,
    count: rowCount,
    lugHeight,
    lugWidth,
    lugDepth,
    style: styleCode,
    seed: opts.seed ?? 17,
  });

  const geo = buildChamferedLugGeometry(lugHeight, lugWidth, lugDepth);
  if (batch.count > 0) {
    return buildInstancedFromBatch(geo, mat, batch, true, true);
  }

  // Geometric safety fallback if generator returned 0 instances
  const total = rowCount * 3;
  const inst = new THREE.InstancedMesh(geo, mat, total);
  inst.castShadow = true;
  inst.receiveShadow = true;
  inst.userData.isNonSolidHelper = true;
  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'ZYX';
  let idx = 0;
  const rCenter = opts.outerR - lugHeight * 0.5;
  const rShoulder = opts.outerR - lugHeight * 1.15;
  const zShoulder = opts.halfWidth * 0.54;
  for (let i = 0; i < rowCount; i++) {
    const a = (i / rowCount) * Math.PI * 2;
    const aOff = (0.5 / rowCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * rCenter, Math.sin(a) * rCenter, (i % 2 === 0 ? 1 : -1) * opts.halfWidth * 0.08);
    dummy.rotation.set(0, 0, a);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(idx, dummy.matrix);
    const c0 = deterministicWearShade(idx, 0.88, 1.02);
    _color.setRGB(c0, c0, c0);
    inst.setColorAt(idx++, _color);

    for (const side of [-1, 1]) {
      const as = a + side * aOff * 0.5;
      dummy.position.set(Math.cos(as) * rShoulder, Math.sin(as) * rShoulder, side * zShoulder);
      dummy.rotation.set(side * 0.14, -side * 0.22, as);
      dummy.scale.set(0.95, 0.96, 0.86);
      dummy.updateMatrix();
      inst.setMatrixAt(idx, dummy.matrix);
      const cs = deterministicWearShade(idx, 0.88, 1.02);
      _color.setRGB(cs, cs, cs);
      inst.setColorAt(idx++, _color);
    }
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Single-draw-call WASM-generated TIG weld-bead dime-stack ring along a tube miter or seam (`weld_beads`).
 */
export function createInstancedWeldBeads(
  pStart: Vec3Tuple,
  pEnd: Vec3Tuple,
  tubeRadius: number,
  mat: THREE.Material,
  beadCount?: number
): THREE.InstancedMesh {
  const dx = pEnd[0] - pStart[0];
  const dy = pEnd[1] - pStart[1];
  const dz = pEnd[2] - pStart[2];
  const span = Math.hypot(dx, dy, dz);
  const count = beadCount ?? Math.max(12, Math.min(36, Math.round((2 * Math.PI * tubeRadius) / 0.0045)));
  const beadR = Math.max(0.0018, Math.min(0.0042, tubeRadius * 0.14));

  const batch = generateInstanceMatrices('weld_beads', {
    x0: pStart[0],
    y0: pStart[1],
    z0: pStart[2],
    x1: pEnd[0],
    y1: pEnd[1],
    z1: pEnd[2],
    radius: tubeRadius,
    tubeRadius,
    beadRadius: beadR,
    count,
    span,
  });

  // Slightly flattened dime-shaped TIG puddle bead geometry (8x6 sphere scaled along local weld normal)
  const geo = new THREE.SphereGeometry(beadR, 8, 6);
  geo.scale(1.18, 0.65, 1.0);

  if (batch.count > 0) {
    return buildInstancedFromBatch(geo, mat, batch, false, true);
  }

  // Deterministic circumferential TIG weld-collar fallback centered at pStart aligned to (pEnd - pStart)
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.castShadow = false;
  inst.receiveShadow = true;
  inst.userData.isNonSolidHelper = true;

  const axis = new THREE.Vector3(dx, dy, dz);
  if (axis.lengthSq() < 1e-8) axis.set(0, 1, 0);
  else axis.normalize();
  const ref = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  const tangentU = new THREE.Vector3().crossVectors(axis, ref).normalize();
  const tangentV = new THREE.Vector3().crossVectors(axis, tangentU).normalize();
  const origin = new THREE.Vector3(pStart[0], pStart[1], pStart[2]);

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    _pos
      .copy(origin)
      .addScaledVector(tangentU, ca * tubeRadius)
      .addScaledVector(tangentV, sa * tubeRadius);
    _dir
      .set(0, 0, 0)
      .addScaledVector(tangentU, -sa)
      .addScaledVector(tangentV, ca)
      .addScaledVector(axis, 0.25)
      .normalize();
    _quat.setFromUnitVectors(_up, _dir);
    _mat4.compose(_pos, _quat, _scale);
    inst.setMatrixAt(i, _mat4);

    // Subtle iridescent straw/blue HAZ (heat-affected zone) tint variation
    const s = deterministicWearShade(i, 0.92, 1.04);
    _color.setRGB(s, s * 0.985, s * 0.96);
    inst.setColorAt(i, _color);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}

/**
 * Single-draw-call WASM-generated radial or linear heatsink cooling fins (`radial_fins`).
 */
export function createInstancedCoolingFins(
  opts: InstancedCoolingFinsOptions,
  mat: THREE.Material
): THREE.InstancedMesh {
  const center: Vec3Tuple = opts.center ?? [0, 0, 0];
  const finCount = Math.max(2, Math.floor(opts.finCount));
  const radialDepth = Math.max(0.004, opts.outerRadius - opts.innerRadius);
  const finThickness = opts.finThickness ?? 0.0028;
  const finHeight = opts.finHeight ?? 0.028;
  const mode = opts.mode ?? 'radial';
  const axisCode = opts.axis === 'x' ? 0 : opts.axis === 'y' ? 1 : 2;
  const span = opts.span ?? finCount * finThickness * 3.2;

  const batch = generateInstanceMatrices('radial_fins', {
    cx: center[0],
    cy: center[1],
    cz: center[2],
    innerRadius: opts.innerRadius,
    outerRadius: opts.outerRadius,
    finCount,
    count: finCount,
    finThickness,
    finHeight,
    axis: axisCode,
    mode: mode === 'linear' ? 1 : 0,
    span,
    seed: opts.seed ?? 23,
  });

  // Tapered beveled aluminum heatsink fin blade
  const geo = new THREE.BoxGeometry(radialDepth, finThickness, finHeight);
  if (batch.count > 0) {
    return buildInstancedFromBatch(geo, mat, batch, true, true);
  }

  // Deterministic radial / linear heatsink fin fallback
  const inst = new THREE.InstancedMesh(geo, mat, finCount);
  inst.castShadow = true;
  inst.receiveShadow = true;
  inst.userData.isNonSolidHelper = true;
  const dummy = new THREE.Object3D();
  const rMid = (opts.innerRadius + opts.outerRadius) * 0.5;

  for (let i = 0; i < finCount; i++) {
    if (mode === 'linear') {
      const t = finCount === 1 ? 0 : i / (finCount - 1) - 0.5;
      dummy.position.set(center[0] + t * span, center[1], center[2]);
      dummy.rotation.set(0, Math.PI * 0.5, 0);
    } else {
      const a = (i / finCount) * Math.PI * 2;
      if (axisCode === 0) {
        dummy.position.set(center[0], center[1] + Math.cos(a) * rMid, center[2] + Math.sin(a) * rMid);
        dummy.rotation.set(a, 0, Math.PI * 0.5);
      } else if (axisCode === 1) {
        dummy.position.set(center[0] + Math.cos(a) * rMid, center[1], center[2] + Math.sin(a) * rMid);
        dummy.rotation.set(0, -a, 0);
      } else {
        dummy.position.set(center[0] + Math.cos(a) * rMid, center[1] + Math.sin(a) * rMid, center[2]);
        dummy.rotation.set(0, 0, a);
      }
    }
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    const s = deterministicWearShade(i, 0.92, 1.03);
    _color.setRGB(s, s, s);
    inst.setColorAt(i, _color);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.computeBoundingSphere();
  return inst;
}
