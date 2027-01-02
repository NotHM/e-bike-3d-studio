import * as THREE from 'three';
import type { AeroBodyStyle, MechanicalFitRule } from '../../types/studio';
import {
  attachHeadlightBeam,
  createCurvedTube,
  createHardwareFasteners,
  createLoftedHull,
  createTubeBetween,
  registerCompartmentSubgroup,
  registerLabelAnchor,
  registerSubgroupExplode,
  type BuildContext,
  type Vec3Tuple,
} from '../geometryHelpers';
import {
  getRecumbentFairingHardpoints,
  getRecumbentRearRackHardpoints,
  RECUMBENT_SHARED_DATUMS,
  type RecumbentFairingHardpoint,
} from './recumbentCoreModule';

export type { AeroBodyStyle };

export interface AeroModularBodyOptions {
  prefix: 'my14' | 'v10';
  style: AeroBodyStyle;
  twoSeater: boolean;
  /** Tandem chassis extension in meters (`0` in 1P, `0.62` in 2P) */
  stretch: number;
  /** `true` for 400V hubless donut rear wheel (`velomobile_10`), `false` for spoked 26" (`model_y_14`) */
  isHublessRear: boolean;
  /** Primary automotive body paint hex (e.g. pearl white `0xeceff4`, crimson `0x9e1b28`, gunmetal `0x1f252e`) */
  primaryColorHex: number;
  /** Two-tone lower tub / contrast accent hex (e.g. warm cream `0xe9e2d0`, ocean teal `0x0f4c5c`, graphite `0x1b2028`) */
  secondaryColorHex: number;
  /** Clean pinstripe / roll-hoop / latch accent hex */
  accentColorHex: number;
}

export interface AeroModularBodyResult {
  style: AeroBodyStyle;
  noseTipX: number;
  tailTipX: number;
  registeredPartIds: string[];
}

export interface QuiltedBucketSeatOptions {
  /** Longitudinal shift (`0` pilot, `-0.61` stoker) */
  dx?: number;
  /** Vertical elevation shift (`0` pilot, `+0.03` stadium stoker) */
  dy?: number;
  /** Main chassis spine Y anchor height */
  spineY?: number;
  /** Rear stay frame anchor X */
  rearAnchorX?: number;
  /** Rear stay frame anchor Y */
  rearAnchorY?: number;
  /** Rear stay frame anchor Z half-span */
  rearAnchorZ?: number;
  /** Contrast stitch piping accent hex */
  accentColorHex?: number;
  /** Optional composite shell backing material */
  shellMat?: THREE.Material;
  /** Optional aluminum seat rail material */
  railMat?: THREE.Material;
  /** Optional machined billet clamp material */
  billetMat?: THREE.Material;
  /** Include full tubular frame rails (default `true` standalone; pass `false` when bolting onto `recumbentCoreModule` rails with `hideDefaultSeats: true`) */
  includeMountRails?: boolean;
}

export interface AeroWheelDiscCoverOptions {
  /** Outer disc material (defaults to satin carbon/graphite) */
  discMat?: THREE.Material;
  /** Flush center hub cap material */
  capMat?: THREE.Material;
  /** Subtle accent pinstripe hex */
  accentColorHex?: number;
  /** Outboard axial clearance offset from wheel centerplane (m, default `0.034`) */
  axialOffsetZ?: number;
}

export interface BrooklandsFlyscreensOptions {
  /** Anodized stanchion / bezel material */
  stanchionMat?: THREE.Material;
  /** Machined billet thumbscrew / foot material */
  billetMat?: THREE.Material;
  /** Tinted polycarbonate flyscreen glass material */
  glassMat?: THREE.Material;
  /** Accent hex for micro stanchion ring */
  accentColorHex?: number;
}

export interface RoofCameraLightMastOptions {
  /** Optional build context so forward micro-LED & rear tail beacon track studio Lights ON/OFF */
  ctx?: BuildContext;
  /** Main airfoil nacelle body material */
  bodyMat?: THREE.Material;
  /** Accent trim hex */
  accentColorHex?: number;
  /** Machined billet collar material */
  billetMat?: THREE.Material;
}

export interface CockpitInteriorOptions {
  ctx: BuildContext;
  style: AeroBodyStyle;
  twoSeater: boolean;
  stretch: number;
  accentColorHex: number;
  /** Open-cockpit flag (lowers dash brow slightly for roadster sightline) */
  isOpenCockpit?: boolean;
  charcoalMat?: THREE.Material;
  trimMat?: THREE.Material;
  billetMat?: THREE.Material;
}

export interface NoseIntakeAndLedOptions {
  ctx: BuildContext;
  style: AeroBodyStyle;
  noseTipX: number;
  noseCenterY: number;
  tailX: number;
  tailY: number;
  tailHalfZ: number;
  accentColorHex: number;
  trimMat: THREE.Material;
  carbonMat: THREE.Material;
  billetMat: THREE.Material;
  /** Attach stalkless fairing wing mirrors onto forward cowl shoulders */
  includeWingMirrors?: boolean;
  mirrorCowlX?: number;
  mirrorCowlY?: number;
  mirrorCowlHalfZ?: number;
  /** Include rear LED brake/turn lightbar */
  includeRearLightbar?: boolean;
}

// ===========================================================================
// CACHED PROCEDURAL TEXTURES (Safe across material.dispose(), Node-safe!)
// ===========================================================================

interface QuiltedTexturePair {
  colorMap: THREE.Texture;
  bumpMap: THREE.Texture;
}

let cachedQuiltedTextures: QuiltedTexturePair | null = null;
const cachedOledTextures = new Map<string, THREE.Texture>();

function tagTier(obj: THREE.Object3D, tier: 'hero' | 'standard' | 'background'): void {
  obj.userData.budgetTier = tier;
}

/**
 * Triangle-lean chamfered rounded box (~180 tris vs ~850 tris for high-seg ExtrudeGeometry)
 * preserving smooth beveled automotive styling while keeping full body kits within 12k–22k tris.
 */
function createLeanRoundedBox(
  w: number,
  h: number,
  d: number,
  radius: number,
  mat: THREE.Material,
  bevel?: number
): THREE.Mesh {
  const b = Math.min(bevel ?? Math.min(w, h, d) * 0.08, Math.min(w, h, d) * 0.22);
  const hw = Math.max(0.004, w * 0.5 - b);
  const hh = Math.max(0.004, h * 0.5 - b);
  const r = Math.max(0.002, Math.min(radius, hw * 0.85, hh * 0.85));
  const innerD = Math.max(0.003, d - b * 2);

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
    depth: innerD,
    bevelEnabled: b > 0.0005,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 1,
    curveSegments: 2,
  });
  geo.translate(0, 0, -innerD * 0.5);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Catmull-Rom / cubic Hermite longitudinal station resampler for 4-tuple stations
 * `[x, a, b, c]`. Eliminates longitudinal polygonal kinks along curved noses,
 * knee blisters, cockpit coamings, and tails so Zebra Class-A curvature stripes
 * flow smoothly across every loft transition.
 */
function smoothStations4(
  pts: Array<[number, number, number, number]>,
  subdivsPerSpan = 2
): Array<[number, number, number, number]> {
  if (pts.length < 3 || subdivsPerSpan <= 1) return pts;
  const out: Array<[number, number, number, number]> = [];
  const n = pts.length;
  const hermite = (p0: number, p1: number, p2: number, p3: number, t: number): number => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };
  for (let i = 0; i < n - 1; i++) {
    const s0 = pts[Math.max(0, i - 1)];
    const s1 = pts[i];
    const s2 = pts[i + 1];
    const s3 = pts[Math.min(n - 1, i + 2)];
    const steps = i === n - 2 ? subdivsPerSpan : subdivsPerSpan;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      if (k === 0) {
        out.push(s1);
      } else {
        // Keep X strictly monotonic linear between station endpoints while Hermite-blending Y/Z profiles
        const x = s1[0] + (s2[0] - s1[0]) * t;
        const a = hermite(s0[1], s1[1], s2[1], s3[1], t);
        const b = hermite(s0[2], s1[2], s2[2], s3[2], t);
        const c = hermite(s0[3], s1[3], s2[3], s3[3], t);
        out.push([x, a, Math.max(a + 0.014, b), Math.max(0.014, c)]);
      }
    }
  }
  out.push(pts[n - 1]);
  return out;
}

/**
 * Cubic Hermite longitudinal resampler for 5-tuple enclosed wheel-bay tail stations
 * `[x, ySkirt, yClear, yCrown, outerZ]`.
 */
function smoothStations5(
  pts: Array<[number, number, number, number, number]>,
  subdivsPerSpan = 2
): Array<[number, number, number, number, number]> {
  if (pts.length < 3 || subdivsPerSpan <= 1) return pts;
  const out: Array<[number, number, number, number, number]> = [];
  const n = pts.length;
  const hermite = (p0: number, p1: number, p2: number, p3: number, t: number): number => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };
  for (let i = 0; i < n - 1; i++) {
    const s0 = pts[Math.max(0, i - 1)];
    const s1 = pts[i];
    const s2 = pts[i + 1];
    const s3 = pts[Math.min(n - 1, i + 2)];
    for (let k = 0; k < subdivsPerSpan; k++) {
      const t = k / subdivsPerSpan;
      if (k === 0) {
        out.push(s1);
      } else {
        const x = s1[0] + (s2[0] - s1[0]) * t;
        const ySk = hermite(s0[1], s1[1], s2[1], s3[1], t);
        const yClr = Math.max(ySk + 0.04, hermite(s0[2], s1[2], s2[2], s3[2], t));
        const yCr = Math.max(yClr + 0.025, hermite(s0[3], s1[3], s2[3], s3[3], t));
        const oZ = Math.max(0.08, hermite(s0[4], s1[4], s2[4], s3[4], t));
        out.push([x, ySk, yClr, yCr, oZ]);
      }
    }
  }
  out.push(pts[n - 1]);
  return out;
}

/**
 * Generates smooth, fine-satin diamond-quilted charcoal Alcantara/leather color & bump
 * textures with crisp diagonal stitch channels and ZERO gritty gravel noise.
 * Falls back to deterministic DataTextures when running in headless Node/Bun audits.
 */
function getQuiltedAlcantaraTextures(): QuiltedTexturePair {
  if (cachedQuiltedTextures) return cachedQuiltedTextures;

  if (typeof document !== 'undefined') {
    try {
      const size = 512;
      const cell = 64; // 8x8 diamond cells per tile

      const colorCanvas = document.createElement('canvas');
      colorCanvas.width = size;
      colorCanvas.height = size;
      const cc = colorCanvas.getContext('2d');

      const bumpCanvas = document.createElement('canvas');
      bumpCanvas.width = size;
      bumpCanvas.height = size;
      const bc = bumpCanvas.getContext('2d');

      if (cc && bc) {
        // Smooth fine satin matte charcoal base (no speckled noise!)
        cc.fillStyle = '#22262f';
        cc.fillRect(0, 0, size, size);

        bc.fillStyle = '#c4c4c4';
        bc.fillRect(0, 0, size, size);

        // Soft pillow-domed radial cushion sheen inside every diamond cell
        for (let row = -1; row <= size / cell + 1; row++) {
          for (let col = -1; col <= size / cell + 1; col++) {
            const cx = col * cell + (row % 2 === 0 ? 0 : cell * 0.5);
            const cy = row * (cell * 0.5);
            const cg = cc.createRadialGradient(cx, cy - 3, 2, cx, cy, cell * 0.48);
            cg.addColorStop(0, 'rgba(62, 68, 82, 0.45)');
            cg.addColorStop(0.65, 'rgba(34, 38, 47, 0.12)');
            cg.addColorStop(1, 'rgba(14, 17, 22, 0.52)');
            cc.fillStyle = cg;
            cc.beginPath();
            cc.moveTo(cx, cy - cell * 0.5);
            cc.lineTo(cx + cell * 0.5, cy);
            cc.lineTo(cx, cy + cell * 0.5);
            cc.lineTo(cx - cell * 0.5, cy);
            cc.closePath();
            cc.fill();

            const bg = bc.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.48);
            bg.addColorStop(0, '#dcdcdc');
            bg.addColorStop(0.75, '#a8a8a8');
            bg.addColorStop(1, '#3e3e3e');
            bc.fillStyle = bg;
            bc.beginPath();
            bc.moveTo(cx, cy - cell * 0.5);
            bc.lineTo(cx + cell * 0.5, cy);
            bc.lineTo(cx, cy + cell * 0.5);
            bc.lineTo(cx - cell * 0.5, cy);
            bc.closePath();
            bc.fill();
          }
        }

        // Clean recessed diagonal seam grooves + fine tailored contrast stitches
        cc.lineCap = 'round';
        bc.lineCap = 'round';
        for (let offset = -size; offset <= size * 2; offset += cell) {
          // Dark seam tuck channel
          cc.strokeStyle = '#11141a';
          cc.lineWidth = 3.2;
          cc.setLineDash([]);
          cc.beginPath();
          cc.moveTo(offset, 0);
          cc.lineTo(offset + size, size);
          cc.moveTo(offset + size, 0);
          cc.lineTo(offset, size);
          cc.stroke();

          // Bump trough along seam
          bc.strokeStyle = '#242424';
          bc.lineWidth = 4.2;
          bc.setLineDash([]);
          bc.beginPath();
          bc.moveTo(offset, 0);
          bc.lineTo(offset + size, size);
          bc.moveTo(offset + size, 0);
          bc.lineTo(offset, size);
          bc.stroke();

          // Delicate satin slate dashed thread stitch
          cc.strokeStyle = '#5a6475';
          cc.lineWidth = 1.25;
          cc.setLineDash([4.5, 4.5]);
          cc.beginPath();
          cc.moveTo(offset, 0);
          cc.lineTo(offset + size, size);
          cc.moveTo(offset + size, 0);
          cc.lineTo(offset, size);
          cc.stroke();
        }
        cc.setLineDash([]);

        const colorMap = new THREE.CanvasTexture(colorCanvas);
        colorMap.colorSpace = THREE.SRGBColorSpace;
        colorMap.wrapS = THREE.RepeatWrapping;
        colorMap.wrapT = THREE.RepeatWrapping;
        colorMap.repeat.set(2.2, 2.2);
        colorMap.anisotropy = 4;
        colorMap.needsUpdate = true;

        const bumpMap = new THREE.CanvasTexture(bumpCanvas);
        bumpMap.wrapS = THREE.RepeatWrapping;
        bumpMap.wrapT = THREE.RepeatWrapping;
        bumpMap.repeat.set(2.2, 2.2);
        bumpMap.anisotropy = 4;
        bumpMap.needsUpdate = true;

        cachedQuiltedTextures = { colorMap, bumpMap };
        return cachedQuiltedTextures;
      }
    } catch {
      // Fall through to deterministic DataTexture fallback
    }
  }

  // Deterministic headless Node/Bun diamond-quilt DataTexture fallback
  const size = 64;
  const colorData = new Uint8Array(size * size * 4);
  const bumpData = new Uint8Array(size * size * 4);
  const period = 16;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = ((x + y) % period) / period;
      const v = (((x - y) % period) + period) % period / period;
      const du = Math.min(u, 1 - u);
      const dv = Math.min(v, 1 - v);
      const dSeam = Math.min(du, dv);

      // Smooth pillow dome height (0 at seam, 1 at diamond center)
      const dome = Math.min(1, Math.pow(dSeam * 2.2, 0.55));
      const isStitch = dSeam < 0.055 && ((x + y) % 4 < 2);

      const baseR = isStitch ? 92 : Math.round(24 + dome * 20);
      const baseG = isStitch ? 100 : Math.round(28 + dome * 22);
      const baseB = isStitch ? 114 : Math.round(35 + dome * 26);
      const bumpVal = Math.round(45 + dome * 175);

      const idx = (y * size + x) * 4;
      colorData[idx] = baseR;
      colorData[idx + 1] = baseG;
      colorData[idx + 2] = baseB;
      colorData[idx + 3] = 255;

      bumpData[idx] = bumpVal;
      bumpData[idx + 1] = bumpVal;
      bumpData[idx + 2] = bumpVal;
      bumpData[idx + 3] = 255;
    }
  }

  const colorMap = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.RepeatWrapping;
  colorMap.repeat.set(2.2, 2.2);
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.DataTexture(bumpData, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2.2, 2.2);
  bumpMap.needsUpdate = true;

  cachedQuiltedTextures = { colorMap, bumpMap };
  return cachedQuiltedTextures;
}

/**
 * Clean 512x256 white-label automotive OLED glass instrument cluster CanvasTexture
 * with deterministic DataTexture fallback for headless Node/Bun execution.
 */
function getAeroOledClusterTexture(
  style: AeroBodyStyle,
  twoSeater: boolean,
  accentColorHex: number
): THREE.Texture {
  const key = `${style}_${twoSeater ? '2p' : '1p'}_${accentColorHex.toString(16)}`;
  const existing = cachedOledTextures.get(key);
  if (existing) return existing;

  const styleLabels: Record<AeroBodyStyle, string> = {
    panoramic: 'PANORAMIC AERO',
    roadster: 'OPEN ROADSTER',
    streamliner: 'STREAMLINER POD',
    touring: 'EXPEDITION TOUR',
  };
  const accentCss = `#${accentColorHex.toString(16).padStart(6, '0')}`;

  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 256;
      const c = canvas.getContext('2d');
      if (c) {
        c.fillStyle = '#080c13';
        c.fillRect(0, 0, 512, 256);

        c.strokeStyle = '#1e293b';
        c.lineWidth = 3;
        c.strokeRect(8, 8, 496, 240);

        // Top telemetry header
        c.fillStyle = '#0f1623';
        c.fillRect(10, 10, 492, 36);
        c.fillStyle = accentCss;
        c.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
        c.textAlign = 'left';
        c.fillText(`${styleLabels[style]} · ${twoSeater ? '2P' : '1P'}`, 24, 34);
        c.fillStyle = '#94a3b8';
        c.textAlign = 'right';
        c.fillText('HVAC 70°F · REGEN', 488, 34);

        // Primary speed display
        c.textAlign = 'left';
        c.fillStyle = '#f8fafc';
        c.font = '700 92px system-ui, -apple-system, sans-serif';
        c.fillText('34', 28, 150);
        c.fillStyle = '#94a3b8';
        c.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
        c.fillText('MPH', 140, 148);

        // Right-column battery SOC & range
        c.fillStyle = '#e2e8f0';
        c.font = '700 28px ui-monospace, SFMono-Regular, Menlo, monospace';
        c.fillText('94% SOC', 274, 102);
        c.fillStyle = accentCss;
        c.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
        c.fillText(twoSeater ? '132 MI · 16 Wh/mi' : '148 MI · 13 Wh/mi', 274, 138);

        // Segmented SOC + bi-directional regen/power bar
        c.fillStyle = '#162030';
        c.fillRect(28, 178, 456, 22);
        c.fillStyle = '#10b981';
        c.fillRect(32, 182, 142, 14);
        c.fillStyle = accentCss;
        c.fillRect(182, 182, 266, 14);

        // Bottom strip
        c.fillStyle = '#64748b';
        c.font = '600 15px ui-monospace, SFMono-Regular, Menlo, monospace';
        c.fillText('NAV READY   ·   DRIVE MODE: AERO   ·   LIGHTS AUTO', 28, 228);

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        cachedOledTextures.set(key, tex);
        return tex;
      }
    } catch {
      // Fall through to DataTexture fallback
    }
  }

  const data = new Uint8Array(64 * 32 * 4);
  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 64; x++) {
      const idx = (y * 64 + x) * 4;
      const isBar = y >= 22 && y <= 25 && x >= 4 && x <= 56;
      data[idx] = isBar ? 56 : 12;
      data[idx + 1] = isBar ? 189 : 20;
      data[idx + 2] = isBar ? 248 : 32;
      data[idx + 3] = 255;
    }
  }
  const fallback = new THREE.DataTexture(data, 64, 32, THREE.RGBAFormat, THREE.UnsignedByteType);
  fallback.colorSpace = THREE.SRGBColorSpace;
  fallback.needsUpdate = true;
  cachedOledTextures.set(key, fallback);
  return fallback;
}

// ===========================================================================
// CLASS-A COMPOUND-CURVED CROSS-SECTION GENERATORS
// ===========================================================================

