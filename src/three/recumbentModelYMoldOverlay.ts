import * as THREE from 'three';
import {
  MOLD_MATERIAL_TIER_SPECS,
  RECUMBENT_PLATFORM_DATUMS,
  getRecumbentPlatformConfig,
  type RecumbentPlatformModelId,
} from '../logic/recumbentPlatformSpecs';
import type { MoldMaterialTier } from '../types/studio';

export interface RecumbentMoldOverlayOptions {
  modelId: RecumbentPlatformModelId;
  twoSeaterMode: boolean;
  splitOpenRatio: number;
  showTiles: boolean;
  materialTier?: MoldMaterialTier;
}

/** Tag every object in a subtree as a non-solid helper so drag/collision physics stay clean. */
function tagNonSolid(root: THREE.Object3D): void {
  root.traverse((obj) => {
    obj.userData.isNonSolidHelper = true;
  });
}

/** Build a straight cylinder between two 3D points. */
function makeCylinderBetween(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
  radius: number,
  mat: THREE.Material,
  radialSegments = 12
): THREE.Mesh {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = new THREE.Vector3().subVectors(vb, va);
  const len = Math.max(0.004, dir.length());
  const mesh = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, len, radialSegments),
    mat
  );
  mesh.position.addVectors(va, vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return mesh;
}

/**
 * Generate a 15-deg dovetail interlocking 220 mm FDM tile seam LineSegments grid
 * on an XY face (at z = faceZ), drawing actual trapezoidal dovetail key notches
 * along every X and Y tile boundary + orthogonal M8 tie-rod lines.
 */
function buildDovetailTileGridXY(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  faceZ: number,
  mat: THREE.LineBasicMaterial,
  visible: boolean,
  tilePitch = 0.205
): THREE.LineSegments {
  const pts: THREE.Vector3[] = [];
  const keyDepth = 0.011;
  const keyHalfRoot = 0.006;
  const keyHalfTip = 0.009; // 15-deg dovetail flare

  // Vertical (X = const) tile seams with trapezoidal dovetail key halfway along Y span
  for (let gx = Math.ceil(minX / tilePitch) * tilePitch; gx < maxX - 0.03; gx += tilePitch) {
    const midY = (minY + maxY) * 0.5;
    pts.push(
      new THREE.Vector3(gx, minY, faceZ),
      new THREE.Vector3(gx, midY - keyHalfRoot, faceZ),
      new THREE.Vector3(gx, midY - keyHalfRoot, faceZ),
      new THREE.Vector3(gx + keyDepth, midY - keyHalfTip, faceZ),
      new THREE.Vector3(gx + keyDepth, midY - keyHalfTip, faceZ),
      new THREE.Vector3(gx + keyDepth, midY + keyHalfTip, faceZ),
      new THREE.Vector3(gx + keyDepth, midY + keyHalfTip, faceZ),
      new THREE.Vector3(gx, midY + keyHalfRoot, faceZ),
      new THREE.Vector3(gx, midY + keyHalfRoot, faceZ),
      new THREE.Vector3(gx, maxY, faceZ)
    );
  }

  // Horizontal (Y = const) tile seams with trapezoidal dovetail keys per X bay
  for (let gy = Math.ceil(minY / tilePitch) * tilePitch; gy < maxY - 0.03; gy += tilePitch) {
    let cursorX = minX;
    while (cursorX < maxX - 0.04) {
      const nextX = Math.min(maxX, cursorX + tilePitch);
      const midX = (cursorX + nextX) * 0.5;
      if (nextX - cursorX > 0.08) {
        pts.push(
          new THREE.Vector3(cursorX, gy, faceZ),
          new THREE.Vector3(midX - keyHalfRoot, gy, faceZ),
          new THREE.Vector3(midX - keyHalfRoot, gy, faceZ),
          new THREE.Vector3(midX - keyHalfTip, gy + keyDepth, faceZ),
          new THREE.Vector3(midX - keyHalfTip, gy + keyDepth, faceZ),
          new THREE.Vector3(midX + keyHalfTip, gy + keyDepth, faceZ),
          new THREE.Vector3(midX + keyHalfTip, gy + keyDepth, faceZ),
          new THREE.Vector3(midX + keyHalfRoot, gy, faceZ),
          new THREE.Vector3(midX + keyHalfRoot, gy, faceZ),
          new THREE.Vector3(nextX, gy, faceZ)
        );
      } else {
        pts.push(new THREE.Vector3(cursorX, gy, faceZ), new THREE.Vector3(nextX, gy, faceZ));
      }
      cursorX = nextX;
    }
  }

  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), mat);
  lines.visible = visible;
  lines.userData.isTileGrid = true;
  return lines;
}

/**
 * Compute Model Y fairing loft cross-section profile at longitudinal X (meters).
 * Strictly locked to RECUMBENT_PLATFORM_DATUMS.fairingEnvelope:
 *   noseTip = +0.86, tail = -1.08 - stretch, belly = 0.145, waist halfZ = 0.295.
 */
