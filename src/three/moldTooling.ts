import * as THREE from 'three';
import type { BikeFrameGeometrySpec } from '../logic/frameGeometry';
import type { VehicleBuildArchitecture } from '../logic/minimalistBom';
import type { MoldMaterialTier } from '../types/studio';
import { buildRecumbentModelYMoldOverlay } from './recumbentModelYMoldOverlay';

export type MoldViewMode = 'off' | 'frame' | 'fork' | 'both' | 'wheel';

export interface MoldRebuildOptions {
  twoSeaterMode?: boolean;
  materialTier?: MoldMaterialTier;
}

export const MOLD_MATERIAL_TIER_SPECS: Record<
  MoldMaterialTier,
  {
    label: string;
    shortLabel: string;
    leftHex: number;
    rightHex: number;
    metalness: number;
    roughness: number;
    clearcoat: number;
    opacity: number;
    minDraftDeg: number;
    maxCureC: number;
    pullLife: string;
  }
> = {
  petg_t1: {
    label: 'T1 · PETG / ABS-GF Direct FDM',
    shortLabel: 'T1 PETG',
    leftHex: 0x38bdf8,
    rightHex: 0x64748b,
    metalness: 0.25,
    roughness: 0.3,
    clearcoat: 0.55,
    opacity: 0.42,
    minDraftDeg: 4.5,
    maxCureC: 50,
    pullLife: '1–3 pulls (room-temp)',
  },
  pa12cf_t2: {
    label: 'T2 · PA12-CF / PC-CF Heated FDM',
    shortLabel: 'T2 PA12-CF',
    leftHex: 0x3b82f6,
    rightHex: 0x475569,
    metalness: 0.38,
    roughness: 0.38,
    clearcoat: 0.45,
    opacity: 0.48,
    minDraftDeg: 4.0,
    maxCureC: 130,
    pullLife: '5–20 pulls (OOA / VARTM)',
  },
  cfrp_splash_t3: {
    label: 'T3 · PU Tooling Board + CFRP Splash',
    shortLabel: 'T3 CFRP Splash',
    leftHex: 0x14b8a6,
    rightHex: 0x1e3a5f,
    metalness: 0.42,
    roughness: 0.2,
    clearcoat: 0.85,
    opacity: 0.5,
    minDraftDeg: 3.5,
    maxCureC: 160,
    pullLife: '50–300 pulls (prepreg)',
  },
  billet_7075_t4: {
    label: 'T4 · CNC 7075-T6 Billet Matched Die',
    shortLabel: 'T4 Billet 7075',
    leftHex: 0xcbd5e1,
    rightHex: 0x64748b,
    metalness: 0.88,
    roughness: 0.22,
    clearcoat: 0.4,
    opacity: 0.58,
    minDraftDeg: 3.0,
    maxCureC: 200,
    pullLife: '500–5,000+ pulls (100 bar)',
  },
};

/**
 * Interactive 3D Composite & CNC Clamshell Mold Viewer ("SparkFoundry Mold Tooling" — v3 DFM).
 *
 * Features:
 * - Contoured >=3.5° beveled-draft stepped clamshells per vehicle (incl. Aero Beam Road Bike,
 *   Utility Cargo step-through keel, Tandem twin-BB, Velomobile teardrop + wheel-well plugs).
 * - True 5-zone perimeter flanges (flash land, resin catch moat, inboard O-ring seal groove,
 *   outboard M8 clamp bolts + asymmetric tapered brass dowels & steel bushings, R6 vac-bag skirt).
 * - Interlocking 15° dovetail 220x220 mm FDM tile seams & orthogonal tie-rod bosses.
 * - Per-archetype silicone bladders, AN-4 inflation stems & lost-foam washout drain ports.
 * - Reverse-trike dual A-arm compression dies (replaces fake fork slabs on trikes).
 * - Dedicated "One Last Thing" Wheel Mold Mode for `wheel_00` (6-sector radial rim + cheeks + annular
 *   bladder) and `hubless_wheel` (A356 stator die + 3-sector 200mm outer rim + 1.00mm airgap mandrel).
 * - Delegates `rtrike_08` & `model_y_14` directly to `buildRecumbentModelYMoldOverlay()`.
 */
export class MoldToolingRig {
  public readonly group = new THREE.Group();
  public readonly frameLeftGroup = new THREE.Group();
  public readonly frameRightGroup = new THREE.Group();
  public readonly frameMandrelGroup = new THREE.Group();
  public readonly forkFrontGroup = new THREE.Group();
  public readonly forkRearGroup = new THREE.Group();
  public readonly forkMandrelGroup = new THREE.Group();
  public readonly wheelMoldGroup = new THREE.Group();
  public readonly recumbentDelegatedGroup = new THREE.Group();

  private mode: MoldViewMode = 'off';
  private splitRatio = 0.45;
  private showTileSeams = true;
  private materialTier: MoldMaterialTier = 'pa12cf_t2';
  private twoSeaterMode = false;
  private forkNormal = new THREE.Vector3(1, 0, 0);
  private isTrikeForkDie = false;
  private delegatedModelId: 'rtrike_08' | 'model_y_14' | null = null;
  private activeWheelShowcase: 'wheel_00' | 'hubless_wheel' | null = null;

  private wheelCheekLeft: THREE.Group | null = null;
  private wheelCheekRight: THREE.Group | null = null;
  private wheelRadialSectors: Array<{ group: THREE.Group; dirX: number; dirY: number }> = [];

  private leftMoldMat: THREE.MeshPhysicalMaterial;
  private rightMoldMat: THREE.MeshPhysicalMaterial;
  private bladderMat: THREE.MeshStandardMaterial;
  private mandrelBrassMat: THREE.MeshStandardMaterial;
  private mandrelSteelMat: THREE.MeshStandardMaterial;
  private boltMat: THREE.MeshStandardMaterial;
  private grooveMat: THREE.LineBasicMaterial;
  private moatMat: THREE.LineBasicMaterial;
  private tileLineMat: THREE.LineDashedMaterial;
  private dovetailMat: THREE.MeshStandardMaterial;