/**
 * 44-segment Class-A automotive superellipse cross-section in YZ spanning
 * belly `yBot` to upper crown `yTop` with half-width `halfZ`.
 */
function classAFuselageSectionYZ(
  yBot: number,
  yTop: number,
  halfZ: number,
  segs = 44,
  opts?: { flatBottomPow?: number; crownPow?: number; shoulderCrease?: number }
): Array<[number, number]> {
  const cy = (yBot + yTop) * 0.5;
  const ry = Math.max(0.012, (yTop - yBot) * 0.5);
  const hz = Math.max(0.012, halfZ);
  const botPow = opts?.flatBottomPow ?? 0.64;
  const topPow = opts?.crownPow ?? 0.88;
  const crease = opts?.shoulderCrease ?? 0.04;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const yPow = ca < 0 ? botPow : topPow;
    const zPow = ca < 0 ? 0.72 : 0.84;
    const shoulder = crease > 0 ? Math.exp(-Math.pow((ca - 0.25) / 0.32, 2)) * crease : 0;
    const y = cy + Math.sign(ca) * Math.pow(Math.abs(ca), yPow) * ry;
    const z = Math.sign(sa) * Math.pow(Math.abs(sa), zPow) * hz * (1 + shoulder);
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Seamless 44-vertex open-top U-tub cross-section with flat automotive undertray,
 * sculpted flared fenders/flanks, and rolled cockpit coaming sills.
 */
function classAOpenTubSectionYZ(
  yBot: number,
  ySill: number,
  halfZ: number,
  wall = 0.016,
  arcSteps = 22
): Array<[number, number]> {
  const ry = Math.max(0.028, ySill - yBot);
  const hz = Math.max(0.05, halfZ);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * hz;
    const y = ySill - Math.pow(Math.sin(theta), 0.34) * ry;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.03, hz - wall);
  const effWallY = Math.min(wall * 0.74, ry * 0.44);
  const innerRy = Math.max(0.014, ry - effWallY);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill - Math.pow(Math.sin(theta), 0.34) * innerRy;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Smooth compound-curved flush-seated clear-cast UV-epoxy / thermoformed polycarbonate
 * canopy, windshield, or Targa arch section in YZ.
 */
function classACanopyArchSectionYZ(
  ySill: number,
  yCrown: number,
  halfZ: number,
  wall = 0.008,
  arcSteps = 22,
  archPow = 0.84
): Array<[number, number]> {
  const rise = Math.max(0.014, yCrown - ySill);
  const hz = Math.max(0.03, halfZ);
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * hz;
    const y = ySill + Math.pow(Math.sin(theta), archPow) * rise;
    pts.push([y, z]);
  }
  const innerZ = Math.max(0.018, hz - wall);
  const innerRise = Math.max(0.006, rise - wall);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerZ;
    const y = ySill + Math.pow(Math.sin(theta), archPow) * innerRise;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Open-bottom inverted-U aerodynamic tail section that smoothly encloses BOTH spoked 26"
 * and 200 mm hubless donut rear wheels from top and flanks while leaving an unobstructed
 * open underside wheel bay (zero solid floor cutting through the rear tire!).
 */
function classARearWheelArchSectionYZ(
  ySkirtBot: number,
  yWheelClear: number,
  yCrown: number,
  outerHalfZ: number,
  innerHalfZ: number,
  arcSteps = 16
): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  const oZ = Math.max(innerHalfZ + 0.022, outerHalfZ);
  const topRise = Math.max(0.04, yCrown - ySkirtBot);
  // Outer continuous arch from +Z bottom skirt -> top crown -> -Z bottom skirt
  for (let i = 0; i <= arcSteps; i++) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * oZ;
    const y = ySkirtBot + Math.pow(Math.sin(theta), 0.52) * topRise;
    pts.push([y, z]);
  }
  // Inner wheel-bay arch returning from -Z -> +Z above yWheelClear
  const inRise = Math.max(0.02, yWheelClear - ySkirtBot);
  for (let i = arcSteps; i >= 0; i--) {
    const theta = (i / arcSteps) * Math.PI;
    const z = Math.cos(theta) * innerHalfZ;
    const y = ySkirtBot + Math.pow(Math.sin(theta), 0.28) * inRise;
    pts.push([y, z]);
  }
  return pts;
}

/**
 * Sculpted side wheel-blister arch section for streamliner front 20" skirted wheel wells.
 * Built in local YZ for one side (`sideSign = +1 | -1`), bridging cleanly from the inner
 * fuselage flank (`zInner`) out and over the 20" wheel (`zOuter`, `yCrown`) down to the
 * skirted fender lip (`ySkirtBot`), leaving an open wheel cavity underneath!
 */
function classASideFenderBlisterYZ(
  sideSign: 1 | -1,
  zInner: number,
  zOuter: number,
  ySkirtBot: number,
  yWheelClear: number,
  yCrown: number,
  wall = 0.012,
  steps = 16
): Array<[number, number]> {
  const zIn = sideSign * zInner;
  const zOut = sideSign * zOuter;
  const peakLift = Math.max(0.02, yCrown - (yWheelClear * 0.52 + ySkirtBot * 0.48));

  // Smooth G2-continuous outer Class-A teardrop pontoon arch (zero flat brick crease!)
  const outer: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const z = zIn + (zOut - zIn) * (0.5 - 0.5 * Math.cos(t * Math.PI));
    const baseLine = yWheelClear * (1 - t) + ySkirtBot * t;
    const dome = Math.pow(Math.max(0, Math.sin(Math.pow(t, 0.88) * Math.PI)), 0.68);
    const y = baseLine + dome * peakLift;
    outer.push([y, z]);
  }

  // Uniform-normal inward offset (12mm molded carbon wall thickness) -> hollow teardrop cavity!
  const inner: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const pPrev = outer[Math.max(0, i - 1)];
    const pNext = outer[Math.min(steps, i + 1)];
    const ty = pNext[0] - pPrev[0];
    const tz = pNext[1] - pPrev[1];
    const len = Math.hypot(ty, tz) || 1;
    // Inward unit normal into wheel well: (-sideSign*tz, +sideSign*ty) / len
    const ny = (-sideSign * tz) / len;
    const nz = (sideSign * ty) / len;
    const [oy, oz] = outer[i];
    const iy = Math.max(ySkirtBot, oy + ny * wall);
    const izAbs = Math.max(zInner, Math.abs(oz + nz * wall));
    inner.push([iy, sideSign * izAbs]);
  }

  const pts: Array<[number, number]> = [...outer];
  for (let i = steps; i >= 0; i--) {
    pts.push(inner[i]);
  }
  return pts;
}

// ===========================================================================
// 1. REUSABLE SUB-COMPONENT: DIAMOND-QUILTED BOLSTERED BUCKET SEAT
// ===========================================================================

/**
 * Sculpted ergonomic bolstered bucket seat featuring procedural diamond-quilted
 * matte charcoal Alcantara/leather (`roughness: 0.82`, zero gravel noise), contoured
 * thigh & rib lateral bolsters, lumbar pillow, adjustable headrest, carbon backing
 * shell, and modular aluminum rails bolting directly onto `RECUMBENT_SHARED_DATUMS`.
 */
export function createQuiltedBucketSeat(opts: QuiltedBucketSeatOptions = {}): THREE.Group {
  const dx = opts.dx ?? 0;
  const dy = opts.dy ?? 0;
  const spineY = opts.spineY ?? 0.285;
  const rearAnchorX = opts.rearAnchorX ?? -0.42 + dx;
  const rearAnchorY = opts.rearAnchorY ?? 0.56;
  const rearAnchorZ = opts.rearAnchorZ ?? 0.055;
  const accentHex = opts.accentColorHex ?? 0x94a3b8;

  const seatG = new THREE.Group();
  seatG.name = 'quilted_bucket_seat';

  const { colorMap, bumpMap } = getQuiltedAlcantaraTextures();

  const quiltedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: colorMap,
    bumpMap,
    bumpScale: 0.0022,
    roughness: 0.82,
    metalness: 0.04,
  });
  const bolsterMat = new THREE.MeshStandardMaterial({
    color: 0x1d2129,
    roughness: 0.78,
    metalness: 0.05,
  });
  const pipingMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.42,
    metalness: 0.36,
  });
  const shellMat =
    opts.shellMat ??
    new THREE.MeshPhysicalMaterial({
      color: 0x1b2029,
      roughness: 0.36,
      metalness: 0.24,
      clearcoat: 0.48,
      clearcoatRoughness: 0.2,
    });
  const railMat =
    opts.railMat ??
    new THREE.MeshStandardMaterial({
      color: 0x1c2028,
      metalness: 0.72,
      roughness: 0.42,
    });
  const billetMat =
    opts.billetMat ??
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.3,
    });

  // A) Modular rail mounting hardware
  // When standalone (`includeMountRails !== false`), build full tubular rails + spine clamp.
  // When mounted onto `recumbentCoreModule` (`hideDefaultSeats: true`), bolt cleanly onto the
  // existing frame rails with machined quick-release saddle clamps (0 mm gap, 0 duplicate coplanar rails!).
  const includeMountRails = opts.includeMountRails ?? true;
  const railFront: [number, number] = [0.08 + dx, 0.312 + dy];
  const railMid: [number, number] = [-0.12 + dx, 0.292 + dy];
  const railHip: [number, number] = [-0.24 + dx, 0.35 + dy];
  const railTop: [number, number] = [-0.52 + dx, 0.605 + dy];
  const strutAttach: [number, number] = [-0.4 + dx, 0.51 + dy];

  if (includeMountRails) {
    ([-0.132, 0.132] as const).forEach((rz) => {
      const rail = createCurvedTube(
        [
          [railFront[0], railFront[1], rz],
          [railMid[0], railMid[1], rz],
          [railHip[0], railHip[1], rz],
          [railTop[0], railTop[1], rz * 0.86],
        ],
        0.0095,
        railMat,
        12,
        7
      );
      tagTier(rail, 'hero');
      seatG.add(rail);

      seatG.add(
        createTubeBetween(
          [railMid[0], spineY, 0],
          [railMid[0], railMid[1], rz],
          0.0095,
          railMat,
          7,
          false
        )
      );
      seatG.add(
        createTubeBetween(
          [rearAnchorX, rearAnchorY, Math.sign(rz) * rearAnchorZ],
          [strutAttach[0], strutAttach[1], rz * 0.9],
          0.009,
          railMat,
          7,
          false
        )
      );
    });

    seatG.add(
      createTubeBetween(
        [railFront[0], railFront[1], -0.132],
        [railFront[0], railFront[1], 0.132],
        0.0088,
        railMat,
        7,
        false
      )
    );
    seatG.add(
      createTubeBetween(
        [railTop[0], railTop[1], -0.114],
        [railTop[0], railTop[1], 0.114],
        0.0088,
        railMat,
        7,
        false
      )
    );
    const spineClamp = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, Math.max(0.028, Math.abs(railMid[1] - spineY) + 0.022), 0.062),
      billetMat
    );
    spineClamp.position.set(railMid[0], (railMid[1] + spineY) * 0.5, 0);
    tagTier(spineClamp, 'standard');
    seatG.add(spineClamp);
  } else {
    // Low-profile cylindrical quick-release mounting collars gripping the shared frame seat rails (0 Z-fighting!)
    ([-0.132, 0.132] as const).forEach((rz) => {
      const fwdClip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0125, 0.0125, 0.024, 8),
        billetMat
      );
      fwdClip.rotation.z = Math.PI / 2;
      fwdClip.position.set(0.02 + dx, 0.304 + dy, rz);
      tagTier(fwdClip, 'standard');
      seatG.add(fwdClip);

      const upperClip = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0125, 0.0125, 0.024, 8),
        billetMat
      );
      upperClip.rotation.z = Math.PI / 2 + 0.72;
      upperClip.position.set(-0.36 + dx, 0.46 + dy, rz * 0.92);
      tagTier(upperClip, 'standard');
      seatG.add(upperClip);
    });
  }

  // B) Sculpted Composite Monocoque Backing Shell (pan + reclined backrest)
  const panRotZ = -0.14;
  const backRotZ = 0.84;

  const panShell = new THREE.Mesh(new THREE.BoxGeometry(0.312, 0.015, 0.236), shellMat);
  panShell.position.set(-0.048 + dx, 0.31 + dy, 0);
  panShell.rotation.z = panRotZ;
  panShell.castShadow = true;
  tagTier(panShell, 'hero');
  seatG.add(panShell);

  const backShell = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.418, 0.228), shellMat);
  backShell.position.set(-0.358 + dx, 0.464 + dy, 0);
  backShell.rotation.z = backRotZ;
  backShell.castShadow = true;
  tagTier(backShell, 'hero');
  seatG.add(backShell);

  // C) Diamond-Quilted Matte Charcoal Alcantara Cushions (seat pan + reclined backrest)
  const panCushion = createLeanRoundedBox(0.295, 0.032, 0.228, 0.014, quiltedMat, 0.006);
  panCushion.position.set(-0.04 + dx, 0.326 + dy, 0);
  panCushion.rotation.z = panRotZ;
  tagTier(panCushion, 'hero');
  seatG.add(panCushion);

  // Ergonomic front under-thigh support roll
  const thighRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.022, 0.022, 0.245, 10),
    bolsterMat
  );
  thighRoll.rotation.x = Math.PI / 2;
  thighRoll.position.set(0.106 + dx, 0.312 + dy, 0);
  thighRoll.castShadow = true;
  tagTier(thighRoll, 'hero');
  seatG.add(thighRoll);

  // Reclined diamond-quilted backrest center panel (width 0.212 -> z=±0.106, >= 4 mm clear of ±0.110 hubless pivot boss!)
  const backCushion = createLeanRoundedBox(0.032, 0.395, 0.212, 0.014, quiltedMat, 0.006);
  backCushion.position.set(-0.336 + dx, 0.476 + dy, 0);
  backCushion.rotation.z = backRotZ;
  tagTier(backCushion, 'hero');
  seatG.add(backCushion);

  // Sculpted ergonomic lumbar pillow bridging pan-to-backrest transition
  const lumbarPillow = createLeanRoundedBox(0.04, 0.108, 0.208, 0.016, bolsterMat, 0.007);
  lumbarPillow.position.set(-0.212 + dx, 0.37 + dy, 0);
  lumbarPillow.rotation.z = backRotZ - 0.14;
  tagTier(lumbarPillow, 'hero');
  seatG.add(lumbarPillow);

  // D) Sculpted Side Thigh & Upper Rib Bolsters + Fine Contrast Stitch Piping
  ([-1, 1] as const).forEach((side) => {
    const thighBolster = createLeanRoundedBox(0.285, 0.048, 0.042, 0.015, bolsterMat, 0.006);
    thighBolster.position.set(-0.042 + dx, 0.344 + dy, side * 0.132);
    thighBolster.rotation.z = panRotZ;
    thighBolster.rotation.x = -side * 0.14;
    tagTier(thighBolster, 'hero');
    seatG.add(thighBolster);

    const panPiping = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0028, 0.0028, 0.245, 6),
      pipingMat
    );
    panPiping.rotation.z = Math.PI / 2 + panRotZ;
    panPiping.position.set(-0.04 + dx, 0.366 + dy, side * 0.114);
    tagTier(panPiping, 'standard');
    seatG.add(panPiping);

    const ribBolster = createLeanRoundedBox(0.052, 0.355, 0.04, 0.015, bolsterMat, 0.006);
    ribBolster.position.set(-0.324 + dx, 0.488 + dy, side * 0.136);
    ribBolster.rotation.z = backRotZ;
    ribBolster.rotation.y = side * 0.16;
    tagTier(ribBolster, 'hero');
    seatG.add(ribBolster);

    const backPiping = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0028, 0.0028, 0.31, 6),
      pipingMat
    );
    backPiping.position.set(-0.304 + dx, 0.496 + dy, side * 0.113);
    backPiping.rotation.z = backRotZ;
    tagTier(backPiping, 'standard');
    seatG.add(backPiping);
  });

  // E) Contoured Adjustable Headrest on Twin Brushed-Metal Slide Posts
  ([-0.044, 0.044] as const).forEach((pz) => {
    seatG.add(
      createTubeBetween(
        [-0.465 + dx, 0.568 + dy, pz],
        [-0.515 + dx, 0.628 + dy, pz],
        0.0055,
        billetMat,
        6,
        false
      )
    );
  });

  const headrestCore = createLeanRoundedBox(0.046, 0.11, 0.175, 0.018, bolsterMat, 0.007);
  headrestCore.position.set(-0.515 + dx, 0.635 + dy, 0);
  headrestCore.rotation.z = 0.62;
  tagTier(headrestCore, 'hero');
  seatG.add(headrestCore);

  const headrestQuiltInsert = createLeanRoundedBox(0.014, 0.078, 0.122, 0.006, quiltedMat, 0.0025);
  headrestQuiltInsert.position.set(-0.493 + dx, 0.648 + dy, 0);
  headrestQuiltInsert.rotation.z = 0.62;
  tagTier(headrestQuiltInsert, 'hero');
  seatG.add(headrestQuiltInsert);

  return seatG;
}

// ===========================================================================
// 2. REUSABLE SUB-COMPONENT: SNAP-ON CARBON AERO WHEEL DISC COVER
// ===========================================================================

/**
 * Lightweight slightly-domed satin-carbon aerodynamic snap-on wheel disc cover with
 * flush anodized center hub cap, micro accent ring, and recessed valve-stem access notch.
 * Offset cleanly outboard along `sideSign * Z` to prevent spoke/rim Z-fighting.
 */
export function createAeroWheelDiscCover(
  radius: number,
  sideSign: 1 | -1,
  opts: AeroWheelDiscCoverOptions = {}
): THREE.Group {
  const g = new THREE.Group();
  g.name = `aero_wheel_disc_${sideSign > 0 ? 'l' : 'r'}`;

  const rOuter = Math.max(0.12, radius);
  const domeDepth = Math.min(0.016, rOuter * 0.068);
  const axialZ = opts.axialOffsetZ ?? 0.034;

  const discMat =
    opts.discMat ??
    new THREE.MeshPhysicalMaterial({
      color: 0x1b2029,
      metalness: 0.34,
      roughness: 0.44,
      clearcoat: 0.56,
      clearcoatRoughness: 0.18,
    });
  const capMat =
    opts.capMat ??
    new THREE.MeshStandardMaterial({
      color: 0x333c4a,
      metalness: 0.86,
      roughness: 0.28,
    });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts.accentColorHex ?? 0x94a3b8,
    metalness: 0.72,
    roughness: 0.28,
  });
  const notchMat = new THREE.MeshStandardMaterial({
    color: 0x0e1116,
    metalness: 0.12,
    roughness: 0.86,
  });

  // Slightly domed aerodynamic disc profile (Lathe revolved around Y then rotated onto Z axis)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(rOuter * 0.18, domeDepth * 0.96),
    new THREE.Vector2(rOuter * 0.38, domeDepth * 0.86),
    new THREE.Vector2(rOuter * 0.64, domeDepth * 0.6),
    new THREE.Vector2(rOuter * 0.88, domeDepth * 0.26),
    new THREE.Vector2(rOuter, 0.002),
    new THREE.Vector2(rOuter, -0.0025),
    new THREE.Vector2(rOuter * 0.88, domeDepth * 0.26 - 0.0035),
    new THREE.Vector2(rOuter * 0.18, domeDepth * 0.96 - 0.0035),
    new THREE.Vector2(rOuter * 0.18, domeDepth * 0.96),
  ];
  const discGeo = new THREE.LatheGeometry(profile, 28);
  discGeo.rotateX(sideSign > 0 ? Math.PI / 2 : -Math.PI / 2);
  discGeo.computeVertexNormals();
  const discMesh = new THREE.Mesh(discGeo, discMat);
  discMesh.position.z = sideSign * axialZ;
  discMesh.castShadow = true;
  discMesh.receiveShadow = true;
  tagTier(discMesh, 'hero');
  g.add(discMesh);

  // Flush anodized center hub cap puck (+2 mm proud of dome apex, 0 Z-fighting)
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(rOuter * 0.2, rOuter * 0.215, 0.006, 18),
    capMat
  );
  cap.rotation.x = Math.PI / 2;
  cap.position.z = sideSign * (axialZ + domeDepth * 0.98);
  tagTier(cap, 'standard');
  g.add(cap);

  // Crisp subtle aerodynamic perimeter accent ring
  const ring = new THREE.Mesh(new THREE.TorusGeometry(rOuter * 0.84, 0.0026, 6, 28), accentMat);
  ring.position.z = sideSign * (axialZ + domeDepth * 0.34 + 0.002);
  tagTier(ring, 'standard');
  g.add(ring);

  // Recessed valve-stem access notch pocket + micro snap-flap bezel at 6 o'clock
  const valveY = -rOuter * 0.74;
  const valveZ = sideSign * (axialZ + domeDepth * 0.44 + 0.0022);
  const valveNotch = createLeanRoundedBox(0.022, 0.032, 0.004, 0.006, notchMat, 0.001);
  valveNotch.position.set(0, valveY, valveZ);
  tagTier(valveNotch, 'standard');
  g.add(valveNotch);

  const valveTrim = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.005, 0.003), capMat);
  valveTrim.position.set(0, valveY + 0.016, valveZ + sideSign * 0.001);
  tagTier(valveTrim, 'standard');
  g.add(valveTrim);

  return g;
}