function sampleModelYFairingStation(
  x: number,
  stretch: number
): { halfZ: number; yBelly: number; yDeck: number } {
  const noseX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.noseTipX; // +0.86
  const tailX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.tailBaseX - stretch; // -1.08 - stretch
  const bellyBase = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.bellyY; // 0.145
  const waistHalfZ = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.waistHalfZ; // 0.295

  // Longitudinal taper width
  let halfZ = waistHalfZ;
  if (x > 0.32) {
    const t = Math.max(0, Math.min(1, (noseX - x) / (noseX - 0.32)));
    halfZ = waistHalfZ * Math.pow(t, 0.56);
  } else if (x < -0.48 - stretch) {
    const t = Math.max(0, Math.min(1, (x - tailX) / (-0.48 - stretch - tailX)));
    halfZ = 0.135 + (waistHalfZ - 0.135) * Math.pow(t, 0.72);
  }

  // Belly height curve (sweeps slightly upward at nose tip & rear diffuser)
  let yBelly = bellyBase;
  if (x > 0.55) {
    const t = Math.max(0, Math.min(1, (x - 0.55) / (noseX - 0.55)));
    yBelly = bellyBase + 0.135 * t * t;
  } else if (x < tailX + 0.24) {
    const t = Math.max(0, Math.min(1, (tailX + 0.24 - x) / 0.24));
    yBelly = bellyBase + 0.105 * t * t;
  }

  // Upper deck / coaming height curve
  let yDeck = 0.65;
  if (x > 0.34) {
    const t = Math.max(0, Math.min(1, (noseX - x) / (noseX - 0.34)));
    yDeck = 0.29 + (0.64 - 0.29) * Math.pow(t, 0.62);
  } else if (x < -0.48 - stretch) {
    const t = Math.max(0, Math.min(1, (x - tailX) / (-0.48 - stretch - tailX)));
    yDeck = 0.605 + (0.705 - 0.605) * Math.sin(t * Math.PI * 0.65);
  } else if (stretch > 0.01 && x < -0.48) {
    // Subtle +30 mm stoker coaming step in 2P tandem
    const t2 = Math.max(0, Math.min(1, (-0.48 - x) / stretch));
    yDeck = 0.655 + 0.032 * t2;
  }

  return { halfZ: Math.max(0.018, halfZ), yBelly, yDeck };
}

/**
 * Loft a one-sided (-Z or +Z) drafted aeromobile clamshell half mold block
 * spanning [xMin, xMax] with 58 mm perimeter flange wall thickness.
 */
function buildLoftedFairingMoldHalfGeometry(
  xMin: number,
  xMax: number,
  sideSign: -1 | 1,
  stretch: number,
  wallOffsetM = 0.032,
  xSteps = 10,
  arcSteps = 8
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const ringVerts = arcSteps + 1;

  for (let ix = 0; ix <= xSteps; ix++) {
    const u = ix / xSteps;
    const x = xMin + (xMax - xMin) * u;
    const st = sampleModelYFairingStation(x, stretch);
    const yMid = (st.yBelly + st.yDeck) * 0.5;
    const yHalf = Math.max(0.04, (st.yDeck - st.yBelly) * 0.5);
    const outerZ = st.halfZ + wallOffsetM;

    for (let ia = 0; ia <= arcSteps; ia++) {
      // Sweep from bottom flange (a = -PI/2) around outer flank (a = 0) to top coaming flange (a = +PI/2)
      const a = -Math.PI * 0.5 + (ia / arcSteps) * Math.PI;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Superellipse fullness + >=4 deg outward draft taper toward outer crest
      const draftShrink = 0.014 * Math.pow(Math.max(0, ca), 1.2);
      const y = yMid + sa * (yHalf + 0.042 - draftShrink);
      const z = sideSign * (0.004 + outerZ * Math.pow(Math.max(0, ca), 0.72));
      positions.push(x, y, z);
    }
  }

  for (let ix = 0; ix < xSteps; ix++) {
    for (let ia = 0; ia < arcSteps; ia++) {
      const a = ix * ringVerts + ia;
      const b = a + 1;
      const c = (ix + 1) * ringVerts + ia;
      const d = c + 1;
      if (sideSign > 0) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Add 5-zone flange visual detailing (Resin Catch Moat + Inboard Cyan O-Ring +
 * Outer M8 Clamp Bolts + Asymmetric Brass Alignment Dowels + Corner Pry Notches)
 * around a planar XY polygon on a mold half.
 */
function addFiveZoneFlangeDetailsXY(
  target: THREE.Group,
  pts: Array<[number, number]>,
  sideSign: -1 | 1,
  halfDepth: number,
  mats: {
    moatMat: THREE.LineBasicMaterial;
    oringMat: THREE.LineBasicMaterial;
    boltMat: THREE.Material;
    brassMat: THREE.Material;
    pryMat: THREE.Material;
  }
): void {
  if (pts.length < 3) return;
  let cx = 0;
  let cy = 0;
  for (const [x, y] of pts) {
    cx += x;
    cy += y;
  }
  cx /= pts.length;
  cy /= pts.length;

  const scaleLoop = (insetM: number, zPlane: number) => {
    const out: THREE.Vector3[] = pts.map(([x, y]) => {
      const dx = x - cx;
      const dy = y - cy;
      const len = Math.max(1e-4, Math.hypot(dx, dy));
      const f = Math.max(0.25, (len - insetM) / len);
      return new THREE.Vector3(cx + dx * f, cy + dy * f, zPlane);
    });
    out.push(out[0].clone());
    return out;
  };

  const zFace = sideSign * 0.005;
  // Zone 2 (6..14 mm from cavity -> innermost visual groove)
  target.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(scaleLoop(0.032, zFace)),
      mats.moatMat
    )
  );
  // Zone 3 (14..22 mm from cavity -> bright cyan inboard O-ring seal strictly inside bolts!)
  target.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(scaleLoop(0.022, zFace)),
      mats.oringMat
    )
  );

  // Zone 4 (22..44 mm from cavity -> M8 perimeter bolts + asymmetric brass cones + pry notches)
  const boltLoop = scaleLoop(0.011, sideSign * (halfDepth * 0.5 + 0.004));
  for (let i = 0; i < pts.length; i++) {
    const bp = boltLoop[i];
    const bolt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0055, 0.0055, halfDepth + 0.016, 8),
      mats.boltMat
    );
    bolt.rotation.x = Math.PI / 2;
    bolt.position.copy(bp);
    target.add(bolt);

    // Asymmetric tapered brass alignment cones on Left (-Z) half only
    if (sideSign < 0 && i % 2 === 0) {
      const nxt = boltLoop[(i + 1) % pts.length];
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0042, 0.0068, 0.016, 10),
        mats.brassMat
      );
      pin.rotation.x = Math.PI / 2;
      pin.position.set((bp.x + nxt.x) * 0.5, (bp.y + nxt.y) * 0.5, 0.003);
      target.add(pin);
    }

    // Corner pry-bar relief notch blocks at outer flange tips
    if (i % 3 === 0) {
      const pry = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.011, 0.007), mats.pryMat);
      pry.position.set(pts[i][0], pts[i][1], sideSign * 0.004);
      target.add(pry);
    }
  }
}