  constructor() {
    this.group.name = 'mold_tooling_rig';
    this.group.visible = false;

    const initTier = MOLD_MATERIAL_TIER_SPECS[this.materialTier];
    this.leftMoldMat = new THREE.MeshPhysicalMaterial({
      color: initTier.leftHex,
      metalness: initTier.metalness,
      roughness: initTier.roughness,
      transparent: true,
      opacity: initTier.opacity,
      clearcoat: initTier.clearcoat,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rightMoldMat = new THREE.MeshPhysicalMaterial({
      color: initTier.rightHex,
      metalness: initTier.metalness + 0.08,
      roughness: initTier.roughness + 0.04,
      transparent: true,
      opacity: initTier.opacity,
      clearcoat: initTier.clearcoat * 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.bladderMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0x9a3412,
      emissiveIntensity: 0.25,
      roughness: 0.5,
      metalness: 0.08,
      transparent: true,
      opacity: 0.86,
    });
    this.mandrelBrassMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      metalness: 0.86,
      roughness: 0.22,
    });
    this.mandrelSteelMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      metalness: 0.9,
      roughness: 0.2,
    });
    this.boltMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.78,
      roughness: 0.3,
    });
    this.grooveMat = new THREE.LineBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.95,
    });
    this.moatMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.82,
    });
    this.tileLineMat = new THREE.LineDashedMaterial({
      color: 0xf8fafc,
      dashSize: 0.025,
      gapSize: 0.015,
      transparent: true,
      opacity: 0.5,
    });
    this.dovetailMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      metalness: 0.3,
      roughness: 0.4,
      transparent: true,
      opacity: 0.65,
    });

    this.group.add(
      this.frameLeftGroup,
      this.frameRightGroup,
      this.frameMandrelGroup,
      this.forkFrontGroup,
      this.forkRearGroup,
      this.forkMandrelGroup,
      this.wheelMoldGroup,
      this.recumbentDelegatedGroup
    );
  }

  private clearGroup(g: THREE.Group): void {
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    g.clear();
  }

  private addHelper(parent: THREE.Group, obj: THREE.Object3D): void {
    obj.traverse((child) => {
      child.userData.isNonSolidHelper = true;
    });
    parent.add(obj);
  }

  private addCylinderBetween(
    parent: THREE.Group,
    a: [number, number, number],
    b: [number, number, number],
    radius: number,
    mat: THREE.Material
  ): void {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = Math.max(0.005, dir.length());
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 14), mat);
    mesh.position.addVectors(va, vb).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.addHelper(parent, mesh);
  }

  public setMode(mode: MoldViewMode): void {
    this.mode = mode;
    this.syncVisibility();
  }

  public setSplitPercent(pct: number): void {
    this.splitRatio = Math.max(0, Math.min(1, pct / 100));
    if (this.delegatedModelId) {
      this.rebuildDelegatedRecumbentOverlay();
    } else {
      this.applySplitTransform();
    }
  }

  public setShowTileSeams(show: boolean): void {
    this.showTileSeams = show;
    if (this.delegatedModelId) {
      this.rebuildDelegatedRecumbentOverlay();
    } else {
      this.group.traverse((obj) => {
        if (obj.userData.isTileGrid) obj.visible = show;
      });
    }
  }

  public setMaterialTier(tier: MoldMaterialTier): void {
    if (this.materialTier === tier) return;
    this.materialTier = tier;
    const cfg = MOLD_MATERIAL_TIER_SPECS[tier];
    this.leftMoldMat.color.setHex(cfg.leftHex);
    this.leftMoldMat.metalness = cfg.metalness;
    this.leftMoldMat.roughness = cfg.roughness;
    this.leftMoldMat.clearcoat = cfg.clearcoat;
    this.leftMoldMat.opacity = cfg.opacity;
    this.leftMoldMat.needsUpdate = true;

    this.rightMoldMat.color.setHex(cfg.rightHex);
    this.rightMoldMat.metalness = Math.min(0.95, cfg.metalness + 0.08);
    this.rightMoldMat.roughness = Math.min(0.8, cfg.roughness + 0.04);
    this.rightMoldMat.clearcoat = cfg.clearcoat * 0.85;
    this.rightMoldMat.opacity = cfg.opacity;
    this.rightMoldMat.needsUpdate = true;

    if (this.delegatedModelId) {
      this.rebuildDelegatedRecumbentOverlay();
    }
  }

  public setTwoSeaterMode(on: boolean): void {
    if (this.twoSeaterMode === on) return;
    this.twoSeaterMode = on;
    if (this.delegatedModelId) {
      this.rebuildDelegatedRecumbentOverlay();
    }
  }

  private syncVisibility(): void {
    const isWheelMode = this.activeWheelShowcase !== null && this.mode !== 'off';
    if (this.delegatedModelId) {
      const showAny = this.mode !== 'off';
      this.group.visible = showAny;
      this.recumbentDelegatedGroup.visible = showAny;
      this.frameLeftGroup.visible = false;
      this.frameRightGroup.visible = false;
      this.frameMandrelGroup.visible = false;
      this.forkFrontGroup.visible = false;
      this.forkRearGroup.visible = false;
      this.forkMandrelGroup.visible = false;
      this.wheelMoldGroup.visible = false;
      return;
    }

    if (isWheelMode) {
      this.group.visible = true;
      this.wheelMoldGroup.visible = true;
      this.recumbentDelegatedGroup.visible = false;
      this.frameLeftGroup.visible = false;
      this.frameRightGroup.visible = false;
      this.frameMandrelGroup.visible = false;
      this.forkFrontGroup.visible = false;
      this.forkRearGroup.visible = false;
      this.forkMandrelGroup.visible = false;
      return;
    }

    const showFrame = this.mode === 'frame' || this.mode === 'both';
    const showFork = this.mode === 'fork' || this.mode === 'both';
    this.group.visible = showFrame || showFork;
    this.recumbentDelegatedGroup.visible = false;
    this.wheelMoldGroup.visible = false;
    this.frameLeftGroup.visible = showFrame;
    this.frameRightGroup.visible = showFrame;
    this.frameMandrelGroup.visible = showFrame;
    this.forkFrontGroup.visible = showFork;
    this.forkRearGroup.visible = showFork;
    this.forkMandrelGroup.visible = showFork;
  }

  private applySplitTransform(): void {
    const frameSep = 0.015 + this.splitRatio * 0.36;
    this.frameLeftGroup.position.set(0, 0, -frameSep);
    this.frameRightGroup.position.set(0, 0, frameSep);

    if (this.isTrikeForkDie) {
      // Trike A-arm matched compression dies split vertically along ±Y
      const vertSep = 0.008 + this.splitRatio * 0.14;
      this.forkFrontGroup.position.set(0, vertSep, 0);
      this.forkRearGroup.position.set(0, -vertSep, 0);
    } else {
      const forkSep = 0.01 + this.splitRatio * 0.24;
      this.forkFrontGroup.position.copy(this.forkNormal).multiplyScalar(forkSep);
      this.forkRearGroup.position.copy(this.forkNormal).multiplyScalar(-forkSep);
    }

    // Wheel mold axial & radial sector expansion
    const wheelAxial = 0.008 + this.splitRatio * 0.2;
    const wheelRadial = 0.004 + this.splitRatio * 0.12;
    if (this.wheelCheekLeft) this.wheelCheekLeft.position.set(0, 0, -wheelAxial);
    if (this.wheelCheekRight) this.wheelCheekRight.position.set(0, 0, wheelAxial);
    for (const sec of this.wheelRadialSectors) {
      sec.group.position.set(sec.dirX * wheelRadial, sec.dirY * wheelRadial, 0);
    }
  }

  private rebuildDelegatedRecumbentOverlay(): void {
    if (!this.delegatedModelId) return;
    this.clearGroup(this.recumbentDelegatedGroup);
    const overlay = buildRecumbentModelYMoldOverlay({
      modelId: this.delegatedModelId,
      twoSeaterMode: this.twoSeaterMode,
      splitOpenRatio: this.splitRatio,
      showTiles: this.showTileSeams,
      materialTier: this.materialTier,
    });
    this.addHelper(this.recumbentDelegatedGroup, overlay);
  }

  /**
   * Build dedicated multi-piece manufacturing molds for the "One Last Thing" wheel showcases:
   *  - `'wheel_00'`: 6-sector collapsible radial bead-hook ring + twin axial cheek dies + annular bladder
   *  - `'hubless_wheel'`: A356 stator 48-fin casting dies + 3-sector 200mm outer rim + 1.00mm airgap mandrel
   */
  public rebuildForWheelShowcase(
    kind: 'wheel_00' | 'hubless_wheel',
    options?: { materialTier?: MoldMaterialTier }
  ): void {
    if (options?.materialTier) this.setMaterialTier(options.materialTier);
    this.delegatedModelId = null;
    this.activeWheelShowcase = kind;
    this.clearGroup(this.frameLeftGroup);
    this.clearGroup(this.frameRightGroup);
    this.clearGroup(this.frameMandrelGroup);
    this.clearGroup(this.forkFrontGroup);
    this.clearGroup(this.forkRearGroup);
    this.clearGroup(this.forkMandrelGroup);
    this.clearGroup(this.recumbentDelegatedGroup);
    this.clearGroup(this.wheelMoldGroup);
    this.wheelRadialSectors = [];
    this.wheelCheekLeft = null;
    this.wheelCheekRight = null;

    const cy = 0.34;
    if (kind === 'wheel_00') {
      // 1. Twin axial cheek clamshell dies (left -Z, right +Z) with 24x M8 bolts & inboard O-ring seal
      const buildCheek = (sideSign: -1 | 1, mat: THREE.Material): THREE.Group => {
        const g = new THREE.Group();
        const ringShape = new THREE.Shape();
        ringShape.absarc(0, 0, 0.272, 0, Math.PI * 2, false);
        const hole = new THREE.Path();
        hole.absarc(0, 0, 0.145, 0, Math.PI * 2, true);
        ringShape.holes.push(hole);

        const geo = new THREE.ExtrudeGeometry(ringShape, {
          depth: 0.024,
          bevelEnabled: true,
          bevelThickness: 0.004,
          bevelSize: 0.004,
          bevelSegments: 2,
          curveSegments: 36,
        });
        geo.translate(0, cy, sideSign < 0 ? -0.075 : 0.051);
        this.addHelper(g, new THREE.Mesh(geo, mat));

        // Inboard O-ring vacuum groove ring (cyan)
        const vacPts: THREE.Vector3[] = [];
        for (let i = 0; i <= 48; i++) {
          const a = (i / 48) * Math.PI * 2;
          vacPts.push(new THREE.Vector3(Math.cos(a) * 0.246, cy + Math.sin(a) * 0.246, sideSign * 0.052));
        }
        this.addHelper(g, new THREE.Line(new THREE.BufferGeometry().setFromPoints(vacPts), this.grooveMat));

        // 24x circumferential outboard M8 clamping bolts
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.036, 8), this.boltMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(Math.cos(a) * 0.258, cy + Math.sin(a) * 0.258, sideSign * 0.064);
          this.addHelper(g, bolt);
        }
        return g;
      };

      this.wheelCheekLeft = buildCheek(-1, this.leftMoldMat);
      this.wheelCheekRight = buildCheek(1, this.rightMoldMat);
      this.wheelMoldGroup.add(this.wheelCheekLeft, this.wheelCheekRight);

      // 2. 6-Sector collapsible radial outer bead-hook ring (zero undercut on 20x4.0" rim hooks!)
      for (let k = 0; k < 6; k++) {
        const a0 = (k * Math.PI) / 3 + 0.015;
        const a1 = ((k + 1) * Math.PI) / 3 - 0.015;
        const amid = (a0 + a1) * 0.5;
        const secG = new THREE.Group();
        const sShape = new THREE.Shape();
        sShape.absarc(0, 0, 0.25, a0, a1, false);
        sShape.absarc(0, 0, 0.222, a1, a0, true);
        sShape.closePath();
        const sGeo = new THREE.ExtrudeGeometry(sShape, {
          depth: 0.094,
          bevelEnabled: true,
          bevelThickness: 0.003,
          bevelSize: 0.003,
          bevelSegments: 2,
          curveSegments: 12,
        });
        sGeo.translate(0, cy, -0.047);
        this.addHelper(secG, new THREE.Mesh(sGeo, k % 2 === 0 ? this.leftMoldMat : this.rightMoldMat));
        this.wheelMoldGroup.add(secG);
        this.wheelRadialSectors.push({ group: secG, dirX: Math.cos(amid), dirY: Math.sin(amid) });
      }

      // 3. Removable orange annular battery-chamber silicone bladder + 6 radial spoke-root stems
      const bladderRing = new THREE.Mesh(new THREE.TorusGeometry(0.194, 0.018, 12, 48), this.bladderMat);
      bladderRing.position.set(0, cy, 0);
      this.addHelper(this.wheelMoldGroup, bladderRing);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        this.addCylinderBetween(
          this.wheelMoldGroup,
          [Math.cos(a) * 0.145, cy + Math.sin(a) * 0.145, 0],
          [Math.cos(a) * 0.192, cy + Math.sin(a) * 0.192, 0],
          0.0085,
          this.bladderMat
        );
      }
      // Central hub-spider CNC axle mandrel
      this.addCylinderBetween(this.wheelMoldGroup, [0, cy, -0.14], [0, cy, 0.14], 0.012, this.mandrelSteelMat);
    } else {
      // Hubless Moto Wheel Design: Stator 48-fin casting dies + 3-sector 200mm outer rim + 1.00mm airgap mandrel
      const buildStatorHalf = (sideSign: -1 | 1, mat: THREE.Material): THREE.Group => {
        const g = new THREE.Group();
        const stShape = new THREE.Shape();
        stShape.absarc(0, 0, 0.222, 0, Math.PI * 2, false);
        const bore = new THREE.Path();
        bore.absarc(0, 0, 0.144, 0, Math.PI * 2, true);
        stShape.holes.push(bore);
        const stGeo = new THREE.ExtrudeGeometry(stShape, {
          depth: 0.068,
          bevelEnabled: true,
          bevelThickness: 0.004,
          bevelSize: 0.004,
          bevelSegments: 2,
          curveSegments: 36,
        });
        stGeo.translate(0, cy, sideSign < 0 ? -0.072 : 0.004);
        this.addHelper(g, new THREE.Mesh(stGeo, mat));

        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0055, 0.078, 8), this.boltMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(Math.cos(a) * 0.205, cy + Math.sin(a) * 0.205, sideSign * 0.038);
          this.addHelper(g, bolt);
        }
        return g;
      };

      this.wheelCheekLeft = buildStatorHalf(-1, this.leftMoldMat);
      this.wheelCheekRight = buildStatorHalf(1, this.rightMoldMat);
      this.wheelMoldGroup.add(this.wheelCheekLeft, this.wheelCheekRight);

      // 3-Sector 120° Radial Split 200mm Outer Rim Mold (R = 0.246..0.286 m)
      for (let k = 0; k < 3; k++) {
        const a0 = (k * 2 * Math.PI) / 3 + 0.02;
        const a1 = ((k + 1) * 2 * Math.PI) / 3 - 0.02;
        const amid = (a0 + a1) * 0.5;
        const secG = new THREE.Group();
        const rShape = new THREE.Shape();
        rShape.absarc(0, 0, 0.288, a0, a1, false);
        rShape.absarc(0, 0, 0.246, a1, a0, true);
        rShape.closePath();
        const rGeo = new THREE.ExtrudeGeometry(rShape, {
          depth: 0.21,
          bevelEnabled: true,
          bevelThickness: 0.005,
          bevelSize: 0.004,
          bevelSegments: 2,
          curveSegments: 20,
        });
        rGeo.translate(0, cy, -0.105);
        this.addHelper(secG, new THREE.Mesh(rGeo, k % 2 === 0 ? this.rightMoldMat : this.leftMoldMat));
        this.wheelMoldGroup.add(secG);
        this.wheelRadialSectors.push({ group: secG, dirX: Math.cos(amid), dirY: Math.sin(amid) });
      }

      // Precision brass 1.00 mm airgap alignment mandrel (Ø436/Ø438 mm) + orange epoxy potting dams
      const airgapSleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(0.219, 0.219, 0.136, 48, 1, true),
        this.mandrelBrassMat
      );
      airgapSleeve.rotation.x = Math.PI / 2;
      airgapSleeve.position.set(0, cy, 0);
      this.addHelper(this.wheelMoldGroup, airgapSleeve);

      for (const sz of [-0.06, 0.06]) {
        const potDam = new THREE.Mesh(new THREE.TorusGeometry(0.218, 0.008, 10, 48), this.bladderMat);
        potDam.position.set(0, cy, sz);
        this.addHelper(this.wheelMoldGroup, potDam);
      }
    }

    this.syncVisibility();
    this.applySplitTransform();
  }

  public rebuildForSpec(
    spec: BikeFrameGeometrySpec,
    architecture: VehicleBuildArchitecture,
    options?: MoldRebuildOptions
  ): void {
    if (options?.materialTier) this.setMaterialTier(options.materialTier);
    if (options?.twoSeaterMode !== undefined) this.twoSeaterMode = options.twoSeaterMode;
    this.activeWheelShowcase = null;

    this.clearGroup(this.frameLeftGroup);
    this.clearGroup(this.frameRightGroup);
    this.clearGroup(this.frameMandrelGroup);
    this.clearGroup(this.forkFrontGroup);
    this.clearGroup(this.forkRearGroup);
    this.clearGroup(this.forkMandrelGroup);
    this.clearGroup(this.wheelMoldGroup);
    this.clearGroup(this.recumbentDelegatedGroup);

    // Delegate Recumbent (rtrike_08) & Model Y Aeromobile (model_y_14) to dedicated 1P/2P overlay!
    if (spec.modelId === 'rtrike_08' || spec.modelId === 'model_y_14') {
      this.delegatedModelId = spec.modelId;
      this.rebuildDelegatedRecumbentOverlay();
      this.syncVisibility();
      return;
    }

    this.delegatedModelId = null;
    this.isTrikeForkDie = Boolean(spec.frontTrackHalfM);
    this.buildFrameMold(spec, architecture !== 'minimalist_direct_drive');
    this.buildForkMold(spec);
    this.syncVisibility();
    this.applySplitTransform();
  }

  private computeFrameHullPts(spec: BikeFrameGeometrySpec): Array<[number, number]> {
    const ht = spec.headTop;
    const hb = spec.headBot;
    const bb = spec.bbDatum;
    const st = spec.seatTop;
    const ra = spec.rearAxle;

    if (spec.modelId === 'road_aero_13') {
      // Pure cantilevered Z-monocoque Aero Beam contour (zero downtube, zero seatstays!)
      return [
        [ht[0] + 0.058, ht[1] + 0.048],
        [hb[0] + 0.062, hb[1] - 0.055],
        [bb[0] + 0.065, bb[1] - 0.058],
        [ra[0] - 0.06, ra[1] - 0.052],
        [ra[0] - 0.055, ra[1] + 0.058],
        [st[0] - 0.14, st[1] - 0.04],
        [st[0] - 0.065, st[1] + 0.058],
      ];
    }

    if (spec.modelId === 'velomobile_10') {
      // Full 2.55 m aerodynamic teardrop fuselage mold perimeter
      return [
        [1.12, 0.34],
        [0.82, 0.14],
        [-0.78, 0.14],
        [-1.38, 0.3],
        [-1.32, 0.56],
        [-0.45, 0.88],
        [0.48, 0.72],
      ];
    }

    if (spec.modelId === 'cargo_05') {
      // Open step-through utility keel contour (follows open leg entry at y~0.45)
      return [
        [ht[0] + 0.065, ht[1] + 0.058],
        [hb[0] + 0.072, hb[1] - 0.03],
        [0.34, 0.22],
        [bb[0] - 0.04, 0.2],
        [ra[0] - 0.068, Math.max(0.18, ra[1] - 0.065)],
        [ra[0] - 0.065, st[1] + 0.045],
        [st[0] - 0.06, st[1] + 0.068],
        [0.14, 0.52],
      ];
    }

    if (spec.modelId === 'cargo_front_11') {
      // Long-John dual-headtube low-cargo deck perimeter
      return [
        [0.74, 0.6],
        [0.76, 0.31],
        [-0.12, 0.3],
        [bb[0] + 0.04, 0.21],
        [ra[0] - 0.065, ra[1] - 0.055],
        [ra[0] - 0.065, ra[1] + 0.068],
        [st[0] - 0.06, st[1] + 0.062],
        [ht[0] + 0.058, ht[1] + 0.058],
        [0.02, 0.44],
      ];
    }

    return [
      [ht[0] + 0.068, ht[1] + 0.062],
      [hb[0] + 0.08, hb[1] - 0.015],
      [
        Math.max(bb[0] + 0.14, (hb[0] + bb[0]) * 0.55),
        Math.min(bb[1] + 0.06, (hb[1] + bb[1]) * 0.45),
      ],
      [bb[0] + 0.065, Math.max(0.14, bb[1] - 0.082)],
      [ra[0] - 0.068, Math.max(0.16, ra[1] - 0.072)],
      [ra[0] - 0.072, ra[1] + 0.085],
      [st[0] - 0.082, st[1] + 0.072],
    ];
  }

  private insetPolygon(pts: Array<[number, number]>, factor: number): Array<[number, number]> {
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts) {
      cx += x;
      cy += y;
    }
    cx /= pts.length;
    cy /= pts.length;
    return pts.map(([x, y]) => [x + (cx - x) * factor, y + (cy - y) * factor]);
  }

  private buildFrameMold(spec: BikeFrameGeometrySpec, withBbMandrel: boolean): void {
    const ht = spec.headTop;
    const hb = spec.headBot;
    const bb = spec.bbDatum;
    const st = spec.seatTop;
    const ra = spec.rearAxle;

    const hullPts = this.computeFrameHullPts(spec);
    const shape = new THREE.Shape();
    shape.moveTo(hullPts[0][0], hullPts[0][1]);
    for (let i = 1; i < hullPts.length; i++) {
      shape.lineTo(hullPts[i][0], hullPts[i][1]);
    }
    shape.closePath();

    const halfDepth =
      spec.modelId === 'velomobile_10' ? 0.145 : spec.modelId === 'road_aero_13' ? 0.048 : 0.064;
    // Drafted >=3.5° beveled clamshell extrusion (outer face steps inward along pull vector)
    const draftInset = Math.max(0.006, halfDepth * Math.tan((4.0 * Math.PI) / 180));
    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: halfDepth,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: draftInset,
      bevelSegments: 3,
    };

    // 5-Zone Flange Loops:
    //  - Outer hullPts = Vacuum-bagging runout skirt edge
    //  - boltRing (inset 6%) = Circumferential M8 bolts & asymmetric dowels
    //  - vacRing (inset 13%) = Strictly INBOARD silicone O-ring vacuum seal groove (cyan)
    //  - moatRing (inset 18%) = Strictly INBOARD resin catch moat gutter (amber)
    const boltRing = this.insetPolygon(hullPts, 0.05);
    const vacRing = this.insetPolygon(hullPts, 0.12);
    const moatRing = this.insetPolygon(hullPts, 0.17);

    const buildHalf = (target: THREE.Group, sideSign: -1 | 1, mat: THREE.Material) => {
      const geo = new THREE.ExtrudeGeometry(shape, extrudeOpts);
      if (sideSign < 0) {
        geo.translate(0, 0, -halfDepth - 0.004);
      } else {
        geo.translate(0, 0, 0.004);
      }
      this.addHelper(target, new THREE.Mesh(geo, mat));

      // Stepped parting-plane registration ledge (male on -Z Left, mating step on +Z Right)
      const stepX = (bb[0] + ra[0]) * 0.5;
      const stepY = Math.max(0.19, bb[1] - 0.035);
      const stepLedge = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.024, 0.012),
        sideSign < 0 ? this.mandrelBrassMat : this.mandrelSteelMat
      );
      stepLedge.position.set(stepX, stepY, sideSign * 0.003);
      this.addHelper(target, stepLedge);

      // Zone 2: Inner resin catch moat loop (amber)
      const moatPts = moatRing.map(([x, y]) => new THREE.Vector3(x, y, sideSign * 0.006));
      moatPts.push(moatPts[0].clone());
      this.addHelper(
        target,
        new THREE.Line(new THREE.BufferGeometry().setFromPoints(moatPts), this.moatMat)
      );

      // Zone 3: Inboard continuous O-ring vacuum seal groove loop (cyan, strictly inside bolt circle!)
      const groovePts = vacRing.map(([x, y]) => new THREE.Vector3(x, y, sideSign * 0.006));
      groovePts.push(groovePts[0].clone());
      this.addHelper(
        target,
        new THREE.Line(new THREE.BufferGeometry().setFromPoints(groovePts), this.grooveMat)
      );

      // Zone 4: Outboard M8 clamp bolts + asymmetric tapered brass alignment cones / steel bushings
      boltRing.forEach(([bx, by], idx) => {
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.007, 0.007, halfDepth + 0.02, 8),
          this.boltMat
        );
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, sideSign * (halfDepth * 0.5 + 0.004));
        this.addHelper(target, bolt);

        if (idx % 2 === 0) {
          const next = boltRing[(idx + 1) % boltRing.length];
          const px = (bx + next[0]) * 0.5;
          const py = (by + next[1]) * 0.5;
          if (sideSign < 0) {
            const pin = new THREE.Mesh(
              new THREE.CylinderGeometry(0.005, 0.0085, 0.02, 10),
              this.mandrelBrassMat
            );
            pin.rotation.x = Math.PI / 2;
            pin.position.set(px, py, 0.004);
            this.addHelper(target, pin);
          } else {
            const bushing = new THREE.Mesh(
              new THREE.TorusGeometry(0.0082, 0.0022, 6, 12),
              this.mandrelSteelMat
            );
            bushing.position.set(px, py, 0.005);
            this.addHelper(target, bushing);
          }
        }
      });

      // Interlocking 220 mm FDM Printable Tile Grid + Dovetail Key Markers on exterior mold face
      const xs = hullPts.map((p) => p[0]);
      const ys = hullPts.map((p) => p[1]);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const faceZ = sideSign * (halfDepth + 0.013);
      const seamPts: THREE.Vector3[] = [];
      const dovetailGroup = new THREE.Group();
      dovetailGroup.userData.isTileGrid = true;
      dovetailGroup.visible = this.showTileSeams;

      for (let gx = Math.ceil(minX / 0.2) * 0.2; gx < maxX; gx += 0.2) {
        seamPts.push(new THREE.Vector3(gx, minY, faceZ), new THREE.Vector3(gx, maxY, faceZ));
        const midY = (minY + maxY) * 0.5;
        const dt = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.018, 0.005), this.dovetailMat);
        dt.position.set(gx, midY, faceZ);
        dovetailGroup.add(dt);
      }
      for (let gy = Math.ceil(minY / 0.2) * 0.2; gy < maxY; gy += 0.2) {
        seamPts.push(new THREE.Vector3(minX, gy, faceZ), new THREE.Vector3(maxX, gy, faceZ));
        const midX = (minX + maxX) * 0.5;
        const dt = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.005), this.dovetailMat);
        dt.position.set(midX, gy, faceZ);
        dovetailGroup.add(dt);
      }
      if (seamPts.length > 0) {
        const gridLine = new THREE.LineSegments(
          new THREE.BufferGeometry().setFromPoints(seamPts),
          this.tileLineMat
        );
        gridLine.computeLineDistances();
        gridLine.visible = this.showTileSeams;
        gridLine.userData.isTileGrid = true;
        this.addHelper(target, gridLine);
        this.addHelper(target, dovetailGroup);
      }
    };

    buildHalf(this.frameLeftGroup, -1, this.leftMoldMat);
    buildHalf(this.frameRightGroup, 1, this.rightMoldMat);

    // Per-archetype Inflatable Silicone Bladder Core (never draws fake downtube on Aero Beam or Step-Through!)
    if (spec.modelId === 'road_aero_13') {
      // 3-Way T-Junction Aero Beam Bladder: Headtube -> Horizontal Beam -> Vertical Seat Tower -> BB
      const beamSpine = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ht[0], ht[1] - 0.04, 0),
        new THREE.Vector3((ht[0] + st[0]) * 0.5, 0.66, 0),
        new THREE.Vector3(st[0] + 0.01, 0.66, 0),
        new THREE.Vector3(bb[0], bb[1], 0),
      ]);
      this.addHelper(
        this.frameMandrelGroup,
        new THREE.Mesh(new THREE.TubeGeometry(beamSpine, 28, 0.017, 10, false), this.bladderMat)
      );
      this.addCylinderBetween(
        this.frameMandrelGroup,
        [st[0], st[1] + 0.08, 0],
        [st[0] + 0.02, 0.64, 0],
        0.014,
        this.bladderMat
      );
      // 3rd Core: Rear 700c disc hugger bridge plug
      const discBridge = new THREE.Mesh(
        new THREE.TorusGeometry(0.363, 0.01, 8, 24, Math.PI * 0.42),
        this.mandrelBrassMat
      );
      discBridge.position.set(ra[0], ra[1], 0);
      discBridge.rotation.z = -0.08;
      this.addHelper(this.frameMandrelGroup, discBridge);
    } else if (spec.modelId === 'cargo_05' || spec.modelId === 'cargo_front_11') {
      // Open Step-Through / Low-Cargo Keel Bladder (zero top-tube bar obstructing entry!)
      const keelCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ht[0], ht[1], 0),
        new THREE.Vector3(hb[0], hb[1], 0),
        new THREE.Vector3((hb[0] + bb[0]) * 0.5, bb[1] + 0.05, 0),
        new THREE.Vector3(bb[0], bb[1] + 0.03, 0),
        new THREE.Vector3(st[0], st[1], 0),
      ]);
      this.addHelper(
        this.frameMandrelGroup,
        new THREE.Mesh(new THREE.TubeGeometry(keelCurve, 32, 0.019, 10, false), this.bladderMat)
      );
    } else {
      const bladderCurve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(ht[0], ht[1], 0),
          new THREE.Vector3((ht[0] + st[0]) * 0.5, (ht[1] + st[1]) * 0.5, 0),
          new THREE.Vector3(st[0], st[1], 0),
          new THREE.Vector3(bb[0], bb[1] + 0.03, 0),
          new THREE.Vector3(hb[0], hb[1], 0),
        ],
        true
      );
      this.addHelper(
        this.frameMandrelGroup,
        new THREE.Mesh(new THREE.TubeGeometry(bladderCurve, 36, 0.018, 10, true), this.bladderMat)
      );
    }

    // Removable CNC Core Mandrels, AN-4 Bladder Inflation Stems & Lowest-Point Washout Drain Port
    if (spec.modelId !== 'velomobile_10') {
      const hDir = new THREE.Vector3(ht[0] - hb[0], ht[1] - hb[1], 0).normalize();
      this.addCylinderBetween(
        this.frameMandrelGroup,
        [hb[0] - hDir.x * 0.05, hb[1] - hDir.y * 0.05, 0],
        [ht[0] + hDir.x * 0.075, ht[1] + hDir.y * 0.075, 0],
        0.021,
        this.mandrelBrassMat
      );
    }

    // Seatpost AN-4 Bladder Inflation Port Mandrel
    this.addCylinderBetween(
      this.frameMandrelGroup,
      [st[0], st[1] - 0.04, 0],
      [st[0] - 0.03, st[1] + 0.095, 0],
      0.015,
      this.bladderMat
    );

    // Rear Dropout Thru-Axle Mandrel
    this.addCylinderBetween(
      this.frameMandrelGroup,
      [ra[0], ra[1], -0.15],
      [ra[0], ra[1], 0.15],
      0.011,
      this.mandrelSteelMat
    );

    // BB / Washout Extraction Port Mandrel (or Tandem Twin-BB + Direct-Drive ESC Chill-Plate)
    if (withBbMandrel || spec.modelId === 'road_aero_13' || spec.modelId === 'tandem_12' || spec.modelId === 'cargo_front_11') {
      this.addCylinderBetween(
        this.frameMandrelGroup,
        [bb[0], bb[1], -0.125],
        [bb[0], bb[1], 0.125],
        0.022,
        this.mandrelSteelMat
      );
      // Lowest-point lost-foam/salt washout drain boss flange
      const washoutCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.024, 0.038, 14),
        this.mandrelBrassMat
      );
      washoutCollar.position.set(bb[0], Math.max(0.14, bb[1] - 0.045), 0);
      this.addHelper(this.frameMandrelGroup, washoutCollar);

      if (spec.modelId === 'tandem_12') {
        // Stoker rear BSA 68 BB mandrel alongside Captain front Ø54 mm eccentric BB mandrel
        this.addCylinderBetween(
          this.frameMandrelGroup,
          [-0.485, 0.29, -0.125],
          [-0.485, 0.29, 0.125],
          0.022,
          this.mandrelBrassMat
        );
      }
    } else {
      const chillPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.018, 0.072),
        this.mandrelSteelMat
      );
      chillPlate.position.set(bb[0] + 0.06, Math.max(0.18, bb[1] - 0.02), 0);
      this.addHelper(this.frameMandrelGroup, chillPlate);
    }

    // Velomobile Front Wheel-Well Undercut Plugs
    if (spec.modelId === 'velomobile_10') {
      for (const sz of [-0.24, 0.24]) {
        const plug = new THREE.Mesh(
          new THREE.CylinderGeometry(0.27, 0.27, 0.08, 24),
          this.mandrelBrassMat
        );
        plug.rotation.x = Math.PI / 2;
        plug.position.set(spec.frontAxle[0], spec.frontAxle[1], sz);
        this.addHelper(this.frameMandrelGroup, plug);
      }
    }
  }

  private buildForkMold(spec: BikeFrameGeometrySpec): void {
    const ht = spec.headTop;
    const hb = spec.headBot;
    const fa = spec.frontAxle;

    // Reverse Tadpole Trikes: build matched-die Dual A-Arm Wishbone Compression Molds (Z=0 vertical split!)
    if (spec.frontTrackHalfM) {
      const fx = fa[0];
      const fy = fa[1];
      const armSpan = Math.max(0.22, spec.frontTrackHalfM - 0.12);

      for (const side of [-1, 1] as const) {
        const centerZ = side * (0.1 + armSpan * 0.5);
        // Top punch half -> forkFrontGroup (lifts +Y on split)
        const topDie = new THREE.Mesh(
          new THREE.BoxGeometry(0.19, 0.036, armSpan + 0.05),
          this.leftMoldMat
        );
        topDie.position.set(fx, fy + 0.026, centerZ);
        this.addHelper(this.forkFrontGroup, topDie);

        // Bottom cavity half -> forkRearGroup (drops -Y on split)
        const botDie = new THREE.Mesh(
          new THREE.BoxGeometry(0.19, 0.036, armSpan + 0.05),
          this.rightMoldMat
        );
        botDie.position.set(fx, fy - 0.026, centerZ);
        this.addHelper(this.forkRearGroup, botDie);

        // Parallel X inboard heim-joint pivot mandrel + vertical kingpin bore steel pin
        this.addCylinderBetween(
          this.forkMandrelGroup,
          [fx - 0.11, fy, side * 0.11],
          [fx + 0.11, fy, side * 0.11],
          0.007,
          this.mandrelSteelMat
        );
        this.addCylinderBetween(
          this.forkMandrelGroup,
          [fx, fy - 0.075, side * (spec.frontTrackHalfM - 0.07)],
          [fx, fy + 0.075, side * (spec.frontTrackHalfM - 0.07)],
          0.0085,
          this.mandrelBrassMat
        );
      }
      return;
    }

    // 2-Wheeler: Contoured Front/Rear Split Composite Aero Fork Clamshell
    const halfSpan = spec.modelId === 'road_aero_13' || spec.modelId === 'tandem_12' ? 0.064 : 0.105;
    const forkTop = new THREE.Vector3(ht[0], ht[1] + 0.04, 0);
    const forkBot = new THREE.Vector3(fa[0], fa[1], 0);
    const axis = new THREE.Vector3().subVectors(forkTop, forkBot);
    const totalLen = Math.max(0.35, axis.length());
    const axisDir = axis.clone().normalize();
    this.forkNormal.set(axisDir.y, -axisDir.x, 0).normalize();

    const mid = new THREE.Vector3().addVectors(forkTop, forkBot).multiplyScalar(0.5);
    const forkQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisDir);

    const buildForkHalf = (target: THREE.Group, pullSign: -1 | 1, mat: THREE.Material) => {
      const container = new THREE.Group();
      container.position.copy(mid);
      container.quaternion.copy(forkQuat);

      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(0.042, totalLen + 0.09, halfSpan * 2 + 0.11),
        mat
      );
      shell.position.set(pullSign * 0.024, 0, 0);
      this.addHelper(container, shell);

      // Inboard cyan O-ring vacuum groove rectangle on fork parting face
      const vw = halfSpan + 0.028;
      const vh = totalLen * 0.5 + 0.022;
      const fx = pullSign * 0.004;
      const vPts = [
        new THREE.Vector3(fx, -vh, -vw),
        new THREE.Vector3(fx, vh, -vw),
        new THREE.Vector3(fx, vh, vw),
        new THREE.Vector3(fx, -vh, vw),
        new THREE.Vector3(fx, -vh, -vw),
      ];
      this.addHelper(container, new THREE.Line(new THREE.BufferGeometry().setFromPoints(vPts), this.grooveMat));

      // Outboard M8 clamping bolts strictly outside the O-ring loop
      for (const sz of [-1, 1]) {
        for (const ty of [-0.44, -0.14, 0.18, 0.46]) {
          const bolt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.0055, 0.0055, 0.052, 8),
            this.boltMat
          );
          bolt.rotation.z = Math.PI / 2;
          bolt.position.set(pullSign * 0.024, ty * totalLen, sz * (halfSpan + 0.042));
          this.addHelper(container, bolt);
        }
      }
      target.add(container);
    };

    buildForkHalf(this.forkFrontGroup, 1, this.leftMoldMat);
    buildForkHalf(this.forkRearGroup, -1, this.rightMoldMat);

    // Fork Mandrels: Steerer AN-4 Bladder Core + Thru-Axle Bar + Caliper Pins
    this.addCylinderBetween(
      this.forkMandrelGroup,
      [hb[0], hb[1], 0],
      [ht[0], ht[1] + 0.09, 0],
      0.015,
      this.bladderMat
    );
    this.addCylinderBetween(
      this.forkMandrelGroup,
      [fa[0], fa[1], -halfSpan - 0.055],
      [fa[0], fa[1], halfSpan + 0.055],
      0.01,
      this.mandrelSteelMat
    );

    if (spec.modelId === 'road_aero_13') {
      // Hidden behind-crown dual direct-mount aero brake stud pins
      for (const dz of [-0.025, 0.025]) {
        this.addCylinderBetween(
          this.forkMandrelGroup,
          [hb[0] - 0.05, hb[1] - 0.018, dz],
          [hb[0] + 0.01, hb[1] - 0.018, dz],
          0.005,
          this.mandrelBrassMat
        );
      }
    } else {
      // Left-blade (-Z) 180mm hydraulic caliper post-mount locating pins
      for (const dy of [0.06, 0.134]) {
        this.addCylinderBetween(
          this.forkMandrelGroup,
          [fa[0] - 0.05, fa[1] + dy, -halfSpan],
          [fa[0] + 0.01, fa[1] + dy, -halfSpan],
          0.005,
          this.mandrelBrassMat
        );
      }
    }
  }

  public dispose(): void {
    this.clearGroup(this.frameLeftGroup);
    this.clearGroup(this.frameRightGroup);
    this.clearGroup(this.frameMandrelGroup);
    this.clearGroup(this.forkFrontGroup);
    this.clearGroup(this.forkRearGroup);
    this.clearGroup(this.forkMandrelGroup);
    this.clearGroup(this.wheelMoldGroup);
    this.clearGroup(this.recumbentDelegatedGroup);
    this.leftMoldMat.dispose();
    this.rightMoldMat.dispose();
    this.bladderMat.dispose();
    this.mandrelBrassMat.dispose();
    this.mandrelSteelMat.dispose();
    this.boltMat.dispose();
    this.grooveMat.dispose();
    this.moatMat.dispose();
    this.tileLineMat.dispose();
    this.dovetailMat.dispose();
  }
}