// ===========================================================================
// 3. REUSABLE SUB-COMPONENT: TWIN CURVED AERO FLYSCREENS (ROADSTER)
// ===========================================================================

/**
 * Twin curved frameless retro-modern polycarbonate aero wind deflectors mounted on
 * CNC anodized stanchions with machined thumbscrews and lower U-channel bezels.
 * Swept cleanly rearward in X so airflow deflects over the open-cockpit pilot(s).
 */
export function createBrooklandsFlyscreens(
  x: number,
  y: number,
  zHalf: number,
  opts: BrooklandsFlyscreensOptions = {}
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'curved_aero_flyscreens';

  const stanchionMat =
    opts.stanchionMat ??
    new THREE.MeshStandardMaterial({
      color: 0x3b4350,
      metalness: 0.88,
      roughness: 0.26,
    });
  const billetMat =
    opts.billetMat ??
    new THREE.MeshStandardMaterial({
      color: 0xd8e0ea,
      metalness: 0.94,
      roughness: 0.22,
    });
  const glassMat =
    opts.glassMat ??
    new THREE.MeshPhysicalMaterial({
      color: 0x162536,
      metalness: 0.05,
      roughness: 0.1,
      transparent: true,
      opacity: 0.3,
      clearcoat: 0.42,
      clearcoatRoughness: 0.1,
      ior: 1.52,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts.accentColorHex ?? 0xc8a97e,
    metalness: 0.74,
    roughness: 0.28,
  });

  const paneHalfW = Math.min(0.088, zHalf * 0.42);
  const paneCenterZ = Math.min(zHalf * 0.48, paneHalfW + 0.016);

  ([-1, 1] as const).forEach((side) => {
    const cz = side * paneCenterZ;
    const screenG = new THREE.Group();
    screenG.position.set(x, y, cz);
    g.add(screenG);

    // Swept compound-curved polycarbonate blade (lofted across 5 longitudinal stations -> swept rearward ~125 mm!)
    const stations: Array<{ x: number; points: Array<[number, number]> }> = [
      { x: 0.056, points: classACanopyArchSectionYZ(0.008, 0.022, paneHalfW * 0.78, 0.005, 10, 0.78) },
      { x: 0.024, points: classACanopyArchSectionYZ(0.036, 0.068, paneHalfW * 0.94, 0.005, 10, 0.78) },
      { x: -0.016, points: classACanopyArchSectionYZ(0.072, 0.114, paneHalfW, 0.005, 10, 0.78) },
      { x: -0.058, points: classACanopyArchSectionYZ(0.104, 0.148, paneHalfW * 0.92, 0.005, 10, 0.78) },
      { x: -0.088, points: classACanopyArchSectionYZ(0.122, 0.158, paneHalfW * 0.72, 0.005, 10, 0.78) },
    ];
    const blade = createLoftedHull(stations, true, glassMat);
    blade.castShadow = false;
    tagTier(blade, 'hero');
    screenG.add(blade);

    // Lower curved anodized U-channel bezel hugging the forward base of the curved screen
    const bezel = createCurvedTube(
      [
        [0.052, 0.014, -paneHalfW * 0.82],
        [0.058, 0.022, 0],
        [0.052, 0.014, paneHalfW * 0.82],
      ],
      0.0046,
      stanchionMat,
      10,
      6
    );
    tagTier(bezel, 'standard');
    screenG.add(bezel);

    // Twin machined CNC billet stanchion posts descending 18 mm into the cowl deck (0 mm air gap!)
    ([-1, 1] as const).forEach((sz) => {
      const postZ = sz * paneHalfW * 0.82;
      // Base foot flange seated flush into cowl surface
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.02, 10), billetMat);
      foot.position.set(0.036, -0.004, postZ);
      tagTier(foot, 'standard');
      screenG.add(foot);

      // Angled CNC stanchion arm clamping screen side edge
      screenG.add(
        createTubeBetween(
          [0.036, 0.004, postZ],
          [-0.012, 0.078, postZ * 1.06],
          0.0052,
          stanchionMat,
          8,
          false
        )
      );

      // Knurled billet tension thumbscrew knob + micro accent washer
      const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 10), billetMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(-0.012, 0.078, postZ * 1.06 + sz * 0.007);
      tagTier(knob, 'standard');
      screenG.add(knob);

      const washer = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0014, 5, 10), accentMat);
      washer.position.set(-0.012, 0.078, postZ * 1.06 + sz * 0.002);
      tagTier(washer, 'standard');
      screenG.add(washer);
    });
  });

  return g;
}

// ===========================================================================
// 4. REUSABLE SUB-COMPONENT: STRUCTURAL TWIN ROLLOVER HOOPS
// ===========================================================================

/**
 * Twin structural tubular rollover hoops braced cleanly behind the seat headrests
 * with CNC welded collar gussets and angled rear diagonal compression struts.
 */
export function createTwinRollHoops(
  x: number,
  yBase: number,
  height: number,
  zHalf: number,
  accentMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'twin_roll_hoops';

  const collarMat = new THREE.MeshStandardMaterial({
    color: 0x262c36,
    metalness: 0.78,
    roughness: 0.34,
  });
  const billetMat = new THREE.MeshStandardMaterial({
    color: 0xd4dce6,
    metalness: 0.92,
    roughness: 0.24,
  });

  const h = Math.max(0.16, height);
  const hoopHalfSpan = Math.min(0.088, zHalf * 0.43);
  const hoopCenterZ = Math.min(zHalf * 0.52, hoopHalfSpan + 0.018);

  ([-1, 1] as const).forEach((side) => {
    const cz = side * hoopCenterZ;
    const zIn = cz - side * hoopHalfSpan;
    const zOut = cz + side * hoopHalfSpan;

    // Continuous horseshoe structural rollover arch (embeds 16 mm into deck for watertight union)
    const arch = createCurvedTube(
      [
        [x, yBase - 0.016, zIn],
        [x, yBase + h * 0.62, zIn + side * 0.004],
        [x - 0.008, yBase + h * 0.94, cz - side * hoopHalfSpan * 0.45],
        [x - 0.012, yBase + h, cz],
        [x - 0.008, yBase + h * 0.94, cz + side * hoopHalfSpan * 0.45],
        [x, yBase + h * 0.62, zOut - side * 0.004],
        [x, yBase - 0.016, zOut],
      ],
      0.0145,
      accentMat,
      20,
      9
    );
    tagTier(arch, 'hero');
    g.add(arch);

    // Welded machined collar bases anchoring both legs into the rear deck bulkhead
    [zIn, zOut].forEach((lz) => {
      const baseCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0195, 0.0225, 0.02, 12),
        collarMat
      );
      baseCollar.position.set(x, yBase + 0.004, lz);
      tagTier(baseCollar, 'standard');
      g.add(baseCollar);
    });

    // Rearward angled structural brace strut + apex weld gusset collar
    const braceTop: Vec3Tuple = [x - 0.012, yBase + h * 0.92, cz];
    const braceBot: Vec3Tuple = [x - 0.115, yBase - 0.012, cz * 0.88];
    const brace = createTubeBetween(braceTop, braceBot, 0.0105, accentMat, 8, false);
    tagTier(brace, 'hero');
    g.add(brace);

    const apexGusset = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), billetMat);
    apexGusset.position.set(braceTop[0], braceTop[1], braceTop[2]);
    tagTier(apexGusset, 'standard');
    g.add(apexGusset);

    const rearCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0155, 0.018, 0.018, 10),
      collarMat
    );
    rearCollar.position.set(braceBot[0], yBase + 0.002, braceBot[2]);
    tagTier(rearCollar, 'standard');
    g.add(rearCollar);
  });

  // Subtle horizontal structural tie-bar linking both inner hoop bases cleanly behind headrest
  const tieBar = createTubeBetween(
    [x, yBase + 0.035, -(hoopCenterZ - hoopHalfSpan)],
    [x, yBase + 0.035, hoopCenterZ - hoopHalfSpan],
    0.009,
    collarMat,
    8,
    false
  );
  tagTier(tieBar, 'standard');
  g.add(tieBar);

  return g;
}

// ===========================================================================
// 5. REUSABLE SUB-COMPONENT: AIRFOIL ROOF CAMERA & LED LIGHT MAST
// ===========================================================================

/**
 * Sculpted teardrop airfoil roof mast pod housing a forward micro-LED projector,
 * rear HD digital-mirror camera lens, and flush red aerodynamic tail beacon.
 */
export function createRoofCameraLightMast(
  x: number,
  yRoof: number,
  opts: RoofCameraLightMastOptions = {}
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'roof_camera_light_mast';
  g.position.set(x, yRoof, 0);

  const bodyMat =
    opts.bodyMat ??
    new THREE.MeshPhysicalMaterial({
      color: 0x1a1f28,
      metalness: 0.34,
      roughness: 0.32,
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
    });
  const billetMat =
    opts.billetMat ??
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.24,
    });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts.accentColorHex ?? 0x38bdf8,
    metalness: 0.68,
    roughness: 0.28,
  });

  // Base flange fairing collar sealing watertight onto the canopy roof crown
  const baseCollar = createLeanRoundedBox(0.115, 0.016, 0.044, 0.012, bodyMat, 0.003);
  baseCollar.position.set(0, 0.001, 0);
  tagTier(baseCollar, 'standard');
  g.add(baseCollar);

  // Swept vertical airfoil mast pylon
  const pylonShape = new THREE.Shape();
  pylonShape.moveTo(0.046, 0.0);
  pylonShape.quadraticCurveTo(0.024, 0.042, 0.014, 0.088);
  pylonShape.lineTo(-0.046, 0.088);
  pylonShape.quadraticCurveTo(-0.056, 0.042, -0.044, 0.0);
  pylonShape.closePath();

  const pylonGeo = new THREE.ExtrudeGeometry(pylonShape, {
    depth: 0.016,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
    curveSegments: 10,
  });
  pylonGeo.translate(0, 0, -0.008);
  const pylon = new THREE.Mesh(pylonGeo, bodyMat);
  pylon.castShadow = true;
  tagTier(pylon, 'hero');
  g.add(pylon);

  // Upper horizontal aerodynamic camera/light nacelle lofted cleanly from nose to tail
  const podStations: Array<[number, number, number, number]> = [
    [0.072, 0.078, 0.104, 0.014],
    [0.048, 0.072, 0.112, 0.026],
    [0.0, 0.07, 0.114, 0.028],
    [-0.048, 0.074, 0.11, 0.024],
    [-0.078, 0.08, 0.104, 0.014],
  ];
  const nacelle = createLoftedHull(
    podStations.map(([px, yB, yT, hz]) => ({
      x: px,
      points: classAFuselageSectionYZ(yB, yT, hz, 20),
    })),
    true,
    bodyMat
  );
  tagTier(nacelle, 'hero');
  g.add(nacelle);

  // Subtle side aero accent strips along nacelle flanks
  ([-1, 1] as const).forEach((s) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.004, 0.003), accentMat);
    stripe.position.set(-0.004, 0.092, s * 0.0285);
    tagTier(stripe, 'standard');
    g.add(stripe);
  });

  // Forward micro-LED projector optics (restrained emissiveIntensity <= 1.15)
  const fwdBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.012, 0.014, 12), billetMat);
  fwdBezel.rotation.z = Math.PI / 2;
  fwdBezel.position.set(0.071, 0.091, 0);
  tagTier(fwdBezel, 'standard');
  g.add(fwdBezel);

  const fwdLedMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfffbeb,
    emissiveIntensity: 1.05,
    roughness: 0.14,
  });
  const fwdLens = new THREE.Mesh(new THREE.CylinderGeometry(0.0086, 0.0086, 0.005, 12), fwdLedMat);
  fwdLens.rotation.z = Math.PI / 2;
  fwdLens.position.set(0.077, 0.091, 0);
  tagTier(fwdLens, 'standard');
  g.add(fwdLens);
  opts.ctx?.addHeadlightLens(fwdLens);

  // Rear HD digital-mirror camera lens (opaque glossy dark sapphire optics — 0 overdraw!)
  const camBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.012, 12), billetMat);
  camBarrel.rotation.z = Math.PI / 2;
  camBarrel.position.set(-0.076, 0.086, 0);
  tagTier(camBarrel, 'standard');
  g.add(camBarrel);

  const camGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b162a,
    metalness: 0.85,
    roughness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
  });
  const camGlass = new THREE.Mesh(new THREE.SphereGeometry(0.0068, 10, 8), camGlassMat);
  camGlass.scale.set(0.45, 1, 1);
  camGlass.position.set(-0.082, 0.086, 0);
  tagTier(camGlass, 'standard');
  g.add(camGlass);

  // Flush red aero tail beacon above rear camera lens (emissiveIntensity <= 1.1)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.08,
    roughness: 0.16,
  });
  const tailBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.007, 0.024), beaconMat);
  tailBeacon.position.set(-0.079, 0.099, 0);
  tagTier(tailBeacon, 'standard');
  g.add(tailBeacon);
  opts.ctx?.addTaillightLens(tailBeacon);

  return g;
}

// ===========================================================================
// 6. REUSABLE SUB-COMPONENT: MODULAR TOURING LUGGAGE PACK (RACK + PANNIERS + TRUNK)
// ===========================================================================

/**
 * Bolt-on rear tubular subframe rack mounted cleanly to the rear seatstay / bulkhead
 * hardpoints (`y = 0.44..0.52, z = ±0.105`) carrying twin contoured hard-shell lockable
 * side panniers AND a matching aerodynamic top touring trunk case cantilevered cleanly
 * over the exposed rear wheel (clears both spoked 26" AND 200 mm 400V hubless donut!).
 * Registers articulated lids for the top trunk + both side panniers in `Bays`.
 */
export function createModularTouringLuggagePack(
  ctx: BuildContext,
  prefix: 'my14' | 'v10',
  rearAxleX: number,
  rearAxleY: number,
  primaryMat: THREE.Material,
  trimMat: THREE.Material,
  chromeMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.name = `${prefix}_touring_luggage_pack`;

  const partId = `${prefix}_touring_luggage`;
  const rackMat = new THREE.MeshStandardMaterial({
    color: 0x222730,
    metalness: 0.78,
    roughness: 0.32,
  });
  const gasketMat = new THREE.MeshStandardMaterial({
    color: 0x15181e,
    metalness: 0.04,
    roughness: 0.88,
  });
  const reflectorMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.65,
    roughness: 0.18,
  });

  // Align forward rack subframe mounts directly to standardized `getRecumbentRearRackHardpoints`
  // (`[-0.44 - stretch, 0.48, ±0.105]`) shared across spoked & 400V hubless rear bulkheads!
  const derivedStretch = Math.abs(rearAxleX) > 1.1 ? RECUMBENT_SHARED_DATUMS.tandemStretchM : 0;
  const [leftRackBoss, rightRackBoss] = getRecumbentRearRackHardpoints(derivedStretch);
  const rackDeckY = Math.max(0.73, rearAxleY + 0.395); // >= 50 mm clear above 0.34 m hubless tire top!
  const rackFrontX = Math.min(-0.608 - derivedStretch, rearAxleX + 0.185); // >= 22 mm clear behind rear cowl!
  const rackRearX = rearAxleX - 0.215;
  const rackZ = 0.156; // +48 mm clear outboard of both dropouts (±0.108) AND 200 mm hubless tire (±0.102)!

  // A) Bolt-On Tubular Subframe Rack anchored directly to standardized rear seatstay/bulkhead rack bosses
  ([-1, 1] as const).forEach((side) => {
    const zs = side * rackZ;
    const boss = side > 0 ? leftRackBoss : rightRackBoss;
    const mountZ = boss[2] + side * 0.012; // Seats outboard against frame rack boss face (>= 2 mm non-coplanar!)

    // Upper forward mount bar -> outboard face of standardized rear rack boss [-0.44 - stretch, 0.48, ±0.105]
    g.add(
      createTubeBetween(
        [boss[0], boss[1], mountZ],
        [rackFrontX, rackDeckY, zs],
        0.009,
        rackMat,
        7,
        false
      )
    );
    // Lower forward compression strut -> rear bulkhead lower boss
    g.add(
      createTubeBetween(
        [boss[0] + 0.03, boss[1] - 0.055, mountZ],
        [rackFrontX, 0.43, zs],
        0.0085,
        rackMat,
        7,
        false
      )
    );
    // Machined cylindrical mounting clevis collars seating against frame rack bosses (0 mm air gap, 0 Z-fighting!)
    const upperBossTab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.008, 8),
      chromeMat
    );
    upperBossTab.rotation.x = Math.PI / 2;
    upperBossTab.position.set(boss[0], boss[1], mountZ);
    tagTier(upperBossTab, 'standard');
    g.add(upperBossTab);

    const lowerBossTab = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.008, 8),
      chromeMat
    );
    lowerBossTab.rotation.x = Math.PI / 2;
    lowerBossTab.position.set(boss[0] + 0.03, boss[1] - 0.055, mountZ);
    tagTier(lowerBossTab, 'standard');
    g.add(lowerBossTab);

    // Side pannier rectangular perimeter hoop frame + diagonal anti-sway brace
    g.add(createTubeBetween([rackFrontX, rackDeckY, zs], [rackRearX, rackDeckY, zs], 0.009, rackMat, 6, false));
    g.add(createTubeBetween([rackFrontX, 0.43, zs], [rackRearX + 0.03, 0.45, zs], 0.008, rackMat, 6, false));
    g.add(createTubeBetween([rackFrontX, rackDeckY, zs], [rackFrontX, 0.43, zs], 0.008, rackMat, 6, false));
    g.add(createTubeBetween([rackRearX, rackDeckY, zs], [rackRearX + 0.03, 0.45, zs], 0.008, rackMat, 6, false));
    g.add(createTubeBetween([rackFrontX, 0.43, zs], [rackRearX, rackDeckY, zs], 0.007, rackMat, 5, false));
  });

  // Transverse deck carrier crossbars bridging left & right top rails cleanly over rear wheel
  [rackFrontX, rearAxleX, rackRearX].forEach((cx) => {
    g.add(createTubeBetween([cx, rackDeckY, -rackZ], [cx, rackDeckY, rackZ], 0.0085, rackMat, 6, false));
  });

  // B) Twin Contoured Hard-Shell Lockable Side Panniers (with articulated outward-opening lids!)
  ([-1, 1] as const).forEach((side) => {
    const isLeft = side > 0;
    const innerZ = side * (rackZ + 0.006); // +6 mm outboard of rack tube center -> seats flush on clamps
    const pannierX = rearAxleX - 0.02;
    const pannierY = 0.545;

    // Quick-release billet mounting hooks gripping top rack rail (0 mm air gap!)
    [-0.11, 0.11].forEach((ox) => {
      const hook = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.016), chromeMat);
      hook.position.set(pannierX + ox, rackDeckY - 0.018, side * rackZ);
      tagTier(hook, 'standard');
      g.add(hook);
    });

    // Inner molded structural tub shell (trimMat)
    const innerBody = createLeanRoundedBox(0.38, 0.27, 0.076, 0.024, trimMat, 0.007);
    innerBody.position.set(pannierX, pannierY, innerZ + side * 0.038);
    tagTier(innerBody, 'hero');
    g.add(innerBody);

    // Recessed EPDM perimeter seal ring separating tub from articulated outer lid (+2 mm clearance!)
    const sealBand = new THREE.Mesh(new THREE.BoxGeometry(0.366, 0.256, 0.007), gasketMat);
    sealBand.position.set(pannierX, pannierY, innerZ + side * 0.079);
    tagTier(sealBand, 'standard');
    g.add(sealBand);

    // Articulated sculpted outer hard-shell lid (primaryMat, bottom-hinged opening outward 48°)
    const lidPivot = new THREE.Group();
    lidPivot.position.set(pannierX, pannierY - 0.13, innerZ + side * 0.083);
    g.add(lidPivot);

    const outerLid = createLeanRoundedBox(0.376, 0.264, 0.044, 0.024, primaryMat, 0.009);
    outerLid.position.set(0, 0.13, side * 0.024);
    tagTier(outerLid, 'hero');
    lidPivot.add(outerLid);

    // Sculpted satin scuff bumper bar along outer lid crease + chrome lock clasp + rear reflector
    const scuffBar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.024, 0.007), trimMat);
    scuffBar.position.set(-0.01, 0.125, side * 0.048);
    tagTier(scuffBar, 'standard');
    lidPivot.add(scuffBar);

    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.015, 0.012), chromeMat);
    clasp.position.set(0, 0.256, side * 0.024);
    tagTier(clasp, 'standard');
    lidPivot.add(clasp);

    const rearRef = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.056, 0.022), reflectorMat);
    rearRef.position.set(-0.19, 0.14, side * 0.022);
    tagTier(rearRef, 'standard');
    lidPivot.add(rearRef);

    registerCompartmentSubgroup(ctx, {
      id: `${prefix}_touring_pannier_${isLeft ? 'left' : 'right'}`,
      partId,
      label: isLeft ? 'Left Hard Touring Pannier' : 'Right Hard Touring Pannier',
      group: lidPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [side, 0, 0],
      maxAngleDeg: 48,
      motionType: 'hinge',
    });
  });

  // C) Matching Aerodynamic Top Touring Trunk Case (articulated top lid in Bays!)
  const trunkX = rearAxleX - 0.025;
  const trunkBaseY = rackDeckY + 0.01;

  // Quick-lock adapter baseplate bolting top trunk cleanly onto upper rack deck (0 mm gap!)
  const mountPlate = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.012, 0.275), rackMat);
  mountPlate.position.set(trunkX, trunkBaseY + 0.004, 0);
  tagTier(mountPlate, 'standard');
  g.add(mountPlate);

  // Lower dark hard-shell trunk basin (trimMat)
  const trunkTub = createLeanRoundedBox(0.375, 0.112, 0.34, 0.026, trimMat, 0.009);
  trunkTub.position.set(trunkX, trunkBaseY + 0.068, 0);
  tagTier(trunkTub, 'hero');
  g.add(trunkTub);

  // Soft contoured ergonomic backrest bolster pad on forward face of top case
  const backPad = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.102, 0.205), gasketMat);
  backPad.position.set(trunkX + 0.194, trunkBaseY + 0.104, 0);
  tagTier(backPad, 'standard');
  g.add(backPad);

  // Perimeter weatherseal gasket separating basin from top lid (+2 mm clean gap -> 0 Z-fighting!)
  const trunkSeal = new THREE.Mesh(new THREE.BoxGeometry(0.362, 0.008, 0.328), gasketMat);
  trunkSeal.position.set(trunkX, trunkBaseY + 0.126, 0);
  tagTier(trunkSeal, 'standard');
  g.add(trunkSeal);

  // Hinged aerodynamic domed top trunk lid (primaryMat, forward-hinged opening 62°)
  const topLidPivot = new THREE.Group();
  topLidPivot.position.set(trunkX + 0.18, trunkBaseY + 0.132, 0);
  g.add(topLidPivot);

  const topLidShell = createLeanRoundedBox(0.372, 0.086, 0.336, 0.03, primaryMat, 0.012);
  topLidShell.position.set(-0.18, 0.045, 0);
  tagTier(topLidShell, 'hero');
  topLidPivot.add(topLidShell);

  // Sleek central aero lid rib + chrome lock clasp + flush rear red LED brake bar
  const lidRib = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.011, 0.11), trimMat);
  lidRib.position.set(-0.185, 0.092, 0);
  tagTier(lidRib, 'standard');
  topLidPivot.add(lidRib);

  const topClasp = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.026, 0.052), chromeMat);
  topClasp.position.set(-0.368, 0.018, 0);
  tagTier(topClasp, 'standard');
  topLidPivot.add(topClasp);

  const trunkLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.92,
    roughness: 0.16,
  });
  const trunkBrakeBar = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.018, 0.24), trunkLedMat);
  trunkBrakeBar.position.set(-0.368, 0.052, 0);
  tagTier(trunkBrakeBar, 'standard');
  topLidPivot.add(trunkBrakeBar);
  ctx.addTaillightLens(trunkBrakeBar);

  registerCompartmentSubgroup(ctx, {
    id: `${prefix}_touring_top_lid`,
    partId,
    label: 'Top Touring Trunk Lid',
    group: topLidPivot,
    pivotLocal: [0, 0, 0],
    axisLocal: [0, 0, -1],
    maxAngleDeg: 62,
    motionType: 'hinge',
  });

  return g;
}

