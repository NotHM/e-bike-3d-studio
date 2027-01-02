import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {
  BikeModelId,
  FrameStructuralReport,
  GeometricCollisionHotspot,
  RegisteredPart,
  StructuralStrainHotspot,
  TubeStressResult,
  VehicleMassReport,
} from '../types/studio';

const COLOR_SAFE = new THREE.Color(0x38bdf8); // FoS >= 4.0
const COLOR_GOOD = new THREE.Color(0x22c55e); // FoS ~ 2.5
const COLOR_WARN = new THREE.Color(0xf59e0b); // FoS ~ 1.6
const COLOR_CRIT = new THREE.Color(0xef4444); // FoS < 1.2

function markHelperDeep(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    child.userData.isNonSolidHelper = true;
  });
}

function disposeObjectTree(group: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  group.traverse((child) => {
    const mesh = child as THREE.Mesh | THREE.Line;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) {
        if (!seenMat.has(m)) {
          seenMat.add(m);
          m.dispose();
        }
      }
    } else if (mat && !seenMat.has(mat)) {
      seenMat.add(mat);
      mat.dispose();
    }
  });
  group.clear();
}

function sampleStressColor(tube: TubeStressResult, out: THREE.Color): void {
  const fos = tube.fos;
  if (fos >= 4.0) {
    out.copy(COLOR_SAFE);
  } else if (fos >= 2.5) {
    out.copy(COLOR_GOOD).lerp(COLOR_SAFE, (fos - 2.5) / 1.5);
  } else if (fos >= 1.6) {
    out.copy(COLOR_WARN).lerp(COLOR_GOOD, (fos - 1.6) / 0.9);
  } else if (fos >= 1.2) {
    out.copy(COLOR_CRIT).lerp(COLOR_WARN, (fos - 1.2) / 0.4);
  } else {
    out.copy(COLOR_CRIT);
  }
}

function buildCheckeredCogBall(radius: number): THREE.Group {
  const g = new THREE.Group();
  const amberMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.3,
    depthTest: false,
  });
  const slateMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.38,
    metalness: 0.45,
    depthTest: false,
  });

  // 8 aerospace CG target octants (pure geometry, zero canvas/DOM dependency)
  for (let iy = 0; iy < 2; iy++) {
    const thetaStart = iy * (Math.PI * 0.5);
    for (let ix = 0; ix < 4; ix++) {
      const phiStart = ix * (Math.PI * 0.5);
      const isAmber = (ix + iy) % 2 === 0;
      const octGeo = new THREE.SphereGeometry(
        radius,
        6,
        5,
        phiStart,
        Math.PI * 0.5,
        thetaStart,
        Math.PI * 0.5
      );
      const oct = new THREE.Mesh(octGeo, isAmber ? amberMat : slateMat);
      oct.renderOrder = 20;
      g.add(oct);
    }
  }

  // Thin bright equatorial crosshair ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.18, 0.0024, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, depthTest: false })
  );
  ring.rotation.x = Math.PI / 2;
  ring.renderOrder = 21;
  g.add(ring);

  return g;
}

type VeinCueStyle = 'critical' | 'warn' | 'collision' | 'collision_warn';
const strainTextureCache = new Map<VeinCueStyle, THREE.Texture>();

/**
 * Generates a crisp procedural 4-arc curved stress-vein emblem texture:
 * - Red (`critical` / `warn`): DSM structural material/load overload
 * - Yellow (`collision` / `collision_warn`): exact geometric tire/spoke/clearance collision
 * Pure Canvas2D in browser WebGL with zero-DOM DataTexture fallback for headless Bun/Node audits.
 */