/** Add an AN-4 anodized silicone bladder inflation stem + hex bulkhead fitting. */
function buildAn4BladderStem(
  pos: readonly [number, number, number],
  dir: readonly [number, number, number],
  stemMat: THREE.Material,
  hexMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  const vDir = new THREE.Vector3(dir[0], dir[1], dir[2]).normalize();
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vDir);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.056, 10), stemMat);
  const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.012, 6), hexMat);
  hex.position.y = 0.014;
  const flare = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0062, 0.012, 10), hexMat);
  flare.position.y = 0.028;
  g.add(stem, hex, flare);
  return g;
}

/** Add a flanged Ø28–36 mm soluble-salt / lost-foam washout drain port. */
function buildWashoutDrainPort(
  pos: readonly [number, number, number],
  diameterM: number,
  mat: THREE.Material,
  flangeMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(pos[0], pos[1], pos[2]);
  const r = diameterM * 0.5;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.052, 14), mat);
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.009, r + 0.009, 0.009, 14), flangeMat);
  flange.position.y = -0.02;
  g.add(barrel, flange);
  return g;
}

/**
 * Interactive 3D Composite & CNC Mold Overlay for the shared 1P/2P Classic Recumbent (`rtrike_08`)
 * and Model Y Electric Aeromobile (`model_y_14`) platform.
 *
 * - `rtrike_08`: Master Y=0 stepped spine clamshell + Z=0 top/bottom bowed crossbeam die
 *   (w/ 12° KPI / 8° caster steel kingpin mandrels) + S-curved carbon bucket seat die +
 *   contrasting highlighted 620 mm 2P tandem insert die when `twoSeaterMode` is enabled.
 * - `model_y_14`: Retains all shared Recumbent chassis dies AND adds the modular 3-section
 *   bolt-on aeromobile fairing clamshell dies (Nose + Center + optional 620 mm 2P stretch +
 *   Kammback Tail), removable front wheel-well arch plugs, and heated canopy thermoforming buck.
 */