// ===========================================================================
// 7. REUSABLE SUB-COMPONENT: SHARED ERGONOMIC COCKPIT INTERIOR MODULE
// ===========================================================================

/**
 * Comfortable, practical ergonomic cabin interior shared across all 4 body styles:
 * - Sculpted matte dashboard cowl + twin louvered HVAC vents + recessed 512x256 OLED cluster
 * - Raised center armrest console (recessed cup/bottle ring + wireless phone charging pad)
 * - Padded side armrests hugging inner waist sills (clear of USS side-sticks)
 * - Ribbed dark carpet footwell mat(s) cleanly inside tub floor (zero bulkhead/chain overlap!)
 * - Ergonomic central aero steering tiller/yoke with sculpted grips & billet brake levers
 */
export function createCockpitInteriorModule(opts: CockpitInteriorOptions): THREE.Group {
  const { ctx, style, twoSeater, stretch, accentColorHex, isOpenCockpit = false } = opts;
  const g = new THREE.Group();
  g.name = 'cockpit_interior_module';

  const charcoalMat =
    opts.charcoalMat ??
    new THREE.MeshStandardMaterial({
      color: 0x20242c,
      roughness: 0.84,
      metalness: 0.04,
    });
  const trimMat =
    opts.trimMat ??
    new THREE.MeshStandardMaterial({
      color: 0x323946,
      roughness: 0.62,
      metalness: 0.22,
    });
  const carpetMat = new THREE.MeshStandardMaterial({
    color: 0x161920,
    roughness: 0.92,
    metalness: 0.02,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColorHex,
    roughness: 0.32,
    metalness: 0.62,
  });
  const billetMat =
    opts.billetMat ??
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.28,
    });

  const dashY = isOpenCockpit ? 0.538 : 0.556;

  // A) Clean Sculpted Dashboard Cowl + Side Bulkhead Wings (anchored flush into tub walls!)
  const dashCowl = createLeanRoundedBox(0.11, 0.048, 0.365, 0.014, charcoalMat, 0.005);
  dashCowl.position.set(0.288, dashY, 0);
  dashCowl.rotation.z = 0.2;
  tagTier(dashCowl, 'hero');
  g.add(dashCowl);

  // Twin side mounting gussets bridging dashboard cowl solidly to inner fuselage walls
  ([-1, 1] as const).forEach((s) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.036, 0.055), trimMat);
    wing.position.set(0.292, dashY - 0.006, s * 0.205);
    tagTier(wing, 'standard');
    g.add(wing);
  });

  // B) Twin Louvered Automotive HVAC Dash Vents flanking center OLED display
  ([-0.122, 0.122] as const).forEach((vz) => {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.03, 0.064), trimMat);
    bezel.position.set(0.238, dashY - 0.004, vz);
    bezel.rotation.z = 0.22;
    tagTier(bezel, 'standard');
    g.add(bezel);

    ([-0.007, 0, 0.007] as const).forEach((ly) => {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0024, 0.054), carpetMat);
      blade.position.set(0.227, dashY - 0.004 + ly, vz);
      blade.rotation.z = 0.22;
      tagTier(blade, 'standard');
      g.add(blade);
    });
    const tab = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.007, 0.008), accentMat);
    tab.position.set(0.224, dashY - 0.004, vz);
    tagTier(tab, 'standard');
    g.add(tab);
  });

  // C) Recessed 512x256 OLED Glass Instrument Cluster (emissiveIntensity <= 0.78, 0 Z-fighting!)
  const oledBezel = createLeanRoundedBox(0.018, 0.066, 0.138, 0.008, trimMat, 0.0025);
  oledBezel.position.set(0.242, dashY + 0.016, 0);
  oledBezel.rotation.z = 0.32;
  tagTier(oledBezel, 'hero');
  g.add(oledBezel);

  const oledTex = getAeroOledClusterTexture(style, twoSeater, accentColorHex);
  const oledScreenMat = new THREE.MeshStandardMaterial({
    map: oledTex,
    emissive: 0xffffff,
    emissiveMap: oledTex,
    emissiveIntensity: 0.74,
    roughness: 0.2,
    metalness: 0.06,
  });
  const oledScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.122, 0.054), oledScreenMat);
  oledScreen.position.set(0.231, dashY + 0.019, 0);
  oledScreen.rotation.order = 'YXZ';
  oledScreen.rotation.y = -Math.PI / 2;
  oledScreen.rotation.x = -0.32;
  oledScreen.userData.isDecal = true;
  tagTier(oledScreen, 'hero');
  g.add(oledScreen);

  // D) Ergonomic Central Aero Steering Tiller / Yoke with Grips, Brake Levers & Accordion Dust Boot
  // Pedestal bolts solidly from spine (0.24, 0.295, 0) up to dash underside (0.24, dashY - 0.02, 0)
  g.add(createTubeBetween([0.24, 0.292, 0], [0.242, dashY - 0.018, 0], 0.013, trimMat, 8, false));
  const colBracket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.058), billetMat);
  colBracket.position.set(0.24, 0.292, 0);
  tagTier(colBracket, 'standard');
  g.add(colBracket);

  // Sculpted 3-pleat matte rubber steering-column dust boot sealing dash exit cleanly
  const bootProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.024, 0.0),
    new THREE.Vector2(0.022, 0.008),
    new THREE.Vector2(0.016, 0.013),
    new THREE.Vector2(0.021, 0.019),
    new THREE.Vector2(0.015, 0.025),
    new THREE.Vector2(0.019, 0.031),
    new THREE.Vector2(0.013, 0.038),
  ];
  const bootGeo = new THREE.LatheGeometry(bootProfile, 9);
  bootGeo.rotateZ(Math.PI / 2 + 0.27);
  const dustBoot = new THREE.Mesh(bootGeo, carpetMat);
  dustBoot.position.set(0.24, dashY - 0.055, 0);
  tagTier(dustBoot, 'standard');
  g.add(dustBoot);

  const yokePivotPos: Vec3Tuple = [0.238, dashY - 0.056, 0];
  const yokeSteerG = new THREE.Group();
  g.add(yokeSteerG);

  // Register live steering rotation around tilted column shaft (0 mm drift!)
  const shaftDir = new THREE.Vector3(-0.078, -0.022, 0).normalize();
  ctx.addSteeringTarget?.({
    group: yokeSteerG,
    pivotLocal: yokePivotPos,
    axisLocal: [shaftDir.x, shaftDir.y, shaftDir.z],
    gain: 0.55,
    role: 'bars',
  });

  // Telescoping tiller shaft emerging cleanly from dash hub toward pilot
  const yokeHubPos: Vec3Tuple = [0.162, dashY - 0.078, 0];
  yokeSteerG.add(createTubeBetween(yokePivotPos, yokeHubPos, 0.011, billetMat, 8, false));

  const yokeCenter = createLeanRoundedBox(0.022, 0.044, 0.064, 0.008, charcoalMat, 0.0025);
  yokeCenter.position.set(yokeHubPos[0], yokeHubPos[1], 0);
  yokeCenter.rotation.z = 0.26;
  tagTier(yokeCenter, 'hero');
  yokeSteerG.add(yokeCenter);

  // Compact ergonomic butterfly yoke arms + sculpted rubberized grips + billet brake levers
  ([-1, 1] as const).forEach((side) => {
    const gz = side * 0.098;
    const arm = createCurvedTube(
      [
        [yokeHubPos[0], yokeHubPos[1] - 0.012, side * 0.028],
        [yokeHubPos[0] - 0.008, yokeHubPos[1] - 0.036, side * 0.088],
        [yokeHubPos[0] - 0.01, yokeHubPos[1] + 0.004, gz],
        [yokeHubPos[0] - 0.004, yokeHubPos[1] + 0.042, side * 0.088],
      ],
      0.0085,
      trimMat,
      10,
      6
    );
    tagTier(arm, 'hero');
    yokeSteerG.add(arm);

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0125, 0.012, 0.076, 8),
      carpetMat
    );
    grip.position.set(yokeHubPos[0] - 0.01, yokeHubPos[1] + 0.006, gz);
    grip.rotation.z = 0.16;
    tagTier(grip, 'hero');
    yokeSteerG.add(grip);

    // Compact forward-facing hydraulic brake lever paddle
    yokeSteerG.add(
      createCurvedTube(
        [
          [yokeHubPos[0] - 0.002, yokeHubPos[1] + 0.028, gz],
          [yokeHubPos[0] + 0.02, yokeHubPos[1] + 0.016, gz * 0.92],
          [yokeHubPos[0] + 0.024, yokeHubPos[1] - 0.018, gz * 0.86],
        ],
        0.0038,
        billetMat,
        6,
        5
      )
    );
  });

  // E) Raised Center Armrest Console (cup/bottle ring + slanted wireless phone charging pad)
  // Saddle-clamped cleanly onto TOP of the central hydroformed spine (y = 0.285..0.332):
  // >= 33 mm clear above 400V floor battery pack (y <= 0.252) AND >= 42 mm clear of +Z chainline!
  const addCenterConsole = (cx: number, cy: number) => {
    const spineBaseY = 0.282;
    const saddleH = Math.max(0.034, cy - spineBaseY);
    const spineSaddle = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, saddleH, 0.068),
      charcoalMat
    );
    spineSaddle.position.set(cx, spineBaseY + saddleH * 0.5, -0.018);
    tagTier(spineSaddle, 'standard');
    g.add(spineSaddle);

    const topDeck = createLeanRoundedBox(0.185, 0.036, 0.096, 0.01, charcoalMat, 0.0035);
    topDeck.position.set(cx, cy, -0.022);
    tagTier(topDeck, 'hero');
    g.add(topDeck);

    // Recessed insulated cup/bottle holder ring
    const cupRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.004, 5, 10), trimMat);
    cupRing.rotation.x = Math.PI / 2;
    cupRing.position.set(cx + 0.046, cy + 0.02, -0.022);
    tagTier(cupRing, 'standard');
    g.add(cupRing);

    const cupWell = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.025, 0.005, 8), carpetMat);
    cupWell.position.set(cx + 0.046, cy + 0.0175, -0.022);
    tagTier(cupWell, 'standard');
    g.add(cupWell);

    // Slanted wireless phone charging pad + glowing-free anodized coil ring
    const phonePad = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.006, 0.056), carpetMat);
    phonePad.position.set(cx - 0.038, cy + 0.021, -0.022);
    phonePad.rotation.z = 0.08;
    tagTier(phonePad, 'standard');
    g.add(phonePad);

    const coilRing = new THREE.Mesh(new THREE.TorusGeometry(0.013, 0.0018, 4, 9), accentMat);
    coilRing.rotation.x = Math.PI / 2;
    coilRing.position.set(cx - 0.038, cy + 0.025, -0.022);
    tagTier(coilRing, 'standard');
    g.add(coilRing);
  };

  addCenterConsole(0.14, 0.332);
  if (twoSeater) {
    addCenterConsole(-0.48, 0.344);
    // Stoker rear HVAC diffuser riser seated cleanly on 2P console deck
    const rearRiser = createLeanRoundedBox(0.026, 0.036, 0.086, 0.006, charcoalMat, 0.002);
    rearRiser.position.set(-0.562, 0.376, -0.022);
    tagTier(rearRiser, 'standard');
    g.add(rearRiser);
  }

  // F) Padded Side Armrests + Contoured Inner Side-Sill Trim Liners + Entry Grab Handles
  const addSideArmrests = (ax: number, ay: number, len: number) => {
    ([-1, 1] as const).forEach((side) => {
      // Contoured upholstered inner cockpit side-sill trim liner panel (fills inner tub wall!)
      const linerPanel = new THREE.Mesh(new THREE.BoxGeometry(len + 0.14, 0.135, 0.01), trimMat);
      linerPanel.position.set(ax, ay - 0.068, side * 0.27);
      tagTier(linerPanel, 'standard');
      g.add(linerPanel);

      const pad = createLeanRoundedBox(len, 0.032, 0.038, 0.01, charcoalMat, 0.004);
      pad.position.set(ax, ay, side * 0.258);
      tagTier(pad, 'hero');
      g.add(pad);

      const trimStrip = new THREE.Mesh(new THREE.BoxGeometry(len * 0.72, 0.004, 0.005), accentMat);
      trimStrip.position.set(ax, ay + 0.013, side * 0.239);
      tagTier(trimStrip, 'standard');
      g.add(trimStrip);

      // Subtle low-profile anodized entry sill grab handle for ergonomic step-in/out egress
      const grab = createCurvedTube(
        [
          [ax + len * 0.34, ay + 0.028, side * 0.268],
          [ax + len * 0.26, ay + 0.044, side * 0.248],
          [ax + len * 0.06, ay + 0.044, side * 0.248],
          [ax - len * 0.02, ay + 0.028, side * 0.268],
        ],
        0.0058,
        billetMat,
        8,
        5
      );
      tagTier(grab, 'standard');
      g.add(grab);
    });
  };
  addSideArmrests(-0.17, isOpenCockpit ? 0.445 : 0.468, 0.29);
  if (twoSeater) {
    addSideArmrests(-0.78, isOpenCockpit ? 0.472 : 0.494, 0.27);
  }

  // G) Twin Ribbed Dark Carpet Footwell Mats straddling the central spine/battery tunnel cleanly!
  // Positioned outboard at z = ±0.172 (width 0.092 -> |z| in [0.126, 0.218]):
  // >= 15 mm clear of the 400V floor battery pack (±0.111), >= 58 mm clear of +Z chainline (+0.068),
  // and cleanly seated +2 mm above inner tub floor (y = 0.160 -> 0.165, 0 Z-fighting!).
  const addFootwellMatPair = (fx: number, len: number) => {
    ([-1, 1] as const).forEach((side) => {
      const mz = side * 0.172;
      const base = new THREE.Mesh(new THREE.BoxGeometry(len, 0.006, 0.092), carpetMat);
      base.position.set(fx, 0.165, mz);
      tagTier(base, 'standard');
      g.add(base);

      for (let r = -2; r <= 2; r++) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.0035, 0.074), trimMat);
        rib.position.set(fx + r * (len * 0.17), 0.17, mz);
        tagTier(rib, 'standard');
        g.add(rib);
      }
    });
  };
  addFootwellMatPair(0.145, 0.21);
  if (twoSeater && stretch > 0.2) {
    addFootwellMatPair(-0.35, 0.19);
  }

  return g;
}

// ===========================================================================
// 8. REUSABLE SUB-COMPONENT: NOSE RAM-AIR INTAKE & RAZOR LED LIGHTING MODULE
// ===========================================================================

/**
 * Recessed circular central ram-air nose intake port (dark duct throat + mesh grille ring),
 * flush razor horizontal LED DRL / projector pods (`emissiveIntensity <= 1.25`), optional
 * stalkless aero wing mirrors, and rear brake/turn LED lightbar.
 */