function getStrainPopTexture(style: VeinCueStyle): THREE.Texture {
  const cached = strainTextureCache.get(style);
  if (cached) return cached;

  if (typeof document !== 'undefined') {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, size, size);
      const cx = size * 0.5;
      const cy = size * 0.5;
      const rTip = 102;
      const halfSpan = 0.60;
      const tilt = style === 'collision' || style === 'collision_warn' ? 0.22 : -0.24;
      const cInner = -4;
      const cOuter = 44;

      const fillHex =
        style === 'critical'
          ? '#e11d1d'
          : style === 'warn'
            ? '#f97316'
            : style === 'collision'
              ? '#facc15'
              : '#fde047';
      const strokeHex =
        style === 'collision' || style === 'collision_warn'
          ? 'rgba(66, 32, 6, 0.78)'
          : style === 'critical'
            ? 'rgba(69, 10, 10, 0.55)'
            : 'rgba(124, 45, 18, 0.55)';
      const tipRoundW = 7;

      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      const drawFourArcs = () => {
        for (let k = 0; k < 4; k++) {
          const ang = k * (Math.PI * 0.5) + tilt;
          const a0 = ang - halfSpan;
          const a1 = ang + halfSpan;
          const x0 = cx + rTip * Math.cos(a0);
          const y0 = cy + rTip * Math.sin(a0);
          const x1 = cx + rTip * Math.cos(a1);
          const y1 = cy + rTip * Math.sin(a1);

          const ux = Math.cos(ang);
          const uy = Math.sin(ang);
          const ox = cx + cOuter * ux;
          const oy = cy + cOuter * uy;
          const ix = cx + cInner * ux;
          const iy = cy + cInner * uy;

          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(ox, oy, x1, y1);
          ctx.quadraticCurveTo(ix, iy, x0, y0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      };

      // High-contrast dark edge halo so red & yellow arcs read cleanly on both dark & white frames
      ctx.fillStyle = strokeHex;
      ctx.strokeStyle = strokeHex;
      ctx.lineWidth = tipRoundW + 6;
      drawFourArcs();

      // Main vivid 4-arc stress/collision crescents
      ctx.fillStyle = fillHex;
      ctx.strokeStyle = fillHex;
      ctx.lineWidth = tipRoundW;
      drawFourArcs();

      ctx.restore();

      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      strainTextureCache.set(style, tex);
      return tex;
    }
  }

  // Headless Bun/Node fallback (zero DOM dependency)
  const w = 16;
  const data = new Uint8Array(w * w * 4);
  const isYellow = style === 'collision' || style === 'collision_warn';
  const r = isYellow ? 250 : style === 'critical' ? 225 : 249;
  const g = isYellow ? 204 : style === 'critical' ? 29 : 115;
  const b = isYellow ? 21 : style === 'critical' ? 29 : 22;
  for (let i = 0; i < w * w; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 220;
  }
  const fallback = new THREE.DataTexture(data, w, w, THREE.RGBAFormat, THREE.UnsignedByteType);
  fallback.needsUpdate = true;
  strainTextureCache.set(style, fallback);
  return fallback;
}

/**
 * 3D engineering telemetry overlays (Center-of-Gravity reticle + weight arrows,
 * Space-Frame DSM Von Mises stress-sleeve heatmap, subtle 4-arc red stress-vein
 * strain-pop sprites, and sub-mm collision flash marker).
 */
export class EngineeringOverlayRig {
  public readonly group = new THREE.Group();

  private readonly cogGroup = new THREE.Group();
  private readonly stressGroup = new THREE.Group();
  private readonly strainPopGroup = new THREE.Group();
  private readonly collisionPopGroup = new THREE.Group();
  private readonly collisionGroup = new THREE.Group();

  private criticalPulseRing: THREE.Mesh | null = null;
  private strainSprites: Array<{
    sprite: THREE.Sprite;
    baseScale: number;
    severity: 'critical' | 'warn';
    phase: number;
  }> = [];
  private collisionPopSprites: Array<{
    sprite: THREE.Sprite;
    baseScale: number;
    severity: 'critical' | 'warn';
    phase: number;
  }> = [];
  private strainPopTriggerSec: number | null = null;
  private collisionPopTriggerSec: number | null = null;
  private lastHotspotSignature = '';
  private lastCollisionPopSignature = '';
  private collisionSphere: THREE.Mesh | null = null;
  private collisionRing: THREE.Mesh | null = null;
  private collisionFlashStart: number | null = null;
  private lastElapsed = 0;

  constructor() {
    this.group.name = 'engineering_overlays';
    this.group.userData.isNonSolidHelper = true;
    this.cogGroup.visible = false;
    this.stressGroup.visible = false;
    this.strainPopGroup.visible = false;
    this.collisionPopGroup.visible = false;
    this.collisionGroup.visible = false;
    this.group.add(
      this.cogGroup,
      this.stressGroup,
      this.strainPopGroup,
      this.collisionPopGroup,
      this.collisionGroup
    );
    this.initCollisionMarker();
  }