export function buildRecumbentModelYMoldOverlay(opts: RecumbentMoldOverlayOptions): THREE.Group {
  const { modelId, twoSeaterMode, showTiles } = opts;
  const split = Math.max(0, Math.min(1, opts.splitOpenRatio));
  const tier: MoldMaterialTier =
    opts.materialTier ?? (modelId === 'model_y_14' ? 'cfrp_splash_t3' : 'pa12cf_t2');
  const tierSpec = MOLD_MATERIAL_TIER_SPECS[tier];
  const cfg = getRecumbentPlatformConfig(twoSeaterMode);
  const stretch = cfg.stretchM;
  const rearX = cfg.rearAxle[0];
  const frontX = RECUMBENT_PLATFORM_DATUMS.frontAxle.frontX;
  const frontY = RECUMBENT_PLATFORM_DATUMS.frontAxle.frontY;
  const kingpinHalf = RECUMBENT_PLATFORM_DATUMS.frontAxle.kingpinHalf;
  const couplerX = RECUMBENT_PLATFORM_DATUMS.coupler.forwardX;

  const root = new THREE.Group();
  root.name = `recumbent_modely_mold_overlay_${modelId}_${twoSeaterMode ? '2p' : '1p'}`;

  // Shared materials for this overlay instance (leaked-material-safe via userData.disposeMaterials)
  const leftMoldMat = new THREE.MeshPhysicalMaterial({
    color: tierSpec.primaryHex,
    metalness: tierSpec.metalness,
    roughness: tierSpec.roughness,
    clearcoat: tierSpec.clearcoat,
    transparent: true,
    opacity: tierSpec.opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rightMoldMat = new THREE.MeshPhysicalMaterial({
    color: tierSpec.secondaryHex,
    metalness: Math.min(0.92, tierSpec.metalness + 0.08),
    roughness: Math.min(0.75, tierSpec.roughness + 0.04),
    clearcoat: tierSpec.clearcoat * 0.85,
    transparent: true,
    opacity: tierSpec.opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tandemInsertMat = new THREE.MeshPhysicalMaterial({
    color: 0xf59e0b,
    emissive: 0x78350f,
    emissiveIntensity: 0.22,
    metalness: 0.32,
    roughness: 0.28,
    clearcoat: 0.72,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fairingLeftMat = new THREE.MeshPhysicalMaterial({
    color: tierSpec.primaryHex,
    metalness: tierSpec.metalness,
    roughness: tierSpec.roughness,
    clearcoat: Math.min(1, tierSpec.clearcoat + 0.1),
    transparent: true,
    opacity: Math.max(0.28, tierSpec.opacity - 0.12),
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const fairingRightMat = new THREE.MeshPhysicalMaterial({
    color: tierSpec.secondaryHex,
    metalness: tierSpec.metalness,
    roughness: tierSpec.roughness,
    clearcoat: tierSpec.clearcoat,
    transparent: true,
    opacity: Math.max(0.28, tierSpec.opacity - 0.12),
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const canopyBuckMat = new THREE.MeshPhysicalMaterial({
    color: 0xd97706,
    metalness: 0.76,
    roughness: 0.24,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wheelPlugMat = new THREE.MeshStandardMaterial({
    color: 0xfb923c,
    metalness: 0.45,
    roughness: 0.35,
    transparent: true,
    opacity: 0.78,
  });
  const bladderMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0x9a3412,
    emissiveIntensity: 0.28,
    roughness: 0.48,
    metalness: 0.08,
    transparent: true,
    opacity: 0.88,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    metalness: 0.86,
    roughness: 0.22,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.9,
    roughness: 0.2,
  });
  const boltMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.3,
  });
  const pryMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    metalness: 0.4,
    roughness: 0.45,
  });
  const oringMat = new THREE.LineBasicMaterial({
    color: 0x22d3ee,
    transparent: true,
    opacity: 0.95,
  });
  const moatMat = new THREE.LineBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.72,
  });
  const tileMat = new THREE.LineBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.52,
  });
  const flangeSeamMat = new THREE.LineBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.92,
  });

  const ownedMaterials: THREE.Material[] = [
    leftMoldMat,
    rightMoldMat,
    tandemInsertMat,
    fairingLeftMat,
    fairingRightMat,
    canopyBuckMat,
    wheelPlugMat,
    bladderMat,
    brassMat,
    steelMat,
    boltMat,
    pryMat,
    oringMat,
    moatMat,
    tileMat,
    flangeSeamMat,
  ];
  root.userData.disposeMaterials = () => {
    for (const m of ownedMaterials) m.dispose();
  };

  // =========================================================================
  // 1. SHARED MASTER SPINE Y=0 STEPPED CLAMSHELL + BOLTED 620 MM 2P INSERT
  // =========================================================================
  const spineGroup = new THREE.Group();
  spineGroup.name = 'recumbent_spine_mold_die';
  root.add(spineGroup);

  const spineSep = 0.016 + split * 0.24;
  const spineHalfDepth = 0.056;

  // Front 1P Spine Section (+0.54 .. -0.22)
  const frontSpinePts: Array<[number, number]> = [
    [0.54, 0.40],
    [0.34, 0.375],
    [0.08, 0.36],
    [couplerX, 0.36],
    [couplerX, 0.205],
    [0.08, 0.20],
    [0.34, 0.225],
    [0.53, 0.285],
  ];

  // Rear 1P Stay Section (shifts aft by -stretch when 2P tandem insert is bolted in!)
  const hx = couplerX - stretch;
  const rearStayPts: Array<[number, number]> = [
    [hx, 0.36],
    [hx - 0.205, 0.62],
    [rearX - 0.065, 0.39],
    [rearX - 0.062, 0.27],
    [hx - 0.14, 0.255],
    [hx, 0.205],
  ];

  // Bolted 620 mm 2P Tandem Extension Insert Die (-0.22 .. -0.84)
  const insertPts2P: Array<[number, number]> = [
    [couplerX, 0.36],
    [couplerX - 0.31, 0.36],
    [couplerX - 0.62, 0.36],
    [couplerX - 0.62, 0.205],
    [couplerX - 0.31, 0.205],
    [couplerX, 0.205],
  ];

  const buildExtrudedMoldSection = (
    target: THREE.Group,
    pts: Array<[number, number]>,
    sideSign: -1 | 1,
    mat: THREE.Material,
    depth = spineHalfDepth
  ) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.006, // Zone 5 R6 vacuum-bagging runout bevel
      bevelSize: 0.006,
      bevelSegments: 2,
    });
    if (sideSign < 0) {
      geo.translate(0, 0, -depth - 0.004);
    } else {
      geo.translate(0, 0, 0.004);
    }
    target.add(new THREE.Mesh(geo, mat));

    addFiveZoneFlangeDetailsXY(target, pts, sideSign, depth, {
      moatMat,
      oringMat,
      boltMat,
      brassMat,
      pryMat,
    });

    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    target.add(
      buildDovetailTileGridXY(
        Math.min(...xs),
        Math.max(...xs),
        Math.min(...ys),
        Math.max(...ys),
        sideSign * (depth + 0.011),
        tileMat,
        showTiles
      )
    );
  };

  for (const sideSign of [-1, 1] as const) {
    const halfG = new THREE.Group();
    halfG.position.z = sideSign * spineSep;
    const mat = sideSign < 0 ? leftMoldMat : rightMoldMat;

    buildExtrudedMoldSection(halfG, frontSpinePts, sideSign, mat);
    buildExtrudedMoldSection(halfG, rearStayPts, sideSign, mat);

    // Contrasting Highlighted 620 mm 2P Tandem Extension Insert Die!
    if (twoSeaterMode) {
      const insertG = new THREE.Group();
      insertG.name = sideSign < 0 ? 'tandem_620_insert_die_left' : 'tandem_620_insert_die_right';
      // Slight vertical lift hint when exploded so bolted insert seams pop visually
      insertG.position.y = split * 0.025;
      buildExtrudedMoldSection(insertG, insertPts2P, sideSign, tandemInsertMat, spineHalfDepth + 0.004);

      // Bolted coupler mating end-flange ribs at x = -0.22 and x = -0.84
      for (const cx of [couplerX, couplerX - 0.62]) {
        const endRib = new THREE.Mesh(
          new THREE.BoxGeometry(0.014, 0.168, spineHalfDepth + 0.016),
          brassMat
        );
        endRib.position.set(cx, 0.283, sideSign * (spineHalfDepth * 0.5 + 0.006));
        insertG.add(endRib);
      }
      halfG.add(insertG);
    }

    // Stepped parting jog rib over rear stay triangle on Left (-Z) half
    if (sideSign < 0) {
      const stepLedge = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.018, 0.012),
        brassMat
      );
      stepLedge.position.set((hx + rearX) * 0.5, 0.34, 0.002);
      halfG.add(stepLedge);
    }

    spineGroup.add(halfG);
  }

  // Spine Internal Inflatable Silicone Bladder Core + AN-4 Stems + Ø32 mm Washout Drain + Mandrels
  const spineMandrelG = new THREE.Group();
  const spineBladderPts = twoSeaterMode
    ? [
        new THREE.Vector3(0.49, 0.348, 0),
        new THREE.Vector3(0.32, 0.298, 0),
        new THREE.Vector3(couplerX, 0.285, 0),
        new THREE.Vector3(couplerX - 0.31, 0.285, 0),
        new THREE.Vector3(couplerX - 0.62, 0.285, 0),
        new THREE.Vector3(hx - 0.12, 0.34, 0),
        new THREE.Vector3(rearX, 0.33, 0),
      ]
    : [
        new THREE.Vector3(0.49, 0.348, 0),
        new THREE.Vector3(0.32, 0.298, 0),
        new THREE.Vector3(couplerX, 0.285, 0),
        new THREE.Vector3(hx - 0.12, 0.34, 0),
        new THREE.Vector3(rearX, 0.33, 0),
      ];
  const spineBladderCurve = new THREE.CatmullRomCurve3(spineBladderPts);
  spineMandrelG.add(
    new THREE.Mesh(new THREE.TubeGeometry(spineBladderCurve, 34, 0.017, 10, false), bladderMat)
  );

  // Telescoping crank-boom bore mandrel + AN-4 boom bladder stem
  spineMandrelG.add(makeCylinderBetween([0.42, 0.325, 0], [0.56, 0.375, 0], 0.023, brassMat, 14));
  spineMandrelG.add(buildAn4BladderStem([0.575, 0.382, 0], [0.94, 0.34, 0], bladderMat, brassMat));
  // Rear stay AN-4 bleed stem
  spineMandrelG.add(
    buildAn4BladderStem([rearX - 0.04, 0.342, 0], [-0.95, 0.25, 0], bladderMat, brassMat)
  );

  // Mid-coupler CNC locator mandrel(s) + Ø32 mm washout drain port(s)
  const couplerXs = twoSeaterMode ? [couplerX, couplerX - 0.62] : [couplerX];
  for (const cx of couplerXs) {
    spineMandrelG.add(makeCylinderBetween([cx, 0.285, -0.095], [cx, 0.285, 0.095], 0.013, steelMat));
    spineMandrelG.add(buildWashoutDrainPort([cx, 0.232, 0], 0.032, brassMat, steelMat));
  }

  // Rear thru-axle mandrel + left-side (-Z) brake caliper post-mount locator pins
  spineMandrelG.add(
    makeCylinderBetween([rearX, 0.33, -0.145], [rearX, 0.33, 0.145], 0.01, steelMat)
  );
  for (const [dx, dy] of [
    [0.048, 0.068],
    [0.116, 0.038],
  ]) {
    spineMandrelG.add(
      makeCylinderBetween([rearX + dx, 0.33 + dy, -0.045], [rearX + dx, 0.33 + dy, -0.095], 0.005, brassMat, 8)
    );
  }
  spineGroup.add(spineMandrelG);

  // =========================================================================
  // 2. SHARED BOWED FRONT CROSSBEAM Z=0 (THREE.JS Y-SPLIT) MATCHED DIE
  // =========================================================================
  const xbeamGroup = new THREE.Group();
  xbeamGroup.name = 'recumbent_crossbeam_z0_die';
  root.add(xbeamGroup);

  const xbVertSep = 0.012 + split * 0.17;
  const xbDepth = 0.042;
  const xbPartY = 0.27;

  // Build 2D bow footprint in (X, Z) mapped via rotateX(PI/2)
  const xbOuterXZ: Array<[number, number]> = [
    [0.405, -0.395],
    [0.375, -0.19],
    [0.365, 0.0],
    [0.375, 0.19],
    [0.405, 0.395],
    [0.315, 0.395],
    [0.255, 0.17],
    [0.242, 0.0],
    [0.255, -0.17],
    [0.315, -0.395],
  ];
  const xbShape = new THREE.Shape();
  xbShape.moveTo(xbOuterXZ[0][0], xbOuterXZ[0][1]);
  for (let i = 1; i < xbOuterXZ.length; i++) xbShape.lineTo(xbOuterXZ[i][0], xbOuterXZ[i][1]);
  xbShape.closePath();

  const xbGeo = new THREE.ExtrudeGeometry(xbShape, {
    depth: xbDepth,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  // Rotate so 2D (x, y_2d) -> 3D (x, 0, -y_2d) and extrusion goes along +Y
  xbGeo.rotateX(-Math.PI / 2);

  for (const ySign of [1, -1] as const) {
    const xbHalf = new THREE.Group();
    xbHalf.position.y = xbPartY + ySign * xbVertSep;
    const mat = ySign > 0 ? leftMoldMat : rightMoldMat;
    const shell = new THREE.Mesh(xbGeo, mat);
    if (ySign < 0) shell.scale.y = -1;
    xbHalf.add(shell);

    // Cyan O-ring loop on parting plane
    const oringPts = xbOuterXZ.map(([x, z2]) => new THREE.Vector3(x * 0.96 + 0.013, ySign * 0.003, -z2 * 0.92));
    oringPts.push(oringPts[0].clone());
    xbHalf.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(oringPts), oringMat));

    // Perimeter M8 vertical clamp bolts
    for (let i = 0; i < xbOuterXZ.length; i++) {
      const [bx, bz2] = xbOuterXZ[i];
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, xbDepth + 0.014, 8),
        boltMat
      );
      bolt.position.set(bx, ySign * (xbDepth * 0.5), -bz2);
      xbHalf.add(bolt);
    }

    // Dovetail tile seams across transverse Z width
    if (showTiles) {
      const tPts: THREE.Vector3[] = [];
      const yFace = ySign * (xbDepth + 0.007);
      for (const gz of [-0.205, 0, 0.205]) {
        tPts.push(
          new THREE.Vector3(0.25, yFace, gz),
          new THREE.Vector3(0.32, yFace, gz),
          new THREE.Vector3(0.32, yFace, gz),
          new THREE.Vector3(0.328, yFace, gz + 0.01),
          new THREE.Vector3(0.328, yFace, gz + 0.01),
          new THREE.Vector3(0.342, yFace, gz + 0.01),
          new THREE.Vector3(0.342, yFace, gz + 0.01),
          new THREE.Vector3(0.35, yFace, gz),
          new THREE.Vector3(0.35, yFace, gz),
          new THREE.Vector3(0.395, yFace, gz)
        );
      }
      const grid = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tPts), tileMat);
      grid.userData.isTileGrid = true;
      xbHalf.add(grid);
    }
    xbeamGroup.add(xbHalf);
  }

  // CNC Steel Kingpin Bore Mandrels angled at exact 12° KPI & 8° Caster + Pylon Hardpoint Pins
  const kpiRad = THREE.MathUtils.degToRad(RECUMBENT_PLATFORM_DATUMS.frontAxle.kpiDeg);
  const casterRad = THREE.MathUtils.degToRad(RECUMBENT_PLATFORM_DATUMS.frontAxle.casterDeg);
  for (const side of [-1, 1] as const) {
    const kpG = new THREE.Group();
    kpG.position.set(frontX, frontY, side * kingpinHalf);
    // 12 deg KPI tilts top inward (-side * kpiRad around X); 8 deg caster tilts top rearward (+casterRad around Z)
    kpG.rotation.set(-side * kpiRad, 0, casterRad);
    kpG.add(new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.165, 12), steelMat));
    for (const dy of [-0.036, 0.036]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.012, 12), brassMat);
      collar.position.y = dy;
      kpG.add(collar);
    }
    xbeamGroup.add(kpG);

    // Forward bolt-on fairing hardpoint pylon locator pins ([0.308, 0.245..0.285, ±0.195])
    xbeamGroup.add(
      makeCylinderBetween([0.308, 0.235, side * 0.195], [0.308, 0.315, side * 0.195], 0.0055, brassMat, 8)
    );
  }
  // Crossbeam AN-4 stem & Ø28 mm belly washout drain
  xbeamGroup.add(buildAn4BladderStem([0.305, 0.325, 0], [0, 1, 0], bladderMat, brassMat));
  xbeamGroup.add(buildWashoutDrainPort([0.305, 0.218, 0], 0.028, brassMat, steelMat));

  // =========================================================================
  // 3. SHARED CONTOURED S-CURVED BUCKET SEAT DIE (PRODUCES 1P PILOT & 2P STOKER!)
  // =========================================================================
  const seatDieGroup = new THREE.Group();
  seatDieGroup.name = 'recumbent_bucket_seat_die';
  root.add(seatDieGroup);

  const seatShape = new THREE.Shape();
  seatShape.moveTo(0.145, 0.008);
  seatShape.quadraticCurveTo(0.02, -0.01, -0.065, 0.022);
  seatShape.quadraticCurveTo(-0.155, 0.115, -0.225, 0.225);
  seatShape.quadraticCurveTo(-0.295, 0.335, -0.335, 0.435);
  seatShape.lineTo(-0.365, 0.42);
  seatShape.quadraticCurveTo(-0.32, 0.315, -0.255, 0.205);
  seatShape.quadraticCurveTo(-0.175, 0.085, -0.075, -0.012);
  seatShape.quadraticCurveTo(0.035, -0.038, 0.155, -0.022);
  seatShape.closePath();

  const seatMoldGeo = new THREE.ExtrudeGeometry(seatShape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  seatMoldGeo.translate(0, 0, -0.17);

  // Female Outer Cavity Mold (pulls aft-down)
  const seatFemale = new THREE.Group();
  seatFemale.position.set(-0.17 - split * 0.09, 0.365 - split * 0.07, 0);
  seatFemale.add(new THREE.Mesh(seatMoldGeo, rightMoldMat));
  // 4x M6 rail mounting boss locator pins
  for (const [px, py, pz] of [
    [0.035, -0.005, -0.11],
    [0.035, -0.005, 0.11],
    [-0.21, 0.195, -0.105],
    [-0.21, 0.195, 0.105],
  ]) {
    seatFemale.add(makeCylinderBetween([px, py - 0.02, pz], [px, py + 0.028, pz], 0.0045, brassMat, 8));
  }
  seatDieGroup.add(seatFemale);

  // Male Vacuum-Compaction Caul Punch (pulls forward-up)
  const seatMale = new THREE.Group();
  seatMale.position.set(-0.17 + 0.032 + split * 0.11, 0.365 + 0.028 + split * 0.09, 0);
  seatMale.add(new THREE.Mesh(seatMoldGeo, leftMoldMat));
  seatDieGroup.add(seatMale);

  // In 2P Tandem, show ghosted transfer outline at Stoker station proving 100% single-mold reuse!
  if (twoSeaterMode) {
    const stokerGhost = new THREE.Group();
    stokerGhost.position.set(-0.78, 0.395, 0);
    stokerGhost.add(new THREE.Mesh(seatMoldGeo, tandemInsertMat));
    seatDieGroup.add(stokerGhost);
  }

  // =========================================================================
  // 4. MODEL Y MODULAR 3-SECTION FAIRING DIES + WHEEL PLUGS + CANOPY BUCK
  // =========================================================================
  if (modelId === 'model_y_14') {
    const fairingMoldGroup = new THREE.Group();
    fairingMoldGroup.name = 'modely_3section_fairing_mold';
    root.add(fairingMoldGroup);

    const fLatSep = 0.022 + split * 0.34;
    const fAxSep = split * 0.068;
    const noseSplitX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.noseToCenterSplitX; // +0.18
    const centerSplit1P = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.centerToTailSplitBaseX; // -0.50
    const tailSplitX = centerSplit1P - stretch; // -0.50 (1P) or -1.12 (2P)
    const noseTipX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.noseTipX; // +0.86
    const tailEndX = RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.tailBaseX - stretch;

    const fairingSections: Array<{
      name: string;
      xMin: number;
      xMax: number;
      axialShift: number;
      isTandemInsert: boolean;
    }> = [
      { name: 'section1_nose_cone_die', xMin: noseSplitX, xMax: noseTipX, axialShift: fAxSep, isTandemInsert: false },
      { name: 'section2_cockpit_tub_die', xMin: centerSplit1P, xMax: noseSplitX, axialShift: 0, isTandemInsert: false },
      ...(twoSeaterMode
        ? [
            {
              name: 'section2b_tandem_620_insert_die',
              xMin: tailSplitX,
              xMax: centerSplit1P,
              axialShift: -fAxSep * 0.55,
              isTandemInsert: true,
            },
          ]
        : []),
      {
        name: 'section3_kammback_tail_die',
        xMin: tailEndX,
        xMax: tailSplitX,
        axialShift: -fAxSep * (twoSeaterMode ? 1.35 : 1.0),
        isTandemInsert: false,
      },
    ];

    for (const sec of fairingSections) {
      const secG = new THREE.Group();
      secG.name = sec.name;
      secG.position.x = sec.axialShift;

      for (const sideSign of [-1, 1] as const) {
        const halfG = new THREE.Group();
        halfG.position.z = sideSign * fLatSep;
        const mat = sec.isTandemInsert
          ? tandemInsertMat
          : sideSign < 0
            ? fairingLeftMat
            : fairingRightMat;

        const loftGeo = buildLoftedFairingMoldHalfGeometry(
          sec.xMin,
          sec.xMax,
          sideSign,
          stretch,
          0.036,
          10,
          8
        );
        halfG.add(new THREE.Mesh(loftGeo, mat));

        // 5-zone parting perimeter O-ring + resin moat + M8 bolts along top/bottom flanges
        const topPts: THREE.Vector3[] = [];
        const botPts: THREE.Vector3[] = [];
        const nLoop = 7;
        for (let i = 0; i <= nLoop; i++) {
          const x = sec.xMin + ((sec.xMax - sec.xMin) * i) / nLoop;
          const st = sampleModelYFairingStation(x, stretch);
          topPts.push(new THREE.Vector3(x, st.yDeck + 0.038, sideSign * 0.008));
          botPts.push(new THREE.Vector3(x, st.yBelly - 0.036, sideSign * 0.008));

          if (i % 2 === 0) {
            for (const by of [st.yDeck + 0.044, st.yBelly - 0.042]) {
              const b = new THREE.Mesh(
                new THREE.CylinderGeometry(0.0055, 0.0055, 0.046, 8),
                boltMat
              );
              b.rotation.x = Math.PI / 2;
              b.position.set(x, by, sideSign * 0.024);
              halfG.add(b);
            }
          }
        }
        const oringLoop = [...topPts, ...botPts.reverse(), topPts[0].clone()];
        halfG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(oringLoop), oringMat));

        // Bolted inter-section vertical mating flange seams at xMin & xMax
        for (const seamX of [sec.xMin, sec.xMax]) {
          if (seamX < noseTipX - 0.05 && seamX > tailEndX + 0.05) {
            const st = sampleModelYFairingStation(seamX, stretch);
            const seamPts: THREE.Vector3[] = [];
            for (let k = 0; k <= 8; k++) {
              const a = -Math.PI * 0.5 + (k / 8) * Math.PI;
              const yMid = (st.yBelly + st.yDeck) * 0.5;
              const yHalf = (st.yDeck - st.yBelly) * 0.5 + 0.04;
              seamPts.push(
                new THREE.Vector3(
                  seamX,
                  yMid + Math.sin(a) * yHalf,
                  sideSign * (0.008 + (st.halfZ + 0.042) * Math.pow(Math.max(0, Math.cos(a)), 0.72))
                )
              );
            }
            halfG.add(
              new THREE.Line(
                new THREE.BufferGeometry().setFromPoints(seamPts),
                sec.isTandemInsert ? flangeSeamMat : moatMat
              )
            );
          }
        }

        // Exterior 15-deg dovetail 220 mm tile grid seams projected on outer flank
        const stMid = sampleModelYFairingStation((sec.xMin + sec.xMax) * 0.5, stretch);
        halfG.add(
          buildDovetailTileGridXY(
            sec.xMin,
            sec.xMax,
            stMid.yBelly,
            stMid.yDeck,
            sideSign * (stMid.halfZ + 0.04),
            tileMat,
            showTiles
          )
        );

        secG.add(halfG);
      }
      fairingMoldGroup.add(secG);
    }

    // Fairing AN-4 Infusion / Breather Stems + Ø36 mm Keel Washout Drain Port
    fairingMoldGroup.add(buildAn4BladderStem([noseSplitX, 0.70, 0], [0, 1, 0], bladderMat, brassMat));
    fairingMoldGroup.add(buildAn4BladderStem([tailEndX - 0.025, 0.58, 0], [-1, 0.15, 0], bladderMat, brassMat));
    fairingMoldGroup.add(buildWashoutDrainPort([0.04, 0.11, 0], 0.036, brassMat, steelMat));

    // Removable Left & Right Front Wheel-Well Arch Slide-Core Plugs (zero undercut!)
    const plugGroup = new THREE.Group();
    plugGroup.name = 'modely_wheel_well_arch_plugs';
    const plugSep = 0.014 + split * 0.22;
    for (const sideSign of [-1, 1] as const) {
      const pG = new THREE.Group();
      pG.position.set(
        frontX,
        frontY,
        sideSign * (RECUMBENT_PLATFORM_DATUMS.fairingEnvelope.waistHalfZ + 0.018 + plugSep)
      );
      // Drafted semi-cylindrical wheel-arch core plug
      const plugArch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.288, 0.304, 0.072, 20, 1, false, 0, Math.PI),
        wheelPlugMat
      );
      plugArch.rotation.set(Math.PI / 2, sideSign > 0 ? 0 : Math.PI, Math.PI / 2);
      pG.add(plugArch);

      // Backing flange ring & extraction guide rods
      const backPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.322, 0.322, 0.014, 20, 1, false, 0, Math.PI),
        steelMat
      );
      backPlate.rotation.set(Math.PI / 2, sideSign > 0 ? 0 : Math.PI, Math.PI / 2);
      backPlate.position.z = sideSign * 0.042;
      pG.add(backPlate);

      for (const ang of [0.35, 1.57, 2.79]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.055, 8), boltMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(Math.cos(ang) * 0.306, Math.sin(ang) * 0.306, sideSign * 0.052);
        pG.add(pin);
      }
      plugGroup.add(pG);
    }
    fairingMoldGroup.add(plugGroup);

    // Heated Polycarbonate Canopy Thermoforming Buck (lifts +Y on split!)
    const buckGroup = new THREE.Group();
    buckGroup.name = 'modely_canopy_thermoforming_buck';
    buckGroup.position.y = 0.016 + split * 0.24;

    const addCanopyBubbleBuck = (
      xFront: number,
      xRear: number,
      yBase: number,
      yCrown: number,
      halfZ: number,
      mat: THREE.Material
    ) => {
      const cx = (xFront + xRear) * 0.5;
      const rx = Math.abs(xFront - xRear) * 0.5;
      const ry = Math.max(0.12, yCrown - yBase);
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
        mat
      );
      dome.scale.set(rx, ry, halfZ);
      dome.position.set(cx, yBase, 0);
      buckGroup.add(dome);

      // Heated vacuum-drape platen rim + clamp bolts
      const platen = new THREE.Mesh(
        new THREE.BoxGeometry(rx * 2 + 0.06, 0.026, halfZ * 2 + 0.06),
        steelMat
      );
      platen.position.set(cx, yBase - 0.013, 0);
      buckGroup.add(platen);

      for (const bx of [xFront - 0.05, cx, xRear + 0.05]) {
        for (const sz of [-1, 1]) {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.036, 8), boltMat);
          bolt.position.set(bx, yBase - 0.013, sz * (halfZ + 0.02));
          buckGroup.add(bolt);
        }
      }
    };

    // 1P Pilot Canopy Buck (crown y = 1.03 m)
    addCanopyBubbleBuck(
      0.34,
      -0.48,
      0.64,
      RECUMBENT_PLATFORM_DATUMS.oneSeater.canopyCrownY,
      0.246,
      canopyBuckMat
    );
    // 2P Modular Stoker Canopy Buck (crown y = 1.06 m)
    if (twoSeaterMode) {
      addCanopyBubbleBuck(
        -0.46,
        -1.10,
        0.665,
        RECUMBENT_PLATFORM_DATUMS.twoSeater.rearCanopyCrownY,
        0.242,
        tandemInsertMat
      );
    }

    fairingMoldGroup.add(buckGroup);
  }

  tagNonSolid(root);
  return root;
}