export function createNoseIntakeAndLedModule(opts: NoseIntakeAndLedOptions): THREE.Group {
  const {
    ctx,
    noseTipX,
    noseCenterY,
    tailX,
    tailY,
    tailHalfZ,
    trimMat,
    carbonMat,
    billetMat,
    includeWingMirrors = true,
    mirrorCowlX = 0.34,
    mirrorCowlY = 0.618,
    mirrorCowlHalfZ = 0.236,
    includeRearLightbar = true,
  } = opts;

  const lightG = new THREE.Group();
  lightG.name = 'nose_intake_and_led_module';

  const throatMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e13,
    roughness: 0.92,
    metalness: 0.06,
  });
  const hlLensMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xfffbeb,
    emissiveIntensity: 0.92,
    roughness: 0.14,
  });
  const drlMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xe2e8f0,
    emissiveIntensity: 1.15,
    roughness: 0.16,
  });
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.52,
    roughness: 0.18,
  });
  const tailLedMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.95,
    roughness: 0.16,
  });

  // A) Recessed Circular Central Ram-Air Nose Port + Mesh Grille Ring
  const noseExpG = new THREE.Group();
  lightG.add(noseExpG);
  registerSubgroupExplode(ctx, noseExpG, [0.34, 0.06, 0], 'macro');

  const portY = noseCenterY - 0.012;
  const bezelRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 18), carbonMat);
  bezelRing.rotation.y = Math.PI / 2;
  bezelRing.position.set(noseTipX - 0.01, portY, 0);
  tagTier(bezelRing, 'hero');
  noseExpG.add(bezelRing);

  // Recessed duct throat offset cleanly off nose end-cap plane (>= 4 mm separation -> 0 Z-fighting!)
  const ductThroat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.039, 0.032, 0.028, 14),
    throatMat
  );
  ductThroat.rotation.z = Math.PI / 2;
  ductThroat.position.set(noseTipX - 0.026, portY, 0);
  tagTier(ductThroat, 'standard');
  noseExpG.add(ductThroat);

  // Anodized fine intake mesh cross-vane ring seated cleanly inside the circular port
  const meshRing = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0022, 5, 14), billetMat);
  meshRing.rotation.y = Math.PI / 2;
  meshRing.position.set(noseTipX - 0.014, portY, 0);
  tagTier(meshRing, 'standard');
  noseExpG.add(meshRing);

  ([0, Math.PI / 3, (2 * Math.PI) / 3] as const).forEach((ang) => {
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.072, 0.0028), trimMat);
    vane.position.set(noseTipX - 0.016, portY, 0);
    vane.rotation.x = ang;
    tagTier(vane, 'standard');
    noseExpG.add(vane);
  });

  // B) Flush Razor Horizontal LED DRL & Micro-Projector Pods flanking upper nose shoulders
  const podX = noseTipX - 0.092;
  const podY = noseCenterY + 0.044;
  ([-1, 1] as const).forEach((side) => {
    const podZ = side * 0.118;
    const yaw = side * -0.42;

    const housing = createLeanRoundedBox(0.096, 0.024, 0.036, 0.006, trimMat, 0.002);
    housing.position.set(podX, podY, podZ);
    housing.rotation.y = yaw;
    housing.rotation.z = -0.16;
    tagTier(housing, 'hero');
    noseExpG.add(housing);

    // Razor horizontal DRL light blade (calm emissive <= 1.15)
    const drlBlade = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.0065, 0.012), drlMat);
    drlBlade.position.set(podX + 0.006, podY + 0.005, podZ + side * 0.014);
    drlBlade.rotation.y = yaw;
    drlBlade.rotation.z = -0.16;
    tagTier(drlBlade, 'hero');
    noseExpG.add(drlBlade);
    ctx.addHeadlightLens(drlBlade);

    // Micro optical projector lens tucked cleanly beneath DRL blade
    const projLens = new THREE.Mesh(new THREE.CylinderGeometry(0.0072, 0.0072, 0.008, 10), hlLensMat);
    projLens.rotation.z = Math.PI / 2;
    projLens.position.set(podX + 0.032, podY - 0.004, podZ + side * 0.006);
    tagTier(projLens, 'standard');
    noseExpG.add(projLens);
    ctx.addHeadlightLens(projLens);

    // Outer micro amber marker accent
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.005, 0.006), amberMat);
    marker.position.set(podX - 0.032, podY + 0.004, podZ + side * 0.019);
    marker.rotation.y = yaw;
    tagTier(marker, 'standard');
    noseExpG.add(marker);
  });

  // Volumetric headlight beam positioned cleanly 20 mm forward of nose tip
  attachHeadlightBeam(ctx, noseExpG, noseTipX + 0.02, noseCenterY + 0.018, 0);

  // C) Optional Stalkless Sculpted Aero Wing Mirrors on forward cowl shoulders (0 mm air gap!)
  if (includeWingMirrors) {
    ([-1, 1] as const).forEach((side) => {
      const mirG = new THREE.Group();
      lightG.add(mirG);
      registerSubgroupExplode(ctx, mirG, [0.06, 0.08, side * 0.22], 'macro');

      const pod = createLeanRoundedBox(0.086, 0.034, 0.056, 0.012, carbonMat, 0.004);
      pod.position.set(mirrorCowlX, mirrorCowlY, side * (mirrorCowlHalfZ + 0.02));
      pod.rotation.y = side * -0.22;
      tagTier(pod, 'hero');
      mirG.add(pod);

      // Flush cowl foot embedding solidly into upper shell shoulder
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.024, 0.04), carbonMat);
      foot.position.set(mirrorCowlX, mirrorCowlY - 0.012, side * (mirrorCowlHalfZ - 0.004));
      tagTier(foot, 'standard');
      mirG.add(foot);

      const mirrorGlass = new THREE.Mesh(
        new THREE.BoxGeometry(0.004, 0.022, 0.044),
        ctx.mat.chrome
      );
      mirrorGlass.position.set(mirrorCowlX - 0.043, mirrorCowlY, side * (mirrorCowlHalfZ + 0.022));
      mirrorGlass.rotation.y = side * -0.22;
      tagTier(mirrorGlass, 'standard');
      mirG.add(mirrorGlass);

      const sideMarker = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.005, 0.005), amberMat);
      sideMarker.position.set(mirrorCowlX + 0.005, mirrorCowlY, side * (mirrorCowlHalfZ + 0.049));
      sideMarker.rotation.y = side * -0.22;
      tagTier(sideMarker, 'standard');
      mirG.add(sideMarker);
    });
  }

  // D) Flush Rear Brake / Turn LED Lightbar
  if (includeRearLightbar) {
    const tlExpG = new THREE.Group();
    lightG.add(tlExpG);
    registerSubgroupExplode(ctx, tlExpG, [-0.34, 0.08, 0], 'macro');

    const barWidth = Math.max(0.14, tailHalfZ * 1.56);
    const tlBezel = createLeanRoundedBox(0.024, 0.03, barWidth + 0.018, 0.007, trimMat, 0.0025);
    tlBezel.position.set(tailX + 0.004, tailY, 0);
    tagTier(tlBezel, 'hero');
    tlExpG.add(tlBezel);

    const tlBar = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.014, barWidth * 0.78), tailLedMat);
    tlBar.position.set(tailX - 0.008, tailY, 0);
    tagTier(tlBar, 'hero');
    tlExpG.add(tlBar);
    ctx.addTaillightLens(tlBar);

    // Outer razor amber turn-signal blades
    ([-1, 1] as const).forEach((s) => {
      const turn = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.012, barWidth * 0.095), amberMat);
      turn.position.set(tailX - 0.008, tailY, s * (barWidth * 0.445));
      tagTier(turn, 'standard');
      tlExpG.add(turn);
    });
  }

  return lightG;
}

// ===========================================================================
// SHARED INTERNAL STRUCTURAL HELPERS
// ===========================================================================

/**
 * Anchors the bolt-on outer shell directly onto all 6 `RECUMBENT_FAIRING_HARDPOINTS`
 * (plus 2P rear coupler pads when `twoSeater = true`) with zero air gap.
 */
function attachHardpointMountGussets(
  shellG: THREE.Group,
  hardpoints: RecumbentFairingHardpoint[],
  twoSeater: boolean,
  stretch: number,
  carbonMat: THREE.Material,
  billetMat: THREE.Material
): void {
  const sx = -stretch;
  const bolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];

  for (const hp of hardpoints) {
    const wallTargetZ =
      hp.zone === 'front_crossbeam'
        ? hp.side * 0.222
        : hp.zone === 'mid_coupler'
          ? hp.side * 0.284
          : hp.side * 0.256;

    shellG.add(
      createTubeBetween(
        hp.pos,
        [hp.pos[0], hp.pos[1], wallTargetZ],
        0.0105,
        carbonMat,
        8,
        false
      )
    );
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.03, 0.012), carbonMat);
    pad.position.set(hp.pos[0], hp.pos[1], hp.pos[2] + hp.side * 0.006);
    tagTier(pad, 'standard');
    shellG.add(pad);

    bolts.push({
      pos: [hp.pos[0], hp.pos[1], wallTargetZ + hp.side * 0.006],
      dir: hp.normal,
    });
  }

  if (twoSeater) {
    ([-1, 1] as const).forEach((side) => {
      const rx = RECUMBENT_SHARED_DATUMS.couplerX + sx;
      shellG.add(
        createTubeBetween(
          [rx, 0.205, side * 0.245],
          [rx, 0.205, side * 0.282],
          0.0105,
          carbonMat,
          8,
          false
        )
      );
      bolts.push({ pos: [rx, 0.205, side * 0.288], dir: [0, 0, side] });
    });
  }

  const fasteners = createHardwareFasteners(bolts, 0.0042, 0.0036, billetMat);
  tagTier(fasteners, 'background');
  shellG.add(fasteners);
}

/**
 * Attaches twin pneumatic gas lift struts with machined dual-ear billet pivot clevises,
 * stainless clevis pins, nitrogen barrel, wiper seal collar & chrome piston rod.
 */
function attachPneumaticGasStruts(
  parentG: THREE.Group,
  pStart: Vec3Tuple,
  pEnd: Vec3Tuple,
  barrelMat: THREE.Material,
  chromeMat: THREE.Material,
  billetMat: THREE.Material
): void {
  const mid: Vec3Tuple = [
    (pStart[0] + pEnd[0]) * 0.5,
    (pStart[1] + pEnd[1]) * 0.5,
    (pStart[2] + pEnd[2]) * 0.5,
  ];
  ([-1, 1] as const).forEach((side) => {
    const a: Vec3Tuple = [pStart[0], pStart[1], side * Math.abs(pStart[2])];
    const mPt: Vec3Tuple = [mid[0], mid[1], side * Math.abs(mid[2])];
    const b: Vec3Tuple = [pEnd[0], pEnd[1], side * Math.abs(pEnd[2])];

    // Machined billet dual-ear pivot clevis brackets + stainless ball-stud pins at both ends
    ([a, b] as const).forEach((pt) => {
      const clevisBase = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.014, 0.014), billetMat);
      clevisBase.position.set(pt[0], pt[1], pt[2]);
      tagTier(clevisBase, 'standard');
      parentG.add(clevisBase);

      const pivotPin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0042, 0.0042, 0.02, 7),
        chromeMat
      );
      pivotPin.rotation.x = Math.PI / 2;
      pivotPin.position.set(pt[0], pt[1], pt[2]);
      tagTier(pivotPin, 'standard');
      parentG.add(pivotPin);
    });

    parentG.add(createTubeBetween(a, mPt, 0.0064, barrelMat, 7, false));
    parentG.add(createTubeBetween(mPt, b, 0.0038, chromeMat, 7, false));

    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.0076, 0.0076, 0.009, 8), billetMat);
    seal.rotation.z = Math.PI / 2;
    seal.position.set(mPt[0], mPt[1], mPt[2]);
    tagTier(seal, 'standard');
    parentG.add(seal);
  });
}

/**
 * Adds recessed dark matte-black inner wheel-arch splash liners + machined internal
 * brake/harness bulkhead guide sleeves exiting cleanly toward the front kingpins
 * (fills wheel-cutout voids cleanly with zero Z-fighting and >= 70 mm steered tire clearance).
 */
function attachFrontWheelLinersAndGrommets(
  shellG: THREE.Group,
  linerMat: THREE.Material,
  trimMat: THREE.Material,
  billetMat: THREE.Material,
  isSkirtedStreamliner: boolean
): void {
  const linerBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];

  ([-1, 1] as const).forEach((side) => {
    if (isSkirtedStreamliner) {
      // Enclosed matte-black inner wheel-well splash shield backing the front skirted fender bay
      const wellWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.014), linerMat);
      wellWall.position.set(0.36, 0.34, side * 0.248);
      tagTier(wellWall, 'standard');
      shellG.add(wellWall);

      // Upper wheel-arch splash ceiling clearing 20" tire (outerR=258mm @ [0.36, 0.26, ±0.445])
      // across full ±25° Ackermann steer sweep (max radial sweep from [0.36, 0.26] is 300mm -> 316mm gives >=16mm clearance)
      // CylinderGeometry axis Y -> rotateX(+PI/2) maps (x, y, z) -> (x, -z, y); theta PI..2*PI gives upper +Y arch!
      const archCeiling = new THREE.Mesh(
        new THREE.CylinderGeometry(0.316, 0.316, 0.16, 18, 1, true, Math.PI, Math.PI),
        linerMat
      );
      archCeiling.rotation.x = Math.PI / 2;
      archCeiling.position.set(0.36, 0.26, side * 0.455);
      tagTier(archCeiling, 'standard');
      shellG.add(archCeiling);

      // Recessed M5 fender arch perimeter fasteners along outer wheel-well lip
      [0.54, 0.36, 0.18].forEach((fx) => {
        linerBolts.push({ pos: [fx, 0.264, side * 0.616], dir: [0, 0, side] });
      });
    } else {
      // Contoured recessed matte-black wheel-arch splash liner closing the crossbeam cutout void
      const splashWall = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.21, 0.016), linerMat);
      splashWall.position.set(0.355, 0.295, side * 0.205);
      tagTier(splashWall, 'standard');
      shellG.add(splashWall);

      // Sculpted upper wheel-well brow lip framing the crossbeam cutout cleanly
      const browLip = createCurvedTube(
        [
          [0.485, 0.24, side * 0.214],
          [0.43, 0.405, side * 0.218],
          [0.355, 0.422, side * 0.218],
          [0.275, 0.405, side * 0.218],
          [0.225, 0.24, side * 0.214],
        ],
        0.0068,
        trimMat,
        12,
        5
      );
      tagTier(browLip, 'standard');
      shellG.add(browLip);

      // Recessed M5 wheel-well liner retention fasteners
      [0.45, 0.355, 0.26].forEach((fx) => {
        linerBolts.push({ pos: [fx, 0.398, side * 0.221], dir: [0, 0, side] });
      });
    }

    // Machined oval internal brake-hose / harness bulkhead guide sleeve exiting toward front kingpin
    const gx = 0.285;
    const gy = 0.295;
    const gz = side * (isSkirtedStreamliner ? 0.258 : 0.218);
    const grommetFlange = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.012, 0.007, 10),
      trimMat
    );
    grommetFlange.rotation.x = Math.PI / 2;
    grommetFlange.position.set(gx, gy, gz);
    tagTier(grommetFlange, 'standard');
    shellG.add(grommetFlange);

    const epdmBoot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0052, 0.0082, 0.016, 8),
      linerMat
    );
    epdmBoot.rotation.x = side * (Math.PI / 2);
    epdmBoot.position.set(gx, gy, gz + side * 0.009);
    tagTier(epdmBoot, 'standard');
    shellG.add(epdmBoot);

    const ptfeSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0038, 0.0038, 0.018, 6),
      billetMat
    );
    ptfeSleeve.rotation.x = Math.PI / 2;
    ptfeSleeve.position.set(gx, gy, gz + side * 0.017);
    tagTier(ptfeSleeve, 'background');
    shellG.add(ptfeSleeve);
  });

  if (linerBolts.length > 0) {
    const inst = createHardwareFasteners(linerBolts, 0.0034, 0.0028, billetMat);
    tagTier(inst, 'background');
    shellG.add(inst);
  }
}

/**
 * Adds crisp recessed automotive hood maintenance hatch & nose bumper panel shutline seams
 * (polygonOffset + slight proud clearance -> zero Z-fighting, > 150 mm clear of front wheels).
 */
function attachAutomotiveShutlineSeams(
  shellG: THREE.Group,
  shutlineMat: THREE.Material,
  billetMat: THREE.Material,
  noseDeckPts: {
    fwdX: number;
    aftX: number;
    yFwd: number;
    yMid: number;
    yAft: number;
    halfZ: number;
    bumperSeamX?: number;
    bumperYBot?: number;
    bumperYTop?: number;
    bumperHalfZ?: number;
  }
): void {
  const { fwdX, aftX, yFwd, yMid, yAft, halfZ } = noseDeckPts;
  const midX = (fwdX + aftX) * 0.5;

  // U-shaped forward hood service hatch shutline across upper nose deck
  const hatchSeam = createCurvedTube(
    [
      [aftX, yAft, -halfZ],
      [midX, yMid, -halfZ * 0.94],
      [fwdX, yFwd, -halfZ * 0.68],
      [fwdX + 0.018, yFwd - 0.004, 0],
      [fwdX, yFwd, halfZ * 0.68],
      [midX, yMid, halfZ * 0.94],
      [aftX, yAft, halfZ],
    ],
    0.0024,
    shutlineMat,
    18,
    4
  );
  hatchSeam.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) {
      o.userData.isNonSolidHelper = true;
      o.userData.isDecal = true;
    }
  });
  tagTier(hatchSeam, 'standard');
  shellG.add(hatchSeam);

  // Twin recessed quarter-turn flush M5 service latches along aft hood hatch corners
  const hatchBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [
    { pos: [aftX + 0.016, yAft - 0.004, -halfZ * 0.78], dir: [0.35, 0.94, 0] },
    { pos: [aftX + 0.016, yAft - 0.004, halfZ * 0.78], dir: [0.35, 0.94, 0] },
  ];
  const inst = createHardwareFasteners(hatchBolts, 0.0036, 0.0026, billetMat);
  tagTier(inst, 'background');
  shellG.add(inst);

  // Optional nose bumper / fascia separation shutline ring
  if (
    noseDeckPts.bumperSeamX !== undefined &&
    noseDeckPts.bumperYBot !== undefined &&
    noseDeckPts.bumperYTop !== undefined &&
    noseDeckPts.bumperHalfZ !== undefined
  ) {
    const bx = noseDeckPts.bumperSeamX;
    const bBot = noseDeckPts.bumperYBot;
    const bTop = noseDeckPts.bumperYTop;
    const bMid = (bBot + bTop) * 0.5;
    const bZ = noseDeckPts.bumperHalfZ;
    const bumperSeam = createCurvedTube(
      [
        [bx, bBot + 0.02, -bZ * 0.82],
        [bx, bMid, -bZ * 1.015],
        [bx, bTop - 0.01, -bZ * 0.55],
        [bx, bTop + 0.003, 0],
        [bx, bTop - 0.01, bZ * 0.55],
        [bx, bMid, bZ * 1.015],
        [bx, bBot + 0.02, bZ * 0.82],
      ],
      0.0024,
      shutlineMat,
      16,
      4
    );
    bumperSeam.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.userData.isNonSolidHelper = true;
        o.userData.isDecal = true;
      }
    });
    tagTier(bumperSeam, 'standard');
    shellG.add(bumperSeam);
  }
}

/**
 * Adds dual anodized aluminum canopy / Targa release latch handles + CNC striker plates
 * inside the canopy header / latch rail for crisp automotive interior detailing.
 */
function attachCanopyLatchHardware(
  latchOwnerG: THREE.Group,
  strikerOwnerG: THREE.Group,
  latchPosLocal: Vec3Tuple,
  strikerPosWorld: Vec3Tuple,
  accentMat: THREE.Material,
  billetMat: THREE.Material
): void {
  ([-1, 1] as const).forEach((side) => {
    const lz = side * Math.abs(latchPosLocal[2]);
    // Anodized rotary pull-latch handle on articulated canopy/Targa rail
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.01, 0.018), accentMat);
    handle.position.set(latchPosLocal[0], latchPosLocal[1], lz);
    tagTier(handle, 'standard');
    latchOwnerG.add(handle);

    // Fixed machined CNC striker catch plate on header/bulkhead (offset +2 mm clear -> 0 Z-fighting!)
    const striker = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.022), billetMat);
    striker.position.set(strikerPosWorld[0], strikerPosWorld[1], side * Math.abs(strikerPosWorld[2]));
    tagTier(striker, 'standard');
    strikerOwnerG.add(striker);
  });
}