  private initCollisionMarker(): void {
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0.9,
      depthTest: false,
      toneMapped: false,
    });
    this.collisionSphere = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 10), sphereMat);
    this.collisionSphere.renderOrder = 28;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthTest: false,
      toneMapped: false,
    });
    this.collisionRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.004, 6, 20), ringMat);
    this.collisionRing.renderOrder = 27;

    this.collisionGroup.add(this.collisionSphere, this.collisionRing);
    markHelperDeep(this.collisionGroup);
  }

  public setCogReport(report: VehicleMassReport | null, visible: boolean): void {
    disposeObjectTree(this.cogGroup);
    this.cogGroup.visible = Boolean(visible && report);
    if (!visible || !report) return;

    const [cx, cy, cz] = report.cogWorld;

    // 1. Checkered aerospace CG sphere at exact world CoG
    const ball = buildCheckeredCogBall(0.042);
    ball.position.set(cx, cy, cz);
    this.cogGroup.add(ball);

    // 2. Dashed vertical plumb line straight to ground plane y = 0.004
    const plumbGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(cx, Math.max(0.004, cy - 0.042), cz),
      new THREE.Vector3(cx, 0.004, cz),
    ]);
    const plumbMat = new THREE.LineDashedMaterial({
      color: 0xfbbf24,
      dashSize: 0.03,
      gapSize: 0.02,
      transparent: true,
      opacity: 0.85,
    });
    const plumb = new THREE.Line(plumbGeo, plumbMat);
    plumb.computeLineDistances();
    this.cogGroup.add(plumb);

    // 3. Ground contact reticle rings at y = 0.004
    const reticleMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    [0.055, 0.095].forEach((r, idx) => {
      const rMesh = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.005, r, 32),
        idx === 0 ? reticleMat : reticleMat.clone()
      );
      rMesh.rotation.x = -Math.PI / 2;
      rMesh.position.set(cx, 0.004, cz);
      this.cogGroup.add(rMesh);
    });

    // 4. Subtle front (+X) / rear (-X) weight distribution arrows scaled by %
    const makeWeightArrow = (dirX: 1 | -1, pct: number, colorHex: number) => {
      const shaftLen = Math.max(0.08, (Math.max(5, Math.min(95, pct)) / 100) * 0.48);
      const arrowMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      });
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(shaftLen, 0.004, 0.014), arrowMat);
      shaft.position.set(cx + dirX * (0.095 + shaftLen * 0.5), 0.005, cz);
      this.cogGroup.add(shaft);

      const head = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.052, 6), arrowMat);
      head.rotation.z = dirX > 0 ? -Math.PI / 2 : Math.PI / 2;
      head.position.set(cx + dirX * (0.095 + shaftLen + 0.022), 0.005, cz);
      this.cogGroup.add(head);
    };
    makeWeightArrow(1, report.frontWeightPct, 0x38bdf8);
    makeWeightArrow(-1, report.rearWeightPct, 0xf97316);

    markHelperDeep(this.cogGroup);
  }

  public setStructuralReport(report: FrameStructuralReport | null, visible: boolean): void {
    disposeObjectTree(this.stressGroup);
    this.criticalPulseRing = null;
    this.stressGroup.visible = Boolean(visible && report && report.tubes.length > 0);
    if (!visible || !report || report.tubes.length === 0) return;

    const up = new THREE.Vector3(0, 1, 0);
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    const dir = new THREE.Vector3();
    const color = new THREE.Color();

    for (const tube of report.tubes) {
      pA.set(tube.a[0], tube.a[1], tube.a[2]);
      pB.set(tube.b[0], tube.b[1], tube.b[2]);
      dir.subVectors(pB, pA);
      const len = dir.length();
      if (len < 0.002) continue;

      sampleStressColor(tube, color);
      const isCrit = tube.id === report.criticalTubeId || tube.fos < 1.2;
      const sleeveR = 0.024 + Math.min(0.012, tube.stressRatio * 0.012);

      const mat = new THREE.MeshStandardMaterial({
        color: color.clone(),
        emissive: color.clone(),
        emissiveIntensity: isCrit ? 1.65 : 0.45 + tube.stressRatio * 0.55,
        transparent: true,
        opacity: isCrit ? 0.82 : 0.56,
        roughness: 0.25,
        metalness: 0.1,
        depthWrite: false,
        toneMapped: !isCrit,
      });

      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(sleeveR, sleeveR, len, 10, 1, true),
        mat
      );
      sleeve.position.copy(pA).add(pB).multiplyScalar(0.5);
      sleeve.quaternion.setFromUnitVectors(up, dir.normalize());
      sleeve.renderOrder = 14;
      this.stressGroup.add(sleeve);

      if (tube.id === report.criticalTubeId) {
        const ringMat = new THREE.MeshBasicMaterial({
          color: tube.fos < 1.6 ? 0xef4444 : 0xf59e0b,
          transparent: true,
          opacity: 0.92,
          side: THREE.DoubleSide,
          depthTest: false,
          toneMapped: false,
        });
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(sleeveR * 1.9, 0.0055, 8, 24),
          ringMat
        );
        ring.position.copy(pA).add(pB).multiplyScalar(0.5);
        ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
        ring.renderOrder = 22;
        this.stressGroup.add(ring);
        this.criticalPulseRing = ring;
      }
    }

    markHelperDeep(this.stressGroup);
  }

  /**
   * Renders small, subtle 4-arc red stress-vein sprites directly beside overloaded
   * structural frame tubes/joints whenever real 3D DSM math flags low safety margins.
   */
  public setStrainHotspots(
    hotspots: StructuralStrainHotspot[],
    visible: boolean,
    triggerPop = false
  ): void {
    // Dispose per-sprite materials without disposing the cached shared canvas textures
    for (const entry of this.strainSprites) {
      entry.sprite.material.dispose();
    }
    this.strainSprites = [];
    this.strainPopGroup.clear();

    const active = Boolean(visible && hotspots.length > 0);
    this.strainPopGroup.visible = active;
    if (!active) {
      this.lastHotspotSignature = '';
      this.strainPopTriggerSec = null;
      return;
    }

    const sig = hotspots.map((h) => `${h.tubeId}:${h.severity}:${h.fos.toFixed(1)}`).join('|');
    if (triggerPop || sig !== this.lastHotspotSignature) {
      this.strainPopTriggerSec = this.lastElapsed;
    }
    this.lastHotspotSignature = sig;

    hotspots.forEach((hs, idx) => {
      const mat = new THREE.SpriteMaterial({
        map: getStrainPopTexture(hs.severity),
        transparent: true,
        opacity: hs.severity === 'critical' ? 0.94 : 0.84,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
      const baseScale = hs.severity === 'critical' ? 0.086 : 0.072;
      const sprite = new THREE.Sprite(mat);
      sprite.name = `strain_pop_${hs.tubeId}`;
      sprite.position.set(hs.position[0], hs.position[1], hs.position[2]);
      sprite.scale.set(baseScale, baseScale, 1);
      sprite.renderOrder = 32;
      sprite.userData.isNonSolidHelper = true;
      sprite.userData.isDecal = true;
      sprite.userData.skipZebra = true;
      sprite.userData.strainHotspot = hs;

      this.strainPopGroup.add(sprite);
      this.strainSprites.push({
        sprite,
        baseScale,
        severity: hs.severity,
        phase: idx * 1.15,
      });
    });

    markHelperDeep(this.strainPopGroup);
  }

  public hasActiveStrainPop(): boolean {
    return (
      (this.strainPopGroup.visible && this.strainSprites.length > 0) ||
      (this.collisionPopGroup.visible && this.collisionPopSprites.length > 0)
    );
  }

  /**
   * Renders small, toggleable YELLOW 4-arc stress-vein sprites right at mathematically
   * verified tire-circumference, spoke-plane, fork-crown, or steering-sweep collisions.
   */
  public setCollisionHotspots(
    hotspots: GeometricCollisionHotspot[],
    visible: boolean,
    triggerPop = false
  ): void {
    for (const entry of this.collisionPopSprites) {
      entry.sprite.material.dispose();
    }
    this.collisionPopSprites = [];
    this.collisionPopGroup.clear();

    const active = Boolean(visible && hotspots.length > 0);
    this.collisionPopGroup.visible = active;
    if (!active) {
      this.lastCollisionPopSignature = '';
      this.collisionPopTriggerSec = null;
      return;
    }

    const sig = hotspots
      .map((h) => `${h.partA}:${h.partB}:${h.category}:${h.penetrationMm.toFixed(0)}`)
      .join('|');
    if (triggerPop || sig !== this.lastCollisionPopSignature) {
      this.collisionPopTriggerSec = this.lastElapsed;
    }
    this.lastCollisionPopSignature = sig;

    hotspots.slice(0, 6).forEach((hs, idx) => {
      const style: VeinCueStyle = hs.severity === 'critical' ? 'collision' : 'collision_warn';
      const mat = new THREE.SpriteMaterial({
        map: getStrainPopTexture(style),
        transparent: true,
        opacity: hs.severity === 'critical' ? 0.96 : 0.86,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
      const baseScale = hs.severity === 'critical' ? 0.088 : 0.072;
      const sprite = new THREE.Sprite(mat);
      sprite.name = `collision_pop_${hs.id}`;
      sprite.position.set(hs.position[0], hs.position[1], hs.position[2]);
      sprite.scale.set(baseScale, baseScale, 1);
      sprite.renderOrder = 33;
      sprite.userData.isNonSolidHelper = true;
      sprite.userData.isDecal = true;
      sprite.userData.skipZebra = true;
      sprite.userData.collisionHotspot = hs;

      this.collisionPopGroup.add(sprite);
      this.collisionPopSprites.push({
        sprite,
        baseScale,
        severity: hs.severity,
        phase: idx * 0.95 + 0.4,
      });
    });

    markHelperDeep(this.collisionPopGroup);
  }

  public hasActiveCollisionPop(): boolean {
    return this.collisionPopGroup.visible && this.collisionPopSprites.length > 0;
  }

  public flashCollisionPoint(worldPos: [number, number, number] | null): void {
    if (!worldPos) {
      this.collisionGroup.visible = false;
      this.collisionFlashStart = null;
      return;
    }
    this.collisionGroup.position.set(worldPos[0], worldPos[1], worldPos[2]);
    this.collisionGroup.visible = true;
    this.collisionFlashStart = this.lastElapsed;
  }

  public update(elapsedSec: number): void {
    this.lastElapsed = elapsedSec;

    if (this.criticalPulseRing && this.stressGroup.visible) {
      const pulse = 1 + Math.sin(elapsedSec * 5.2) * 0.22;
      this.criticalPulseRing.scale.set(pulse, pulse, pulse);
      const rMat = this.criticalPulseRing.material as THREE.MeshBasicMaterial;
      rMat.opacity = 0.65 + 0.3 * Math.sin(elapsedSec * 5.2);
    }

    if (this.strainPopGroup.visible && this.strainSprites.length > 0) {
      const popAge =
        this.strainPopTriggerSec !== null
          ? Math.max(0, elapsedSec - this.strainPopTriggerSec)
          : 1.0;
      // Crisp, subtle spring pop-in on frame/tube tweak (0.42s), then calm rhythmic throb
      const popFactor =
        popAge < 0.42
          ? 1.0 - 0.72 * Math.exp(-popAge * 10.5) * Math.cos(popAge * 14.5)
          : 1.0;

      for (const entry of this.strainSprites) {
        const freq = entry.severity === 'critical' ? 4.4 : 2.8;
        const beat = Math.pow(Math.max(0, Math.sin(elapsedSec * freq + entry.phase)), 2);
        const pulse = 1.0 + (entry.severity === 'critical' ? 0.085 : 0.055) * beat;
        const s = entry.baseScale * popFactor * pulse;
        entry.sprite.scale.set(s, s, 1);
        entry.sprite.material.rotation =
          (entry.severity === 'critical' ? 0.055 : 0.03) *
          Math.sin(elapsedSec * (freq * 0.5) + entry.phase);
      }
    }

    if (this.collisionPopGroup.visible && this.collisionPopSprites.length > 0) {
      const popAge =
        this.collisionPopTriggerSec !== null
          ? Math.max(0, elapsedSec - this.collisionPopTriggerSec)
          : 1.0;
      const popFactor =
        popAge < 0.42
          ? 1.0 - 0.72 * Math.exp(-popAge * 10.5) * Math.cos(popAge * 14.5)
          : 1.0;

      for (const entry of this.collisionPopSprites) {
        const freq = entry.severity === 'critical' ? 4.8 : 3.0;
        const beat = Math.pow(Math.max(0, Math.sin(elapsedSec * freq + entry.phase)), 2);
        const pulse = 1.0 + (entry.severity === 'critical' ? 0.09 : 0.055) * beat;
        const s = entry.baseScale * popFactor * pulse;
        entry.sprite.scale.set(s, s, 1);
        entry.sprite.material.rotation =
          (entry.severity === 'critical' ? -0.06 : -0.03) *
          Math.sin(elapsedSec * (freq * 0.5) + entry.phase);
      }
    }

    if (this.collisionGroup.visible && this.collisionSphere && this.collisionRing) {
      const age =
        this.collisionFlashStart !== null ? Math.max(0, elapsedSec - this.collisionFlashStart) : 0;
      const pulse = 0.95 + Math.sin(elapsedSec * 12) * 0.25;
      const ringScale = 0.9 + ((age * 2.4) % 1.4);
      this.collisionSphere.scale.setScalar(pulse);
      this.collisionRing.scale.setScalar(ringScale);
      this.collisionRing.rotation.x = Math.PI / 2;
      const rMat = this.collisionRing.material as THREE.MeshBasicMaterial;
      rMat.opacity = Math.max(0.15, 0.9 - ((age * 2.4) % 1.4) * 0.55);
    }
  }

  public dispose(): void {
    disposeObjectTree(this.cogGroup);
    disposeObjectTree(this.stressGroup);
    for (const entry of this.strainSprites) {
      entry.sprite.material.dispose();
    }
    this.strainSprites = [];
    this.strainPopGroup.clear();
    for (const entry of this.collisionPopSprites) {
      entry.sprite.material.dispose();
    }
    this.collisionPopSprites = [];
    this.collisionPopGroup.clear();
    disposeObjectTree(this.collisionGroup);
    this.criticalPulseRing = null;
    this.collisionSphere = null;
    this.collisionRing = null;
  }
}

interface EnrichedOverrideEntry {
  partId: string;
  file?: string;
  url?: string;
  position?: [number, number, number];
  rotation?: [number, number, number];
  scale?: [number, number, number];
}

interface EnrichedManifest {
  overrides?: EnrichedOverrideEntry[];
  items?: EnrichedOverrideEntry[];
}

function getBaseUrl(): string {
  const meta = import.meta as ImportMeta & { env?: { BASE_URL?: string } };
  const raw = meta.env?.BASE_URL ?? '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

/**
 * Silently attempts to fetch optional enriched hero `.glb` overrides generated by
 * `sparky-cad enrich` (`public/models/enriched/<modelId>/manifest.json`).
 * Returns `0` cleanly on 404/offline with zero console errors.
 */
export async function loadEnrichedHeroGlbOverrides(
  modelId: BikeModelId,
  bikeRoot: THREE.Group,
  partRegistry: RegisteredPart[],
  clippingPlanes?: THREE.Plane[]
): Promise<number> {
  if (typeof fetch !== 'function') return 0;

  const baseDir = `${getBaseUrl()}models/enriched/${modelId}/`;
  let manifest: EnrichedManifest;
  try {
    const res = await fetch(`${baseDir}manifest.json`, { cache: 'no-cache' });
    if (!res.ok) return 0;
    const text = await res.text();
    if (!text.trim().startsWith('{')) return 0;
    manifest = JSON.parse(text) as EnrichedManifest;
  } catch {
    return 0;
  }

  const entries = manifest.overrides ?? manifest.items ?? [];
  if (!Array.isArray(entries) || entries.length === 0) return 0;

  const partMap = new Map<string, RegisteredPart>();
  for (const p of partRegistry) {
    partMap.set(p.id, p);
  }

  const loader = new GLTFLoader();
  let loadedCount = 0;

  for (const entry of entries) {
    const relUrl = entry.url ?? entry.file;
    if (!relUrl) continue;
    const fullUrl = relUrl.startsWith('http') || relUrl.startsWith('/') ? relUrl : `${baseDir}${relUrl}`;
    try {
      const gltf = await loader.loadAsync(fullUrl);
      const targetPart = partMap.get(entry.partId);
      const host = targetPart?.group ?? bikeRoot;
      const root = gltf.scene;
      root.userData.isEnrichedHero = true;
      root.userData.partId = targetPart?.id ?? entry.partId;
      if (entry.position) root.position.set(...entry.position);
      if (entry.rotation) root.rotation.set(...entry.rotation);
      if (entry.scale) root.scale.set(...entry.scale);

      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.userData.partId = targetPart?.id ?? entry.partId;
          mesh.userData.isEnrichedHero = true;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (mat && (mat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
              const std = mat as THREE.MeshStandardMaterial;
              std.metalness = Math.max(std.metalness, 0.35);
              std.roughness = Math.min(std.roughness, 0.42);
              std.envMapIntensity = 1.15;
            }
            if (mat && clippingPlanes && clippingPlanes.length > 0) {
              mat.clippingPlanes = clippingPlanes;
              mat.clipShadows = true;
              mat.needsUpdate = true;
            }
          }
        }
      });

      host.add(root);
      loadedCount += 1;
    } catch {
      // Silently ignore missing/invalid optional hero GLB asset
    }
  }

  return loadedCount;
}