// ===========================================================================
// 9. MASTER BUILDER: 4-STYLE MODULAR AERO BODYWORK KIT
// ===========================================================================

/**
 * Builds our original, sculptural Class-A modular bodywork, interior, quilted seating,
 * and lighting kit on the EXACT SAME 6 `RECUMBENT_FAIRING_HARDPOINTS` across all 4 styles:
 *   - `'panoramic'`   : Swept Panoramic Wedge + Exposed Rear Swingarm + Articulated Targa Roof
 *   - `'roadster'`    : Two-Tone Sculpted Open-Air Speedster + Brooklands Flyscreens + Twin Roll Hoops
 *   - `'streamliner'` : Ultra-Low-Cd Full-Skirted Torpedo Pod + Battle Hood + Roof Camera Mast
 *   - `'touring'`     : All-Weather Panoramic Expedition Tourer + Bolt-On 3-Case Hard Luggage Pack
 */
export function buildAeroModularBodyKit(
  ctx: BuildContext,
  opts: AeroModularBodyOptions
): AeroModularBodyResult {
  const { mat: m } = ctx;
  const { prefix: pfx, style, twoSeater, stretch, isHublessRear } = opts;
  const sx = -stretch;
  const hardpoints = getRecumbentFairingHardpoints(stretch);
  const rearAxleX = (isHublessRear ? -0.82 : RECUMBENT_SHARED_DATUMS.rearAxle1P[0]) + sx;
  const rearAxleY = isHublessRear ? 0.34 : RECUMBENT_SHARED_DATUMS.rearAxle1P[1];
  const registeredPartIds: string[] = [];

  // Calm photorealistic automotive PBR material suite (fresh per build, disposal-safe, ZERO blown-out bloom!)
  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: opts.primaryColorHex,
    metalness: 0.14,
    roughness: 0.28,
    clearcoat: 0.5,
    clearcoatRoughness: 0.18,
  });
  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: opts.secondaryColorHex,
    metalness: 0.12,
    roughness: 0.32,
    clearcoat: 0.44,
    clearcoatRoughness: 0.2,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: opts.accentColorHex,
    metalness: 0.68,
    roughness: 0.26,
    clearcoat: 0.42,
    clearcoatRoughness: 0.16,
  });
  const carbonMat = m.carbonTwill;
  const epdmMat = new THREE.MeshStandardMaterial({
    color: 0x14171d,
    roughness: 0.9,
    metalness: 0.02,
  });
  const linerMat = new THREE.MeshStandardMaterial({
    color: 0x11141a,
    roughness: 0.92,
    metalness: 0.03,
  });
  const epoxyFritMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e131b,
    metalness: 0.14,
    roughness: 0.22,
    clearcoat: 0.52,
    clearcoatRoughness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const shutlineMat = new THREE.MeshStandardMaterial({
    color: 0x090c10,
    roughness: 0.85,
    metalness: 0.06,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x262c36,
    roughness: 0.52,
    metalness: 0.34,
  });
  // Flush-seated clear-cast UV-epoxy / thermoformed polycarbonate (zero expensive curved glass, calm optical clarity!)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x162536,
    metalness: 0.05,
    roughness: 0.1,
    transparent: true,
    opacity: 0.3,
    clearcoat: 0.42,
    clearcoatRoughness: 0.1,
    ior: 1.52,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // =========================================================================
  // PART 1: SHARED DIAMOND-QUILTED BOLSTERED BUCKET SEAT(S) (`${pfx}_seat`)
  // =========================================================================
  const seatG = new THREE.Group();
  seatG.name = `${pfx}_seat_assembly`;

  const pilotSeat = createQuiltedBucketSeat({
    dx: 0,
    dy: 0,
    spineY: 0.282,
    rearAnchorX: twoSeater ? -0.44 : -0.42,
    rearAnchorY: twoSeater ? 0.49 : 0.56,
    rearAnchorZ: 0.055,
    accentColorHex: opts.accentColorHex,
    shellMat: carbonMat,
    railMat: m.frameBlack,
    billetMat: m.cncBillet,
    includeMountRails: false,
  });
  seatG.add(pilotSeat);

  if (twoSeater) {
    const stokerSeat = createQuiltedBucketSeat({
      dx: -0.61,
      dy: 0.03,
      spineY: RECUMBENT_SHARED_DATUMS.couplerY,
      rearAnchorX: -0.42 + sx,
      rearAnchorY: 0.56,
      rearAnchorZ: 0.055,
      accentColorHex: opts.accentColorHex,
      shellMat: carbonMat,
      railMat: m.frameBlack,
      billetMat: m.cncBillet,
      includeMountRails: false,
    });
    seatG.add(stokerSeat);

    // Stoker lateral grab handles & folding billet footrests anchored cleanly to 2P frame coupler
    const couplerX = RECUMBENT_SHARED_DATUMS.couplerX;
    const couplerY = RECUMBENT_SHARED_DATUMS.couplerY;
    seatG.add(
      createTubeBetween(
        [couplerX, couplerY, -0.165],
        [couplerX, couplerY, 0.165],
        0.01,
        m.anodizedGunmetal,
        8,
        false
      )
    );
    ([-1, 1] as const).forEach((side) => {
      const gz = side * 0.195;
      const railZ = side * 0.132;
      seatG.add(createTubeBetween([-0.63, 0.515, gz], [-0.79, 0.515, gz], 0.01, m.knurledGrip, 8, false));
      seatG.add(createTubeBetween([-0.63, 0.515, gz], [-0.63, 0.36, railZ], 0.008, m.cncBillet, 7, false));
      seatG.add(createTubeBetween([-0.79, 0.515, gz], [-0.79, 0.38, railZ], 0.008, m.cncBillet, 7, false));

      seatG.add(
        createTubeBetween(
          [couplerX, couplerY, side * 0.165],
          [-0.16, 0.33, side * 0.172],
          0.009,
          m.cncBillet,
          7,
          false
        )
      );
      const footPad = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.014, 0.052), m.knurledGrip);
      footPad.position.set(-0.16, 0.33, side * 0.198);
      footPad.rotation.z = -0.4;
      tagTier(footPad, 'standard');
      seatG.add(footPad);
    });
  }

  registerLabelAnchor(ctx, {
    id: `${pfx}_quilted_seat_lbl`,
    partId: `${pfx}_seat`,
    label: twoSeater ? '2P Diamond-Quilted Bucket Seats' : 'Diamond-Quilted Bucket Seat',
    detail: 'Bolstered matte charcoal Alcantara bucket seating bolted directly to shared skateboard rails.',
    category: twoSeater ? 'Custom 2-Seater' : 'Bodywork',
    targetObject: seatG,
    localOffset: twoSeater ? [-0.78, 0.56, 0] : [-0.32, 0.52, 0],
    leaderDir: [-0.3, 0.9, 0.3],
  });
  ctx.registerPart(
    `${pfx}_seat`,
    twoSeater ? '2P Diamond-Quilted Bolstered Bucket Seats' : 'Diamond-Quilted Bolstered Bucket Seat',
    twoSeater ? 'Custom 2-Seater' : 'Bodywork',
    'Ergonomic bolstered bucket seating in diamond-quilted matte charcoal Alcantara with lumbar pillow, side bolsters, contoured headrest, and modular skateboard rail clamps.',
    seatG,
    [-0.14, 0.42, 0]
  );
  registeredPartIds.push(`${pfx}_seat`);

  // =========================================================================
  // PART 2: SHARED ERGONOMIC COCKPIT INTERIOR MODULE (`${pfx}_interior`)
  // =========================================================================
  const interiorG = createCockpitInteriorModule({
    ctx,
    style,
    twoSeater,
    stretch,
    accentColorHex: opts.accentColorHex,
    isOpenCockpit: style === 'roadster',
    billetMat: m.cncBillet,
  });

  registerLabelAnchor(ctx, {
    id: `${pfx}_interior_oled_lbl`,
    partId: `${pfx}_interior`,
    label: 'OLED Cluster, Console & Yoke',
    detail: 'Recessed 512x256 glass cluster, dual HVAC vents, armrest console, wireless pad & aero yoke.',
    category: 'Cockpit',
    targetObject: interiorG,
    localOffset: [0.22, 0.56, 0],
    leaderDir: [0.3, 0.9, 0.3],
  });
  ctx.registerPart(
    `${pfx}_interior`,
    'Modular Ergonomic Cockpit Interior',
    'Cockpit',
    'Shared modular cabin interior featuring sculpted dash cowl, recessed OLED glass cluster, louvered HVAC vents, raised wireless-charging armrest console, padded armrests, carpet footwell mat, and central aero yoke.',
    interiorG,
    [0.06, 0.28, 0]
  );
  registeredPartIds.push(`${pfx}_interior`);

  // =========================================================================
  // PART 3 & 4: STYLE-SPECIFIC CLASS-A SHELL, CANOPY/AERO & TOURING PACK
  // =========================================================================
  const shellG = new THREE.Group();
  shellG.name = `${pfx}_aero_shell_${style}`;
  const canopyG = new THREE.Group();
  canopyG.name = `${pfx}_canopy_${style}`;

  let noseTipX = 1.08;
  let noseCenterY = 0.34;
  let tailTipX = -0.58 + sx;
  let tailLightY = 0.74;
  let tailLightHalfZ = 0.165;
  let includeWingMirrors = true;
  let includeRearLightbar = true;

  // -------------------------------------------------------------------------
  // STYLE A & D: 'panoramic' AND 'touring' (Shared Swept Panoramic Wedge Hull!)
  // -------------------------------------------------------------------------
  if (style === 'panoramic' || style === 'touring') {
    noseTipX = 1.08;
    noseCenterY = 0.335;
    tailTipX = -0.58 + sx;
    tailLightY = 0.755;
    tailLightHalfZ = 0.185;
    includeWingMirrors = true;
    includeRearLightbar = style === 'panoramic'; // touring hosts primary tail bar on top trunk case!

    // 1) Continuous 44-seg Hermite-smoothed Class-A Swept Wedge Nose Cone (x = +1.08 -> +0.34)
    // Encloses 48T crank boom cleanly while pinching around x = 0.36..0.44 to showcase 20" wheels & crossbeam!
    const noseStations = smoothStations4(
      [
        [1.08, 0.288, 0.368, 0.056],
        [1.01, 0.224, 0.412, 0.118],
        [0.9, 0.178, 0.466, 0.176],
        [0.76, 0.156, 0.525, 0.218],
        [0.6, 0.148, 0.578, 0.234],
        [0.45, 0.146, 0.606, 0.214],
        [0.34, 0.146, 0.622, 0.228],
      ],
      2
    );
    const noseHull = createLoftedHull(
      noseStations.map(([x, yBot, yTop, halfZ]) => ({
        x,
        points: classAFuselageSectionYZ(yBot, yTop, halfZ, 44, { shoulderCrease: 0.05 }),
      })),
      true,
      primaryMat
    );
    tagTier(noseHull, 'hero');
    shellG.add(noseHull);

    // 2) Seamless 44-vertex Hermite-smoothed Open-Top Cockpit Waist Tub + Upward-Kicking Rear Headrest Cowling
    // Starts at x = +0.346 (6 mm offset from nose endcap -> 0 Gate 11 Z-fighting!)
    // Rear underside arches cleanly upward at x = -0.42 + sx -> -0.58 + sx (yBot >= 0.655 -> +33 mm clear of hubless tire!)
    const tubStations = smoothStations4(
      [
        [0.346, 0.146, 0.622, 0.228],
        [0.22, 0.146, 0.598, 0.26],
        [0.06, 0.146, 0.586, 0.294],
        [-0.18, 0.146, 0.594, 0.298],
        ...(twoSeater
          ? ([
              [-0.46, 0.146, 0.608, 0.298],
              [-0.78, 0.146, 0.624, 0.294],
            ] as Array<[number, number, number, number]>)
          : []),
        [-0.415 + sx, 0.148, 0.64, 0.284],
        [-0.475 + sx, 0.56, 0.695, 0.264],
        [-0.535 + sx, 0.625, 0.768, 0.238],
        [-0.58 + sx, 0.658, 0.835, 0.21],
      ],
      2
    );
    const tubHull = createLoftedHull(
      tubStations.map(([x, yBot, ySill, halfZ]) => ({
        x,
        points: classAOpenTubSectionYZ(yBot, ySill, halfZ, 0.016, 22),
      })),
      true,
      primaryMat
    );
    tagTier(tubHull, 'hero');
    shellG.add(tubHull);

    // Sculpted Upward-Kicking Rear Shoulder / Headrest Bulkhead Cap sealing the exposed-rear wedge cleanly
    const rearCowlCapStations = smoothStations4(
      [
        [-0.51 + sx, 0.635, 0.822, 0.235],
        [-0.55 + sx, 0.652, 0.848, 0.218],
        [-0.586 + sx, 0.664, 0.842, 0.194],
      ],
      2
    );
    const rearCowlHull = createLoftedHull(
      rearCowlCapStations.map(([x, yB, yT, hz]) => ({
        x,
        points: classAFuselageSectionYZ(yB, yT, hz, 36, { flatBottomPow: 0.72, crownPow: 0.82 }),
      })),
      true,
      primaryMat
    );
    tagTier(rearCowlHull, 'hero');
    shellG.add(rearCowlHull);

    // 3) Contrasting Lower Satin-Graphite Rocker Skirt, Front Carbon Splitter (+ M5 Fasteners) & Venturi Diffuser
    const splitter = createLeanRoundedBox(0.165, 0.01, 0.272, 0.014, carbonMat, 0.0025);
    splitter.position.set(0.97, 0.192, 0);
    tagTier(splitter, 'hero');
    shellG.add(splitter);

    const splitterBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [
      { pos: [1.032, 0.198, -0.092], dir: [0, 1, 0] },
      { pos: [1.04, 0.198, 0], dir: [0, 1, 0] },
      { pos: [1.032, 0.198, 0.092], dir: [0, 1, 0] },
    ];
    const splitterFasteners = createHardwareFasteners(splitterBolts, 0.0034, 0.0026, m.cncBillet);
    tagTier(splitterFasteners, 'background');
    shellG.add(splitterFasteners);

    // Recessed inner wheel-arch splash liners + machined internal brake/harness bulkhead guide sleeves
    attachFrontWheelLinersAndGrommets(shellG, linerMat, trimMat, m.cncBillet, false);

    // Crisp automotive hood maintenance hatch & nose fascia shutlines
    attachAutomotiveShutlineSeams(shellG, shutlineMat, m.cncBillet, {
      fwdX: 0.92,
      aftX: 0.64,
      yFwd: 0.464,
      yMid: 0.528,
      yAft: 0.574,
      halfZ: 0.105,
      bumperSeamX: 0.955,
      bumperYBot: 0.205,
      bumperYTop: 0.438,
      bumperHalfZ: 0.15,
    });

    ([-1, 1] as const).forEach((side) => {
      // Splitter aero side endplates
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.006), carbonMat);
      endplate.position.set(0.945, 0.205, side * 0.138);
      endplate.rotation.y = side * 0.12;
      tagTier(endplate, 'hero');
      shellG.add(endplate);

      // Two-tone contrasting lower rocker blade + dynamic accent beltline pinstripe
      const rocker = createCurvedTube(
        [
          [0.86, 0.192, side * 0.168],
          [0.44, 0.172, side * 0.216],
          [0.04, 0.174, side * 0.286],
          [-0.22 + sx * 0.5, 0.176, side * 0.288],
          [-0.41 + sx, 0.194, side * 0.272],
        ],
        0.015,
        secondaryMat,
        18,
        6
      );
      tagTier(rocker, 'hero');
      shellG.add(rocker);

      const beltStripe = createCurvedTube(
        [
          [0.98, 0.365, side * 0.145],
          [0.56, 0.44, side * 0.238],
          [0.06, 0.485, side * 0.301],
          [-0.26 + sx * 0.5, 0.515, side * 0.301],
          [-0.56 + sx, 0.748, side * 0.224],
        ],
        0.0044,
        accentMat,
        22,
        5
      );
      tagTier(beltStripe, 'standard');
      shellG.add(beltStripe);

      // Recessed 3.0 mm stepped EPDM flush-seat canopy rabbet lip (inboard of shell skin -> 100% flush seating!)
      const epdmRabbet = createCurvedTube(
        [
          [0.858, 0.456, side * 0.144],
          [0.54, 0.576, side * 0.223],
          [0.34, 0.618, side * 0.226],
          [0.06, 0.584, side * 0.291],
          ...(twoSeater ? ([[-0.62, 0.618, side * 0.293]] as Vec3Tuple[]) : []),
          [-0.42 + sx, 0.638, side * 0.281],
          [-0.56 + sx, 0.818, side * 0.214],
        ],
        0.0044,
        epdmMat,
        20,
        5
      );
      tagTier(epdmRabbet, 'standard');
      shellG.add(epdmRabbet);
    });

    // Rear Under-Tub 3-Strake Venturi Diffuser tucked cleanly beneath rear keel (ahead of rear tire!)
    const diffBase = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.008, 0.25), carbonMat);
    diffBase.position.set(-0.345 + sx, 0.148, 0);
    diffBase.rotation.z = 0.09;
    tagTier(diffBase, 'hero');
    shellG.add(diffBase);

    ([-0.088, 0, 0.088] as const).forEach((dz) => {
      const strake = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.022, 0.006), carbonMat);
      strake.position.set(-0.35 + sx, 0.138, dz);
      strake.rotation.z = 0.09;
      tagTier(strake, 'hero');
      shellG.add(strake);
    });

    // Direct 6-point Hardpoint Structural Bridges mating shell cleanly onto shared skateboard frame
    attachHardpointMountGussets(shellG, hardpoints, twoSeater, stretch, carbonMat, m.cncBillet);

    // 4) Flush-Seated Clear-Cast UV-Epoxy / Thermoformed Polycarbonate Panoramic Windshield (x = +0.86 -> +0.06)
    // Sits flush in the 3.0 mm stepped EPDM rabbet with a dark UV-screened perimeter ceramic/epoxy bond frit!
    // Single continuous transparent loft -> max transparent layers = 1!
    const wsStations = smoothStations4(
      [
        [0.86, 0.456, 0.482, 0.146],
        [0.72, 0.514, 0.594, 0.198],
        [0.54, 0.576, 0.728, 0.226],
        [0.36, 0.618, 0.842, 0.236],
        [0.2, 0.598, 0.916, 0.268],
        [0.062, 0.586, 0.946, 0.29],
      ],
      2
    );
    const panoramicWindshield = createLoftedHull(
      wsStations.map(([x, yS, yC, hz]) => ({
        x,
        points: classACanopyArchSectionYZ(yS, yC, hz, 0.007, 16, 0.82),
      })),
      true,
      glassMat
    );
    tagTier(panoramicWindshield, 'hero');
    canopyG.add(panoramicWindshield);

    // Flush UV-Screened Dark Epoxy Bond Frit Border + Stepped Brow Rabbet Header (zero proud step!)
    ([-1, 1] as const).forEach((side) => {
      const fritEdge = createCurvedTube(
        [
          [0.858, 0.458, side * 0.144],
          [0.54, 0.577, side * 0.224],
          [0.35, 0.618, side * 0.234],
          [0.062, 0.586, side * 0.289],
        ],
        0.0052,
        epoxyFritMat,
        16,
        5
      );
      tagTier(fritEdge, 'hero');
      canopyG.add(fritEdge);
    });
    const browArch = createCurvedTube(
      [
        [0.062, 0.586, -0.289],
        [0.062, 0.84, -0.214],
        [0.062, 0.946, 0],
        [0.062, 0.84, 0.214],
        [0.062, 0.586, 0.289],
      ],
      0.0082,
      epoxyFritMat,
      18,
      6
    );
    tagTier(browArch, 'hero');
    canopyG.add(browArch);

    // 5) Flush-Seated Articulated Targa Hardtop Roof Hatch (`${pfx}_canopy_front`, twin billet gas struts & latches!)
    const targaPivotX = -0.568 + sx;
    const targaPivotY = 0.845;
    const targaPivot = new THREE.Group();
    targaPivot.position.set(targaPivotX, targaPivotY, 0);
    canopyG.add(targaPivot);

    // Span forward from hinge to x = +0.056 (6 mm clear of windshield trailing rabbet -> 0 Z-fighting!)
    const fwdSpan = 0.056 - targaPivotX;
    const targaStations = smoothStations4(
      [
        [fwdSpan, 0.77 - targaPivotY, 0.948 - targaPivotY, 0.244],
        [fwdSpan * 0.72, 0.79 - targaPivotY, 0.976 - targaPivotY, 0.252],
        ...(twoSeater
          ? ([
              [fwdSpan * 0.45, 0.805 - targaPivotY, 1.006 - targaPivotY, 0.254],
              [fwdSpan * 0.22, 0.82 - targaPivotY, 1.0 - targaPivotY, 0.244],
            ] as Array<[number, number, number, number]>)
          : [[fwdSpan * 0.36, 0.81 - targaPivotY, 0.966 - targaPivotY, 0.242] as [number, number, number, number]]),
        [0.008, 0.828 - targaPivotY, 0.892 - targaPivotY, 0.214],
      ],
      2
    );
    const targaShell = createLoftedHull(
      targaStations.map(([lx, yS, yC, hz]) => ({
        x: lx,
        points: classACanopyArchSectionYZ(yS, yC, hz, 0.013, 16, 0.76),
      })),
      true,
      primaryMat
    );
    tagTier(targaShell, 'hero');
    targaPivot.add(targaShell);

    // Flush Targa EPDM/Frit perimeter edges, billet rear hinge knuckles & optional touring roof rails
    ([-1, 1] as const).forEach((side) => {
      const cantrail = createCurvedTube(
        [
          [fwdSpan, 0.77 - targaPivotY, side * 0.244],
          [fwdSpan * 0.5, 0.802 - targaPivotY, side * 0.252],
          [0.008, 0.828 - targaPivotY, side * 0.213],
        ],
        0.0068,
        epoxyFritMat,
        14,
        5
      );
      tagTier(cantrail, 'hero');
      targaPivot.add(cantrail);

      // Vertical cantrail drop latch posts meeting waist rabbet cleanly when closed
      targaPivot.add(
        createTubeBetween(
          [fwdSpan - 0.015, 0.77 - targaPivotY, side * 0.244],
          [fwdSpan - 0.015, 0.592 - targaPivotY, side * 0.286],
          0.0078,
          carbonMat,
          6,
          false
        )
      );

      // CNC billet rear hinge knuckle on headrest cowl
      const knuckle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.026, 8),
        m.cncBillet
      );
      knuckle.rotation.x = Math.PI / 2;
      knuckle.position.set(targaPivotX, targaPivotY, side * 0.12);
      tagTier(knuckle, 'standard');
      canopyG.add(knuckle);

      if (style === 'touring') {
        // Low-profile brushed expedition roof rails along Targa crown edges
        const rail = createCurvedTube(
          [
            [fwdSpan * 0.86, 0.942 - targaPivotY, side * 0.138],
            [fwdSpan * 0.48, 0.985 - targaPivotY, side * 0.142],
            [0.06, 0.928 - targaPivotY, side * 0.126],
          ],
          0.006,
          m.cncBillet,
          12,
          5
        );
        tagTier(rail, 'standard');
        targaPivot.add(rail);
      }
    });

    // Twin pneumatic gas lift struts + dual anodized interior Targa release latch handles & CNC striker plates
    attachPneumaticGasStruts(
      targaPivot,
      [0.05, 0.81 - targaPivotY, 0.205],
      [Math.min(0.32, fwdSpan * 0.45), 0.785 - targaPivotY, 0.238],
      m.matteBlack,
      m.chrome,
      m.cncBillet
    );
    attachCanopyLatchHardware(
      targaPivot,
      canopyG,
      [fwdSpan - 0.028, 0.865 - targaPivotY, 0.145],
      [0.052, 0.868, 0.145],
      accentMat,
      m.cncBillet
    );

    const targaLatch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.008, 0.052), accentMat);
    targaLatch.position.set(fwdSpan - 0.012, 0.952 - targaPivotY, 0);
    tagTier(targaLatch, 'standard');
    targaPivot.add(targaLatch);

    registerCompartmentSubgroup(ctx, {
      id: `${pfx}_canopy_front`,
      partId: `${pfx}_canopy`,
      label: style === 'touring' ? 'All-Weather Panoramic Targa Hatch' : 'Articulated Targa Roof Hatch',
      group: targaPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, 0, 1],
      maxAngleDeg: 54,
      motionType: 'hinge',
    });

    // 6) In 'touring': Bolt-On Modular Rear Subframe Rack + Twin Side Panniers + Top Trunk Case
    if (style === 'touring') {
      const luggageG = createModularTouringLuggagePack(
        ctx,
        pfx,
        rearAxleX,
        rearAxleY,
        primaryMat,
        trimMat,
        m.chrome
      );
      registerLabelAnchor(ctx, {
        id: `${pfx}_touring_pack_lbl`,
        partId: `${pfx}_touring_luggage`,
        label: 'Modular 3-Case Touring Luggage Pack',
        detail: 'Bolt-on rear tubular subframe rack with lockable side panniers & hinged top trunk over exposed rear wheel.',
        category: 'Accessories',
        targetObject: luggageG,
        localOffset: [rearAxleX - 0.02, rearAxleY + 0.56, 0.16],
        leaderDir: [-0.6, 0.8, 0.4],
      });
      ctx.registerPart(
        `${pfx}_touring_luggage`,
        'Bolt-On Touring Subframe Rack & 3-Case Hard Luggage',
        'Accessories',
        'Tubular rear touring rack bolted to the shared skateboard rear seatstay bosses, carrying twin contoured lockable hard side panniers and a matching hinged top touring trunk over the exposed rear wheel.',
        luggageG,
        [-0.46, 0.24, 0]
      );
      registeredPartIds.push(`${pfx}_touring_luggage`);
    }
  }

  // -------------------------------------------------------------------------
  // STYLE B: 'roadster' — Two-Tone Sculpted Open-Air Speedster
  // -------------------------------------------------------------------------
  else if (style === 'roadster') {
    noseTipX = 1.02;
    noseCenterY = 0.335;
    tailTipX = -0.605 + sx;
    tailLightY = 0.72;
    tailLightHalfZ = 0.175;
    includeWingMirrors = true;
    includeRearLightbar = true;

    // 1) Lower Boat-Hull Contrasting Tub (secondaryMat, Hermite-smoothed 44-seg Class-A loft!)
    // Sweeps continuously from nose chin (x = +1.016, cleanly clear of intake duct!) back to rear wheel cutout
    const lowerNoseStations = smoothStations4(
      [
        [1.016, 0.268, 0.342, 0.056],
        [0.92, 0.2, 0.365, 0.132],
        [0.78, 0.162, 0.388, 0.194],
        [0.58, 0.148, 0.405, 0.228],
        [0.42, 0.146, 0.408, 0.21],
        [0.336, 0.146, 0.412, 0.226],
      ],
      2
    );
    const lowerNoseHull = createLoftedHull(
      lowerNoseStations.map(([x, yB, yT, hz]) => ({
        x,
        points: classAFuselageSectionYZ(yB, yT, hz, 44, { flatBottomPow: 0.58, crownPow: 0.92 }),
      })),
      true,
      secondaryMat
    );
    tagTier(lowerNoseHull, 'hero');
    shellG.add(lowerNoseHull);

    // Lower contrasting scalloped open-cockpit boat-hull tub (yBot -> curved swooping beltline!)
    const lowerTubStations = smoothStations4(
      [
        [0.344, 0.146, 0.412, 0.226],
        [0.2, 0.146, 0.402, 0.266],
        [0.0, 0.146, 0.376, 0.296],
        [-0.2, 0.146, 0.368, 0.298],
        ...(twoSeater
          ? ([
              [-0.5, 0.146, 0.382, 0.298],
              [-0.82, 0.146, 0.408, 0.292],
            ] as Array<[number, number, number, number]>)
          : []),
        [-0.415 + sx, 0.148, 0.452, 0.284],
        [-0.48 + sx, 0.562, 0.618, 0.264],
        [-0.55 + sx, 0.628, 0.684, 0.236],
        [-0.602 + sx, 0.662, 0.715, 0.204],
      ],
      2
    );
    const lowerTubHull = createLoftedHull(
      lowerTubStations.map(([x, yB, yS, hz]) => ({
        x,
        points: classAOpenTubSectionYZ(yB, yS, hz, 0.016, 20),
      })),
      true,
      secondaryMat
    );
    tagTier(lowerTubHull, 'hero');
    shellG.add(lowerTubHull);

    // 2) Upper Gloss Primary Sculpted Bonnet & Scalloped Speedster Coaming Deck (`primaryMat`)
    // Offset cleanly +2 mm above lower split line -> ZERO Gate 11 Z-fighting!
    const upperBonnetStations = smoothStations4(
      [
        [1.02, 0.345, 0.376, 0.048],
        [0.92, 0.368, 0.448, 0.13],
        [0.78, 0.391, 0.522, 0.194],
        [0.58, 0.408, 0.586, 0.228],
        [0.42, 0.411, 0.606, 0.214],
        [0.275, 0.406, 0.598, 0.246],
      ],
      2
    );
    const upperBonnetHull = createLoftedHull(
      upperBonnetStations.map(([x, yB, yT, hz]) => ({
        x,
        points: classAFuselageSectionYZ(yB, yT, hz, 44, { flatBottomPow: 0.9, crownPow: 0.76, shoulderCrease: 0.06 }),
      })),
      true,
      primaryMat
    );
    tagTier(upperBonnetHull, 'hero');
    shellG.add(upperBonnetHull);

    // Scalloped open-cockpit side coaming rails dipping luxuriously down around the quilted bucket seat!
    const upperCoamingStations = smoothStations4(
      [
        [0.282, 0.406, 0.596, 0.248],
        [0.14, 0.392, 0.535, 0.28],
        [-0.06, 0.374, 0.478, 0.298], // Deep scalloped entry cutaway showcasing quilted bucket seat!
        [-0.24, 0.372, 0.496, 0.298],
        ...(twoSeater
          ? ([
              [-0.52, 0.386, 0.512, 0.298],
              [-0.78, 0.408, 0.495, 0.294],
            ] as Array<[number, number, number, number]>)
          : []),
        [-0.415 + sx, 0.456, 0.632, 0.284],
        [-0.51 + sx, 0.622, 0.736, 0.252],
        [-0.604 + sx, 0.718, 0.774, 0.204],
      ],
      2
    );
    const upperCoamingHull = createLoftedHull(
      upperCoamingStations.map(([x, yB, yS, hz]) => ({
        x,
        points: classAOpenTubSectionYZ(yB, yS, hz, 0.018, 20),
      })),
      true,
      primaryMat
    );
    tagTier(upperCoamingHull, 'hero');
    shellG.add(upperCoamingHull);

    // Sculpted Rear Speedster Deck Cap + Hinged Rear Service / Trunk Hatch (`${pfx}_roadster_trunk`)
    const speedsterDeckStations = smoothStations4(
      [
        [-0.49 + sx, 0.642, 0.752, 0.244],
        [-0.55 + sx, 0.662, 0.772, 0.224],
        [-0.61 + sx, 0.684, 0.765, 0.194],
      ],
      2
    );
    const speedsterDeck = createLoftedHull(
      speedsterDeckStations.map(([x, yB, yT, hz]) => ({
        x,
        points: classAFuselageSectionYZ(yB, yT, hz, 36),
      })),
      true,
      primaryMat
    );
    tagTier(speedsterDeck, 'hero');
    shellG.add(speedsterDeck);

    // Recessed inner wheel-arch splash liners, internal brake bulkhead sleeves & roadster hood shutline
    attachFrontWheelLinersAndGrommets(shellG, linerMat, trimMat, m.cncBillet, false);
    attachAutomotiveShutlineSeams(shellG, shutlineMat, m.cncBillet, {
      fwdX: 0.88,
      aftX: 0.56,
      yFwd: 0.474,
      yMid: 0.548,
      yAft: 0.59,
      halfZ: 0.105,
    });

    // Articulated Hinged Rear Deck Trunk Hatch so `Bays` opens seamlessly on roadster!
    const trunkPivot = new THREE.Group();
    trunkPivot.position.set(-0.495 + sx, 0.758, 0);
    shellG.add(trunkPivot);

    const trunkLid = createLeanRoundedBox(0.105, 0.016, 0.25, 0.014, secondaryMat, 0.0035);
    trunkLid.position.set(-0.056, 0.012, 0);
    trunkLid.rotation.z = 0.06;
    tagTier(trunkLid, 'hero');
    trunkPivot.add(trunkLid);

    const trunkHandle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.068), m.chrome);
    trunkHandle.position.set(-0.098, 0.022, 0);
    tagTier(trunkHandle, 'standard');
    trunkPivot.add(trunkHandle);

    registerCompartmentSubgroup(ctx, {
      id: `${pfx}_roadster_trunk`,
      partId: `${pfx}_aero_shell`,
      label: 'Roadster Rear Deck Trunk Hatch',
      group: trunkPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, 0, -1],
      maxAngleDeg: 58,
      motionType: 'hinge',
    });

    // Clean satin-carbon underbody aero pan + sweeping two-tone accent beltline trim bead
    const underPan = createLeanRoundedBox(0.95 + stretch, 0.008, 0.34, 0.02, carbonMat, 0.002);
    underPan.position.set(0.06 + sx * 0.5, 0.143, 0);
    tagTier(underPan, 'standard');
    shellG.add(underPan);

    ([-1, 1] as const).forEach((side) => {
      const swoopTrim = createCurvedTube(
        [
          [0.99, 0.344, side * 0.062],
          [0.78, 0.39, side * 0.198],
          [0.42, 0.41, side * 0.216],
          [0.0, 0.376, side * 0.302],
          [-0.22 + sx * 0.5, 0.376, side * 0.303],
          [-0.42 + sx, 0.456, side * 0.289],
          [-0.6 + sx, 0.718, side * 0.21],
        ],
        0.0052,
        accentMat,
        28,
        6
      );
      tagTier(swoopTrim, 'standard');
      shellG.add(swoopTrim);

      // Sleek vintage-modern chrome side louver trim vents ahead of cockpit
      for (let v = 0; v < 3; v++) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.006, 0.006), m.chrome);
        louver.position.set(0.56 - v * 0.044, 0.445 - v * 0.006, side * 0.228);
        louver.rotation.z = -0.35;
        tagTier(louver, 'standard');
        shellG.add(louver);
      }
    });

    attachHardpointMountGussets(shellG, hardpoints, twoSeater, stretch, carbonMat, m.cncBillet);

    // 3) Roadster Open-Air Cockpit Aero Hardware (`${pfx}_canopy`): Brooklands Flyscreens + Twin Roll Hoops!
    const flyscreens = createBrooklandsFlyscreens(0.26, 0.59, 0.23, {
      stanchionMat: trimMat,
      billetMat: m.cncBillet,
      glassMat,
      accentColorHex: opts.accentColorHex,
    });
    canopyG.add(flyscreens);

    const rearHoops = createTwinRollHoops(-0.48 + sx, 0.675, 0.245, 0.205, accentMat);
    canopyG.add(rearHoops);

    if (twoSeater) {
      // Dedicated forward roll-hoop pair behind the pilot headrest on 2P tandem speedster!
      const pilotHoops = createTwinRollHoops(-0.46, 0.585, 0.22, 0.205, accentMat);
      canopyG.add(pilotHoops);
    }
  }

  // -------------------------------------------------------------------------
  // STYLE C: 'streamliner' — Ultra-Low-Cd Full-Skirted Torpedo + Battle Hood + Roof Mast
  // -------------------------------------------------------------------------
  else {
    noseTipX = 1.12;
    noseCenterY = 0.34;
    tailTipX = -1.16 + sx;
    tailLightY = 0.68;
    tailLightHalfZ = 0.11;
    includeWingMirrors = false; // Uses F1-style Roof HD Digital-Mirror Camera Mast!
    includeRearLightbar = true;

    // 1) Matte-Carbon Nose Bumper Cap (`x = +1.12 -> +0.94`, 44-seg Hermite Class-A loft) housing ram-air intake
    const bumperCapStations = smoothStations4(
      [
        [1.12, 0.285, 0.378, 0.058],
        [1.05, 0.214, 0.432, 0.128],
        [0.94, 0.172, 0.486, 0.186],
      ],
      2
    );
    const noseBumperCap = createLoftedHull(
      bumperCapStations.map(([x, yB, yT, hz]) => ({
        x,
        points: classAFuselageSectionYZ(yB, yT, hz, 44, { flatBottomPow: 0.64 }),
      })),
      true,
      carbonMat
    );
    tagTier(noseBumperCap, 'hero');
    shellG.add(noseBumperCap);

    // 2) Continuous 44-seg Hermite-smoothed Compound-Curved Torpedo Forward Deck (`x = +0.946 -> +0.30`)
    const fwdTorpedoStations = smoothStations4(
      [
        [0.946, 0.172, 0.486, 0.186],
        [0.82, 0.156, 0.542, 0.228],
        [0.64, 0.148, 0.594, 0.254],
        [0.46, 0.146, 0.626, 0.264],
        [0.3, 0.146, 0.642, 0.278],
      ],
      2
    );
    const fwdTorpedo = createLoftedHull(
      fwdTorpedoStations.map(([x, yB, yT, hz]) => ({
        x,
        points: classAFuselageSectionYZ(yB, yT, hz, 44, { shoulderCrease: 0.04 }),
      })),
      true,
      primaryMat
    );
    tagTier(fwdTorpedo, 'hero');
    shellG.add(fwdTorpedo);

    // Sculpted Twin Ergonomic Foot / Knee Blisters Hermite-lofted organically on forward upper deck!
    ([-1, 1] as const).forEach((side) => {
      const bz = side * 0.132;
      const blisterStations = smoothStations4(
        [
          [0.84, 0.515, 0.542, 0.028],
          [0.74, 0.545, 0.608, 0.056],
          [0.62, 0.568, 0.642, 0.064],
          [0.5, 0.59, 0.654, 0.056],
          [0.39, 0.612, 0.644, 0.03],
        ],
        2
      );
      const blister = createLoftedHull(
        blisterStations.map(([x, yB, yT, hz]) => ({
          x,
          points: classAFuselageSectionYZ(yB, yT, hz, 24).map(([py, pz]) => [py, pz + bz]),
        })),
        true,
        primaryMat
      );
      tagTier(blister, 'hero');
      shellG.add(blister);
    });

    // 3) Sculpted Teardrop Skirted Front 20" Wheel Arch Fairing Blisters
    // Smooth 9-station aero teardrop taper (x = +0.87 -> -0.17) + uniform 12mm molded shell wall,
    // clearing full ±25° Ackermann steered tire envelope with >=20mm radial & lateral margin!
    ([-1, 1] as const).forEach((side) => {
      const skirtStations: Array<{
        x: number;
        zIn: number;
        zOut: number;
        ySkirt: number;
        yClear: number;
        yCrown: number;
      }> = [
        { x: 0.87, zIn: 0.205, zOut: 0.245, ySkirt: 0.34, yClear: 0.455, yCrown: 0.485 },
        { x: 0.78, zIn: 0.21, zOut: 0.44, ySkirt: 0.312, yClear: 0.515, yCrown: 0.556 },
        { x: 0.68, zIn: 0.216, zOut: 0.562, ySkirt: 0.282, yClear: 0.564, yCrown: 0.606 },
        { x: 0.56, zIn: 0.222, zOut: 0.616, ySkirt: 0.26, yClear: 0.592, yCrown: 0.634 },
        { x: 0.36, zIn: 0.23, zOut: 0.626, ySkirt: 0.252, yClear: 0.604, yCrown: 0.648 },
        { x: 0.16, zIn: 0.24, zOut: 0.616, ySkirt: 0.26, yClear: 0.592, yCrown: 0.634 },
        { x: 0.04, zIn: 0.25, zOut: 0.562, ySkirt: 0.282, yClear: 0.564, yCrown: 0.606 },
        { x: -0.06, zIn: 0.262, zOut: 0.44, ySkirt: 0.312, yClear: 0.515, yCrown: 0.556 },
        { x: -0.17, zIn: 0.284, zOut: 0.305, ySkirt: 0.34, yClear: 0.455, yCrown: 0.49 },
      ];
      const skirtBlister = createLoftedHull(
        skirtStations.map((s) => ({
          x: s.x,
          points: classASideFenderBlisterYZ(
            side,
            s.zIn,
            s.zOut,
            s.ySkirt,
            s.yClear,
            s.yCrown,
            0.012,
            16
          ),
        })),
        true,
        primaryMat
      );
      tagTier(skirtBlister, 'hero');
      shellG.add(skirtBlister);

      // Contrasting carbon teardrop wheel-arch lower edge trim lip following outer contour cleanly
      const archLip = createCurvedTube(
        [
          [0.78, 0.312, side * 0.442],
          [0.68, 0.282, side * 0.564],
          [0.56, 0.26, side * 0.618],
          [0.36, 0.252, side * 0.628],
          [0.16, 0.26, side * 0.618],
          [0.04, 0.282, side * 0.564],
          [-0.06, 0.312, side * 0.442],
        ],
        0.0085,
        secondaryMat,
        20,
        5
      );
      tagTier(archLip, 'standard');
      shellG.add(archLip);
    });

    // Enclosed matte-black inner wheel-arch splash liners + internal brake bulkhead guide sleeves + hood/bumper shutlines
    attachFrontWheelLinersAndGrommets(shellG, linerMat, trimMat, m.cncBillet, true);
    attachAutomotiveShutlineSeams(shellG, shutlineMat, m.cncBillet, {
      fwdX: 0.9,
      aftX: 0.54,
      yFwd: 0.506,
      yMid: 0.568,
      yAft: 0.614,
      halfZ: 0.088,
      bumperSeamX: 0.943,
      bumperYBot: 0.19,
      bumperYTop: 0.486,
      bumperHalfZ: 0.186,
    });

    // 4) Central 44-vertex Hermite-smoothed Open-Top Cockpit Waist Tub (`x = +0.306 -> -0.43 + sx`)
    const midTubStations = smoothStations4(
      [
        [0.306, 0.146, 0.642, 0.278],
        [0.14, 0.146, 0.625, 0.282],
        [-0.12, 0.146, 0.628, 0.302],
        ...(twoSeater
          ? ([
              [-0.46, 0.146, 0.635, 0.302],
              [-0.78, 0.146, 0.642, 0.298],
            ] as Array<[number, number, number, number]>)
          : []),
        [-0.428 + sx, 0.148, 0.648, 0.292],
      ],
      2
    );
    const midTubHull = createLoftedHull(
      midTubStations.map(([x, yB, yS, hz]) => ({
        x,
        points: classAOpenTubSectionYZ(yB, yS, hz, 0.016, 22),
      })),
      true,
      primaryMat
    );
    tagTier(midTubHull, 'hero');
    shellG.add(midTubHull);

    // 5) Enclosed Hermite-smoothed Open-Bottom Aero Rear Boat-Tail
    // Clears both spoked 26" (back edge -1.11 + sx) AND 400V hubless rear tire (back edge -1.168 + sx) by >=18mm!
    const tailArchEndX = isHublessRear ? -1.186 + sx : -1.135 + sx;
    tailTipX = tailArchEndX - 0.032;
    const rearTailStations = smoothStations5(
      [
        [-0.422 + sx, 0.175, 0.712, 0.942, 0.29],
        [-0.58 + sx, 0.185, 0.714, 0.924, 0.268],
        [-0.78 + sx, 0.205, 0.716, 0.878, 0.232],
        [-0.98 + sx, 0.235, 0.712, 0.818, 0.184],
        [tailArchEndX + 0.03, 0.285, 0.706, 0.76, 0.142],
        [tailArchEndX, 0.34, 0.702, 0.742, 0.126],
      ],
      2
    );
    const rearTailHull = createLoftedHull(
      rearTailStations.map(([x, ySk, yClr, yCr, oZ]) => ({
        x,
        points: classARearWheelArchSectionYZ(ySk, yClr, yCr, oZ, Math.min(oZ - 0.024, 0.132), 20),
      })),
      true,
      primaryMat
    );
    tagTier(rearTailHull, 'hero');
    shellG.add(rearTailHull);

    // Matte-black inner upper rear wheel-bay splash liner (theta PI..2*PI -> upper +Y arch, R=368mm >= +20mm clear)
    const rearWheelLiner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.368, 0.368, 0.24, 16, 1, true, Math.PI, Math.PI),
      linerMat
    );
    rearWheelLiner.rotation.x = Math.PI / 2;
    rearWheelLiner.position.set(rearAxleX, rearAxleY, 0);
    tagTier(rearWheelLiner, 'standard');
    shellG.add(rearWheelLiner);

    // Closed Boat-Tail Trailing Edge Cone strictly behind rear tire back edge
    const tailTipStations: Array<[number, number, number, number]> = [
      [tailArchEndX + 0.004, 0.36, 0.742, 0.124],
      [tailArchEndX - 0.014, 0.398, 0.737, 0.111],
      [tailTipX, 0.44, 0.728, 0.098],
    ];
    const tailTipCap = createLoftedHull(
      tailTipStations.map(([x, yB, yT, hz]) => ({
        x,
        points: classAFuselageSectionYZ(yB, yT, hz, 32),
      })),
      true,
      secondaryMat
    );
    tagTier(tailTipCap, 'hero');
    shellG.add(tailTipCap);

    // 6) Two-Tone Sweeping Lower Livery Skirt Band + Dynamic Speed Pinstripe + Flush Canopy EPDM Rabbet
    ([-1, 1] as const).forEach((side) => {
      const lowerLivery = createCurvedTube(
        [
          [0.94, 0.22, side * 0.186],
          [0.68, 0.205, side * 0.246],
          [0.02, 0.2, side * 0.296],
          [-0.28 + sx * 0.5, 0.21, side * 0.304],
          [-0.62 + sx, 0.26, side * 0.262],
          [-0.96 + sx, 0.33, side * 0.186],
          [-1.13 + sx, 0.42, side * 0.124],
        ],
        0.026,
        secondaryMat,
        22,
        6
      );
      tagTier(lowerLivery, 'hero');
      shellG.add(lowerLivery);

      const speedStripe = createCurvedTube(
        [
          [0.94, 0.34, side * 0.194],
          [0.48, 0.46, side * 0.27],
          [0.0, 0.495, side * 0.308],
          [-0.36 + sx * 0.5, 0.525, side * 0.307],
          [-0.78 + sx, 0.585, side * 0.238],
          [-1.13 + sx, 0.655, side * 0.128],
        ],
        0.005,
        accentMat,
        24,
        5
      );
      tagTier(speedStripe, 'standard');
      shellG.add(speedStripe);

      // Recessed 3.0 mm stepped EPDM flush-seat canopy rabbet along battle-hood cockpit coaming
      const epdmRabbet = createCurvedTube(
        [
          [0.3, 0.64, side * 0.274],
          [0.02, 0.624, side * 0.296],
          ...(twoSeater ? ([[-0.62, 0.638, side * 0.296]] as Vec3Tuple[]) : []),
          [-0.422 + sx, 0.648, side * 0.288],
        ],
        0.0044,
        epdmMat,
        16,
        5
      );
      tagTier(epdmRabbet, 'standard');
      shellG.add(epdmRabbet);
    });

    // 7) Flush Dark-Carbon Oval Rear Drivetrain/Motor Service Access Hatch on +Z Tail Flank!
    const hatchX = rearAxleX;
    const hatchY = 0.465;
    const hatchZ = 0.234;
    const hatchShape = new THREE.Shape();
    hatchShape.absellipse(0, 0, 0.145, 0.088, 0, Math.PI * 2, false, 0);
    const hatchGeo = new THREE.ExtrudeGeometry(hatchShape, {
      depth: 0.009,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0025,
      bevelSegments: 1,
      curveSegments: 20,
    });
    const serviceHatch = new THREE.Mesh(hatchGeo, carbonMat);
    serviceHatch.position.set(hatchX, hatchY, hatchZ);
    serviceHatch.rotation.y = 0.16;
    tagTier(serviceHatch, 'hero');
    shellG.add(serviceHatch);

    // 6 recessed stainless quarter-turn Dzus service fasteners around oval access hatch
    const dzusBolts: Array<{ pos: Vec3Tuple; dir: Vec3Tuple }> = [];
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      const lx = Math.cos(a) * 0.122;
      const ly = Math.sin(a) * 0.072;
      dzusBolts.push({
        pos: [hatchX + lx * Math.cos(0.16), hatchY + ly, hatchZ + 0.011 - lx * Math.sin(0.16)],
        dir: [Math.sin(0.16), 0, Math.cos(0.16)],
      });
    }
    const dzusInst = createHardwareFasteners(dzusBolts, 0.0038, 0.003, m.cncBillet);
    tagTier(dzusInst, 'background');
    shellG.add(dzusInst);

    attachHardpointMountGussets(shellG, hardpoints, twoSeater, stretch, carbonMat, m.cncBillet);

    // 8) Flush-Seated Articulated Race "Battle-Hood" Canopy (`${pfx}_canopy_front`) + Roof Camera/Light Mast!
    const hoodPivotX = 0.304;
    const hoodPivotY = 0.642;
    const hoodPivot = new THREE.Group();
    hoodPivot.position.set(hoodPivotX, hoodPivotY, 0);
    canopyG.add(hoodPivot);

    const hoodSpan = hoodPivotX - (-0.42 + sx); // Spans entire cockpit(s) seamlessly to rear tail crest!

    // Flush-Seated Clear-Cast UV-Epoxy / Polycarbonate Wrap-Around Racing Visor (1 transparent mesh -> 0 overdraw!)
    const visorStations = smoothStations4(
      [
        [-0.008, -0.004, 0.058, 0.268],
        [-0.12, -0.014, 0.205, 0.286],
        [-0.28, -0.016, 0.288, 0.294],
        [-hoodSpan * 0.62, -0.01, 0.294, 0.294],
        [-hoodSpan + 0.03, 0.012, 0.284, 0.286],
      ],
      2
    );
    const raceVisor = createLoftedHull(
      visorStations.map(([lx, yS, yC, hz]) => ({
        x: lx,
        points: classACanopyArchSectionYZ(yS, yC, hz, 0.007, 20, 0.84),
      })),
      true,
      glassMat
    );
    tagTier(raceVisor, 'hero');
    hoodPivot.add(raceVisor);

    // Sculpted Opaque Painted Battle-Hood Roof Cap Hermite-blended smoothly above the flush cast visor!
    const crownCapStations = smoothStations4(
      [
        [-0.18, 0.242, 0.304, 0.202],
        [-0.36, 0.276, 0.348, 0.228],
        ...(twoSeater
          ? ([[-0.78, 0.284, 0.372, 0.228]] as Array<[number, number, number, number]>)
          : []),
        [-hoodSpan + 0.01, 0.276, 0.336, 0.214],
      ],
      2
    );
    const crownCap = createLoftedHull(
      crownCapStations.map(([lx, yS, yC, hz]) => ({
        x: lx,
        points: classACanopyArchSectionYZ(yS, yC, hz, 0.013, 20, 0.72),
      })),
      true,
      primaryMat
    );
    tagTier(crownCap, 'hero');
    hoodPivot.add(crownCap);

    // Flush UV-Screened Epoxy Frit Border Rails, Billet Hinge Knuckles, Pneumatic Lift Struts & Latches
    ([-1, 1] as const).forEach((side) => {
      const rail = createCurvedTube(
        [
          [-0.004, -0.004, side * 0.271],
          [-hoodSpan * 0.5, -0.014, side * 0.295],
          [-hoodSpan + 0.006, 0.008, side * 0.286],
        ],
        0.0068,
        epoxyFritMat,
        14,
        5
      );
      tagTier(rail, 'hero');
      hoodPivot.add(rail);

      const knuckle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.028, 8),
        m.cncBillet
      );
      knuckle.rotation.x = Math.PI / 2;
      knuckle.position.set(hoodPivotX, hoodPivotY, side * 0.115);
      tagTier(knuckle, 'standard');
      canopyG.add(knuckle);
    });

    attachPneumaticGasStruts(
      hoodPivot,
      [-0.04, -0.006, 0.245],
      [-0.32, -0.014, 0.282],
      m.matteBlack,
      m.chrome,
      m.cncBillet
    );
    attachCanopyLatchHardware(
      hoodPivot,
      canopyG,
      [-hoodSpan + 0.045, 0.024, 0.254],
      [-0.382 + sx, 0.664, 0.254],
      accentMat,
      m.cncBillet
    );

    // F1-Style Sculpted Airfoil Roof Camera / LED Light Mast mounted cleanly on Battle-Hood Crown!
    const mastLocalX = twoSeater ? -0.66 : -0.44;
    const mastLocalY = twoSeater ? 0.362 : 0.342;
    const roofMast = createRoofCameraLightMast(mastLocalX, mastLocalY, {
      ctx,
      bodyMat: carbonMat,
      accentColorHex: opts.accentColorHex,
      billetMat: m.cncBillet,
    });
    hoodPivot.add(roofMast);

    registerCompartmentSubgroup(ctx, {
      id: `${pfx}_canopy_front`,
      partId: `${pfx}_canopy`,
      label: 'Streamliner Race Battle-Hood Canopy',
      group: hoodPivot,
      pivotLocal: [0, 0, 0],
      axisLocal: [0, 0, -1],
      maxAngleDeg: 58,
      motionType: 'hinge',
    });
  }

  // Register Aero Shell Part (`${pfx}_aero_shell`)
  const shellTitles: Record<AeroBodyStyle, string> = {
    panoramic: twoSeater ? '2P Swept Panoramic Wedge Fuselage' : 'Swept Panoramic Wedge Fuselage',
    roadster: twoSeater ? '2P Two-Tone Sculpted Roadster Tub' : 'Two-Tone Sculpted Roadster Boat-Hull Tub',
    streamliner: twoSeater ? '2P Full-Skirted Torpedo Streamliner Shell' : 'Full-Skirted Torpedo Streamliner Shell',
    touring: twoSeater ? '2P Panoramic Expedition Tourer Fuselage' : 'Panoramic Expedition Tourer Fuselage',
  };
  const shellDescs: Record<AeroBodyStyle, string> = {
    panoramic:
      'Class-A 44-segment Hermite-smoothed compound-curved wedge fuselage with recessed wheel-arch splash liners, panel shutlines, carbon nose splitter, Venturi diffuser, and exposed rear wheel architecture bolted to the 6 shared hardpoints.',
    roadster:
      'Two-tone 44-segment Hermite-smoothed speedster boat-hull nose and scalloped open-cockpit tub with recessed wheel-well liners, hinged rear deck trunk hatch, brushed side vents, and exposed rear swingarm.',
    streamliner:
      'Ultra-low-Cd 44-segment Hermite-smoothed full-length torpedo pod with twin ergonomic foot/knee blisters, matte-carbon nose bumper cap, skirted front wheel arches with inner splash liners, open-bottom enclosed rear tail, and flush carbon service hatch.',
    touring:
      'All-weather 44-segment Hermite-smoothed panoramic wedge fuselage configured for long-distance expedition touring with recessed wheel-arch liners, exposed rear wheel, and modular luggage hardpoints.',
  };

  const shellFits: Record<string, MechanicalFitRule> = {
    [`${pfx}_canopy`]: { maxSocketOverlap: 0.035, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
    [`${pfx}_lights`]: { maxSocketOverlap: 0.03, alignmentTolerance: 0.06 },
    [`${pfx}_interior`]: { maxSocketOverlap: 0.03, alignmentTolerance: 0.08, slideAxis: [0, 1, 0] },
  };
  registerLabelAnchor(ctx, {
    id: `${pfx}_shell_lbl`,
    partId: `${pfx}_aero_shell`,
    label: shellTitles[style],
    detail: 'Modular Class-A bolt-on body shell anchored to the 6 shared skateboard hardpoints.',
    category: 'Bodywork',
    targetObject: shellG,
    localOffset: [0.06, 0.42, 0.295],
    leaderDir: [0.2, 0.5, 0.85],
  });
  ctx.registerPart(
    `${pfx}_aero_shell`,
    shellTitles[style],
    'Bodywork',
    shellDescs[style],
    shellG,
    [0, 0.36, 0],
    shellFits
  );
  registeredPartIds.push(`${pfx}_aero_shell`);

  // Register Canopy / Roadster Aero Hardware Part (`${pfx}_canopy`)
  const canopyTitles: Record<AeroBodyStyle, string> = {
    panoramic: 'Flush Cast-Epoxy Panoramic Canopy & Targa Roof',
    roadster: 'Twin Cast-Polycarbonate Flyscreens & Rollover Hoops',
    streamliner: 'Flush Cast-Visor Battle-Hood & Roof Camera Mast',
    touring: 'Flush Cast-Epoxy Expedition Canopy & Roof Rails',
  };
  const canopyDescs: Record<AeroBodyStyle, string> = {
    panoramic:
      'Flush-seated clear-cast UV-epoxy/polycarbonate panoramic nose-windshield bonded into a 3 mm stepped EPDM rabbet with ceramic frit border, paired with an articulated gas-strut Targa roof hatch and dual anodized release latches.',
    roadster:
      'Twin frameless curved cast-polycarbonate aero flyscreens on CNC anodized stanchions paired with braced structural twin rollover hoops.',
    streamliner:
      'Removable articulated race battle-hood canopy with flush-seated clear-cast UV-epoxy wrap-around visor, stepped EPDM rabbet, anodized release latches, and top-mounted airfoil camera/LED mast pod.',
    touring:
      'Flush-seated clear-cast UV-epoxy/polycarbonate panoramic windshield and hinged all-weather Targa roof hatch fitted with brushed expedition rails and twin billet gas struts.',
  };

  registerLabelAnchor(ctx, {
    id: `${pfx}_canopy_lbl`,
    partId: `${pfx}_canopy`,
    label: canopyTitles[style],
    detail: canopyDescs[style],
    category: 'Bodywork',
    targetObject: canopyG,
    localOffset: style === 'roadster' ? [-0.48 + sx, 0.88, 0.1] : [-0.14, 0.96, 0],
    leaderDir: [0.1, 1, 0.25],
  });
  ctx.registerPart(
    `${pfx}_canopy`,
    canopyTitles[style],
    'Bodywork',
    canopyDescs[style],
    canopyG,
    [0.08, 0.58, 0]
  );
  registeredPartIds.push(`${pfx}_canopy`);

  // =========================================================================
  // PART 5: NOSE RAM-AIR INTAKE, RAZOR LED DRLS, MIRRORS & TAIL BAR (`${pfx}_lights`)
  // =========================================================================
  const lightsG = createNoseIntakeAndLedModule({
    ctx,
    style,
    noseTipX,
    noseCenterY,
    tailX: tailTipX,
    tailY: tailLightY,
    tailHalfZ: tailLightHalfZ,
    accentColorHex: opts.accentColorHex,
    trimMat,
    carbonMat,
    billetMat: m.cncBillet,
    includeWingMirrors,
    mirrorCowlX: style === 'roadster' ? 0.31 : 0.34,
    mirrorCowlY: style === 'roadster' ? 0.592 : 0.616,
    mirrorCowlHalfZ: style === 'roadster' ? 0.242 : 0.236,
    includeRearLightbar,
  });

  registerLabelAnchor(ctx, {
    id: `${pfx}_lights_nose_lbl`,
    partId: `${pfx}_lights`,
    label: 'Ram-Air Nose Port & Razor LED DRLs',
    detail: 'Recessed circular ram-air duct with anodized mesh grille and flush horizontal LED projector optics.',
    category: 'Lighting',
    targetObject: lightsG,
    localOffset: [noseTipX - 0.03, noseCenterY + 0.02, 0],
    leaderDir: [0.9, 0.45, 0],
  });
  ctx.registerPart(
    `${pfx}_lights`,
    style === 'streamliner'
      ? 'Ram-Air Nose Port, Razor LEDs & Boat-Tail Bar'
      : 'Ram-Air Nose Port, Razor LEDs & Wing Mirrors',
    'Lighting',
    'Recessed circular ram-air nose intake duct with mesh grille, flush horizontal razor LED DRL/projector pods, and integrated aerodynamic rear brake/turn lighting.',
    lightsG,
    [0, 0, 0]
  );
  registeredPartIds.push(`${pfx}_lights`);

  return {
    style,
    noseTipX,
    tailTipX,
    registeredPartIds,
  };
}
