import * as THREE from 'three';
import type { BikeFrameGeometrySpec } from '../logic/frameGeometry';
import {
  computeHandlebarGripOffsets,
  HANDLEBAR_CATALOG,
  HANDLEBAR_TYPE_ORDER,
  type HandlebarCustomStyleId,
  type HandlebarStyleId,
} from '../logic/handlebarCatalog';
import type { FitAdjustments } from '../logic/riderErgonomics';
import type { Vec3Tuple as Vec3 } from './geometryHelpers';

interface BarMaterialSet {
  matteBlack: THREE.MeshStandardMaterial;
  brushedSilver: THREE.MeshStandardMaterial;
  espressoTape: THREE.MeshStandardMaterial;
  rubberGrip: THREE.MeshStandardMaterial;
  stemClamp: THREE.MeshStandardMaterial;
  steelBolt: THREE.MeshStandardMaterial;
  pedestalWhite: THREE.MeshStandardMaterial;
  pedestalActive: THREE.MeshStandardMaterial;
  collarRed: THREE.MeshStandardMaterial;
  collarBlue: THREE.MeshStandardMaterial;
  collarSlate: THREE.MeshStandardMaterial;
  collarOrange: THREE.MeshStandardMaterial;
  collarLime: THREE.MeshStandardMaterial;
  forkGold: THREE.MeshStandardMaterial;
}

/**
 * Interactive 3D 15-Type Bicycle, E-Bike, Moto & Recumbent Handlebar Swapper & 5x3 Studio Gallery Rig.
 *
 * Supports all 9 classic visual-guide bars PLUS 6 Sparky v3 purpose-built archetypes:
 *   10. Aero TT Basebar & Extensions   11. Swept Cruiser Mini-Ape   12. Moto 28.6mm Fatbar
 *   13. CNC Split Clip-On Sport Bars   14. Recumbent USS Twin-Stick 15. Compact Aero Tiller
 *
 * All meshes are tagged userData.isNonSolidHelper = true outside bikeRoot so bike
 * triangle budgets and collision drag remain unaffected.
 */
export class HandlebarSwapRig {
  public readonly group = new THREE.Group();
  public readonly mountedGroup = new THREE.Group();
  public readonly galleryGroup = new THREE.Group();

  private activeStyle: HandlebarStyleId = 'stock';
  private customWidthMm: number | null = null;
  private galleryVisible = false;
  private showTwistThrottle = false;

  private stemBasePos = new THREE.Vector3(0.4, 1.0, 0);
  private headTopAnchor = new THREE.Vector3(0.4, 0.92, 0);
  private barClampAnchor = new THREE.Vector3(0.4, 0.96, 0);
  private isRecumbentTarget = false;
  private steerAxis = new THREE.Vector3(-0.32, 0.95, 0).normalize();
  private steerPivot = new THREE.Vector3(0.4, 0.85, 0);
  private steerAngleRad = 0;
  private fitOffset = new THREE.Vector3(0, 0, 0);
  private explodeLiftY = 0;

  private mats: BarMaterialSet;
  private mountedBarHolder = new THREE.Group();

  constructor() {
    this.group.name = 'handlebar_swap_rig';
    this.mountedGroup.name = 'mounted_custom_handlebar';
    this.galleryGroup.name = 'handlebar_15_gallery';

    this.mats = {
      matteBlack: new THREE.MeshStandardMaterial({
        color: 0x1a1e26,
        metalness: 0.62,
        roughness: 0.34,
      }),
      brushedSilver: new THREE.MeshStandardMaterial({
        color: 0xdbe2ea,
        metalness: 0.92,
        roughness: 0.18,
      }),
      espressoTape: new THREE.MeshStandardMaterial({
        color: 0x432315,
        metalness: 0.08,
        roughness: 0.78,
      }),
      rubberGrip: new THREE.MeshStandardMaterial({
        color: 0x14171d,
        metalness: 0.06,
        roughness: 0.86,
      }),
      stemClamp: new THREE.MeshStandardMaterial({
        color: 0x1f242e,
        metalness: 0.75,
        roughness: 0.28,
      }),
      steelBolt: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.94,
        roughness: 0.2,
      }),
      pedestalWhite: new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        metalness: 0.08,
        roughness: 0.45,
      }),
      pedestalActive: new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0x9a3412,
        emissiveIntensity: 0.32,
        metalness: 0.2,
        roughness: 0.35,
      }),
      collarRed: new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        metalness: 0.72,
        roughness: 0.26,
      }),
      collarBlue: new THREE.MeshStandardMaterial({
        color: 0x2563eb,
        metalness: 0.72,
        roughness: 0.26,
      }),
      collarSlate: new THREE.MeshStandardMaterial({
        color: 0x475569,
        metalness: 0.72,
        roughness: 0.28,
      }),
      collarOrange: new THREE.MeshStandardMaterial({
        color: 0xf97316,
        metalness: 0.36,
        roughness: 0.34,
      }),
      collarLime: new THREE.MeshStandardMaterial({
        color: 0xa3e635,
        metalness: 0.62,
        roughness: 0.28,
      }),
      forkGold: new THREE.MeshStandardMaterial({
        color: 0xd4a024,
        metalness: 0.86,
        roughness: 0.22,
      }),
    };

    this.mountedGroup.add(this.mountedBarHolder);
    this.group.add(this.mountedGroup, this.galleryGroup);
    this.mountedGroup.visible = false;
    this.galleryGroup.visible = false;
    this.tagNonSolid(this.group);
  }

  private tagNonSolid(root: THREE.Object3D): void {
    root.traverse((obj) => {
      obj.userData.isNonSolidHelper = true;
    });
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      const child = g.children[0];
      g.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
    }
  }

  public getActiveStyle(): HandlebarStyleId {
    return this.activeStyle;
  }

  public setStyle(style: HandlebarStyleId, widthMm?: number | null): void {
    this.activeStyle = style;
    if (widthMm !== undefined) {
      this.customWidthMm = widthMm;
    }
    this.rebuildMountedBar();
    if (this.galleryVisible) {
      this.rebuildGallery();
    }
  }

  public setWidthMm(widthMm: number | null): void {
    this.customWidthMm = widthMm;
    this.rebuildMountedBar();
  }

  public setTwistThrottle(show: boolean): void {
    if (this.showTwistThrottle === show) return;
    this.showTwistThrottle = show;
    this.rebuildMountedBar();
  }

  public setGalleryVisible(visible: boolean): void {
    this.galleryVisible = visible;
    this.galleryGroup.visible = visible;
    if (visible) {
      this.rebuildGallery();
    }
  }

  public setSteeringPose(
    angleRad: number,
    axisLocal?: Vec3,
    pivotLocal?: Vec3
  ): void {
    this.steerAngleRad = angleRad;
    if (axisLocal) {
      this.steerAxis.set(axisLocal[0], axisLocal[1], axisLocal[2]).normalize();
    }
    if (pivotLocal) {
      this.steerPivot.set(pivotLocal[0], pivotLocal[1], pivotLocal[2]);
    }
    this.applyTransform();
  }

  public setExplodeLiftY(y: number): void {
    this.explodeLiftY = y;
    this.applyTransform();
  }

  public rebuildForSpec(
    spec: BikeFrameGeometrySpec,
    fit: FitAdjustments,
    steerAxis?: Vec3,
    steerPivot?: Vec3
  ): void {
    const htTop = new THREE.Vector3(spec.headTop[0], spec.headTop[1], 0);
    const htBot = new THREE.Vector3(spec.headBot[0], spec.headBot[1], 0);
    const steererDir = htTop.clone().sub(htBot).normalize();
    this.headTopAnchor.copy(htTop);
    this.barClampAnchor.set(spec.ergo.barClamp[0], spec.ergo.barClamp[1], spec.ergo.barClamp[2]);
    this.isRecumbentTarget = spec.ergo.postureStyle === 'recumbent';

    // Seat stem clamp cleanly above headtube crown (or at barClamp for recumbent/velomobile)
    this.stemBasePos.copy(htTop).addScaledVector(steererDir, 0.052);

    if (steerAxis) {
      this.steerAxis.set(steerAxis[0], steerAxis[1], steerAxis[2]).normalize();
    } else {
      this.steerAxis.copy(steererDir);
    }
    if (steerPivot) {
      this.steerPivot.set(steerPivot[0], steerPivot[1], steerPivot[2]);
    } else {
      this.steerPivot.copy(htTop);
    }

    this.fitOffset.set(fit.barReachMm / 1000, fit.barRiseMm / 1000, 0);
    this.rebuildMountedBar();
  }

  /**
   * Compute live world-space left/right hand grip positions for RiderPreviewRig IK when
   * a custom handlebar style is mounted on the active bike.
   */
  public getWorldGripAnchors(): { leftGrip: Vec3; rightGrip: Vec3 } | null {
    if (this.activeStyle === 'stock') return null;
    const width = this.customWidthMm ?? HANDLEBAR_CATALOG[this.activeStyle].defaultWidthMm;
    const { leftLocal, rightLocal } = computeHandlebarGripOffsets(this.activeStyle, width);
    this.mountedBarHolder.updateMatrixWorld(true);
    const lVec = new THREE.Vector3(...leftLocal).applyMatrix4(this.mountedBarHolder.matrixWorld);
    const rVec = new THREE.Vector3(...rightLocal).applyMatrix4(this.mountedBarHolder.matrixWorld);
    return {
      leftGrip: [lVec.x, lVec.y, lVec.z],
      rightGrip: [rVec.x, rVec.y, rVec.z],
    };
  }

  private getEffectiveBasePos(): THREE.Vector3 {
    if (this.activeStyle === 'stock') return this.stemBasePos.clone();
    const spec = HANDLEBAR_CATALOG[this.activeStyle];
    if (
      spec.cockpitMountType === 'uss_underseat' ||
      spec.cockpitMountType === 'tiller_center' ||
      this.isRecumbentTarget
    ) {
      return this.barClampAnchor.clone();
    }
    if (spec.cockpitMountType === 'bayonet_aero') {
      // Integrated bayonet stem sits nearly flush with aero headtube top (+18 mm)
      return new THREE.Vector3(this.headTopAnchor.x + 0.035, this.headTopAnchor.y + 0.018, 0);
    }
    if (spec.cockpitMountType === 'fork_clipon') {
      return new THREE.Vector3(this.headTopAnchor.x + 0.015, this.headTopAnchor.y + 0.012, 0);
    }
    return this.stemBasePos.clone();
  }

  private rebuildMountedBar(): void {
    this.clearGroup(this.mountedBarHolder);
    if (this.activeStyle === 'stock') {
      this.mountedGroup.visible = false;
      return;
    }

    const spec = HANDLEBAR_CATALOG[this.activeStyle];
    const width = this.customWidthMm ?? spec.defaultWidthMm;
    const barMesh = this.buildHandlebarGroup(this.activeStyle, width, true);
    this.mountedBarHolder.add(barMesh);

    // Bridge stem clamp cleanly to headtube crown on standard steerer bars (skip on USS/tiller/clip-on)
    if (
      spec.cockpitMountType !== 'uss_underseat' &&
      spec.cockpitMountType !== 'tiller_center' &&
      spec.cockpitMountType !== 'fork_clipon' &&
      !this.isRecumbentTarget
    ) {
      const basePos = this.getEffectiveBasePos();
      const localAnchor = this.headTopAnchor
        .clone()
        .sub(basePos)
        .sub(this.fitOffset);
      const localStart = new THREE.Vector3(
        spec.cockpitMountType === 'bayonet_aero' ? -0.025 : -0.02,
        -0.016,
        0
      );
      const riserVec = localStart.clone().sub(localAnchor);
      const riserLen = Math.max(0.035, riserVec.length() + 0.028);
      if (riserVec.lengthSq() > 1e-6) {
        const riserPost = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0155, 0.0165, riserLen, 16),
          this.mats.stemClamp
        );
        const mid = localAnchor.clone().add(localStart).multiplyScalar(0.5);
        riserPost.position.copy(mid);
        riserPost.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          riserVec.clone().normalize()
        );
        this.mountedBarHolder.add(riserPost);

        const crownSpacer = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.023, 0.018, 18),
          this.mats.steelBolt
        );
        crownSpacer.position.copy(localAnchor);
        crownSpacer.quaternion.copy(riserPost.quaternion);
        this.mountedBarHolder.add(crownSpacer);
      }
    }

    this.mountedGroup.visible = true;
    this.tagNonSolid(this.mountedGroup);
    this.applyTransform();
  }

  private applyTransform(): void {
    if (this.activeStyle === 'stock') return;
    const pos = this.getEffectiveBasePos().add(this.fitOffset);
    pos.y += this.explodeLiftY;

    if (Math.abs(this.steerAngleRad) > 0.001 && !this.isRecumbentTarget) {
      const q = new THREE.Quaternion().setFromAxisAngle(this.steerAxis, this.steerAngleRad);
      const pivot = this.steerPivot.clone();
      pivot.y += this.explodeLiftY;
      pos.sub(pivot).applyQuaternion(q).add(pivot);
      this.mountedBarHolder.quaternion.copy(q);
    } else {
      this.mountedBarHolder.quaternion.identity();
    }
    this.mountedBarHolder.position.copy(pos);
  }

  private rebuildGallery(): void {
    this.clearGroup(this.galleryGroup);

    // Arrange all 15 handlebars in a crisp 5x3 studio showcase on white display pedestals
    const cols = 5;
    const colSpacing = 0.86;
    const rowSpacing = 0.56;
    const baseZ = 1.25;

    HANDLEBAR_TYPE_ORDER.forEach((styleId, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const spec = HANDLEBAR_CATALOG[styleId];
      const isSelected = this.activeStyle === styleId;

      const cell = new THREE.Group();
      cell.name = `gallery_bar_${styleId}`;
      cell.position.set(
        (col - (cols - 1) * 0.5) * colSpacing,
        0,
        baseZ + row * rowSpacing
      );
      cell.rotation.y = Math.PI * 0.5;

      const pedMat = isSelected ? this.mats.pedestalActive : this.mats.pedestalWhite;
      const plinth = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.205, 0.045, 28),
        pedMat
      );
      plinth.position.y = 0.0225;
      cell.add(plinth);

      const riserPost = new THREE.Mesh(
        new THREE.CylinderGeometry(0.017, 0.019, 0.14, 16),
        this.mats.stemClamp
      );
      riserPost.position.set(-0.016, 0.11, 0);
      cell.add(riserPost);

      const barObj = this.buildHandlebarGroup(styleId, spec.defaultWidthMm, false);
      const liftY =
        styleId === 'road_drop' || styleId === 'classic_drop'
          ? 0.22
          : styleId === 'clip_on_sport'
            ? 0.2
            : 0.16;
      barObj.position.y = liftY;
      cell.add(barObj);

      this.galleryGroup.add(cell);
    });

    this.tagNonSolid(this.galleryGroup);
  }

  /**
   * Build a high-detail 3D handlebar centered at its stem clamp [0, 0, 0]
   * (+X forward, +Y up, -Z left, +Z right).
   */
  public buildHandlebarGroup(
    style: HandlebarCustomStyleId,
    widthMm: number,
    includeLevers: boolean
  ): THREE.Group {
    const spec = HANDLEBAR_CATALOG[style];
    const g = new THREE.Group();
    g.name = `handlebar_${style}`;

    const hw = Math.max(spec.minWidthMm, Math.min(spec.maxWidthMm, widthMm)) / 2000;
    const tubeR = spec.tubeDiameterMm / 2000;
    const barMat =
      spec.finishStyle === 'brushed_silver'
        ? this.mats.brushedSilver
        : spec.finishStyle === 'espresso_tape'
          ? this.mats.espressoTape
          : this.mats.matteBlack;
    const collarMat =
      spec.collarHex === 0xdc2626
        ? this.mats.collarRed
        : spec.collarHex === 0x2563eb
          ? this.mats.collarBlue
          : spec.collarHex === 0xf97316
            ? this.mats.collarOrange
            : spec.collarHex === 0xa3e635
              ? this.mats.collarLime
              : this.mats.collarSlate;

    // 1. Stem Faceplate & Clamp (customized for bayonet aero, clip-on fork collars, USS, tiller)
    const clampR = Math.min(0.024, spec.clampDiameterMm / 2000 + 0.0055);
    if (
      style !== 'clip_on_sport' &&
      style !== 'uss_twinstick' &&
      style !== 'velo_tiller'
    ) {
      const clampBarrel = new THREE.Mesh(
        new THREE.CylinderGeometry(clampR, clampR, style === 'aero_tt_basebar' ? 0.056 : 0.044, 18),
        this.mats.stemClamp
      );
      clampBarrel.rotation.x = Math.PI / 2;
      g.add(clampBarrel);

      const steererCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.019, 0.019, style === 'aero_tt_basebar' ? 0.036 : 0.048, 16),
        this.mats.stemClamp
      );
      steererCollar.position.set(
        style === 'aero_tt_basebar' ? -0.048 : -0.022,
        style === 'aero_tt_basebar' ? -0.006 : -0.022,
        0
      );
      g.add(steererCollar);

      const stemNeck = new THREE.Mesh(
        new THREE.BoxGeometry(
          style === 'aero_tt_basebar' ? 0.056 : 0.028,
          style === 'aero_tt_basebar' ? 0.024 : 0.022,
          0.028
        ),
        this.mats.stemClamp
      );
      stemNeck.position.set(
        style === 'aero_tt_basebar' ? -0.024 : -0.011,
        style === 'aero_tt_basebar' ? -0.002 : -0.01,
        0
      );
      stemNeck.rotation.z = style === 'aero_tt_basebar' ? 0.0 : 0.42;
      g.add(stemNeck);

      for (const sy of [-0.011, 0.011]) {
        for (const sz of [-0.012, 0.012]) {
          const bolt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.0028, 0.0028, 0.005, 8),
            this.mats.steelBolt
          );
          bolt.rotation.z = Math.PI / 2;
          bolt.position.set(clampR + 0.001, sy, sz);
          g.add(bolt);
        }
      }
    }

    const addTube = (pts: Array<[number, number, number]>, r: number, mat: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        false,
        'catmullrom',
        0.35
      );
      const geo = new THREE.TubeGeometry(curve, Math.max(32, pts.length * 6), r, 12, false);
      g.add(new THREE.Mesh(geo, mat));
    };

    const addGrip = (
      p0: [number, number, number],
      p1: [number, number, number],
      gripR: number,
      withLever = false,
      sideSign: -1 | 1 = 1
    ) => {
      const v0 = new THREE.Vector3(...p0);
      const v1 = new THREE.Vector3(...p1);
      const dir = v1.clone().sub(v0);
      const len = dir.length();
      if (len < 0.025) return;

      const mid = v0.clone().add(v1).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );

      const gripGroup = new THREE.Group();
      gripGroup.position.copy(mid);
      gripGroup.quaternion.copy(quat);

      const sleeve = new THREE.Mesh(
        new THREE.CylinderGeometry(gripR, gripR, len, 14),
        this.mats.rubberGrip
      );
      gripGroup.add(sleeve);

      const ribCount = Math.min(7, Math.max(4, Math.floor(len / 0.016)));
      for (let i = 0; i < ribCount; i++) {
        const yOff = -len * 0.38 + (i / Math.max(1, ribCount - 1)) * len * 0.76;
        const rib = new THREE.Mesh(
          new THREE.TorusGeometry(gripR + 0.0007, 0.001, 6, 14),
          this.mats.rubberGrip
        );
        rib.rotation.x = Math.PI / 2;
        rib.position.y = yOff;
        gripGroup.add(rib);
      }

      for (const s of [-1, 1]) {
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(gripR + 0.0014, gripR + 0.0014, 0.008, 14),
          collarMat
        );
        collar.position.y = s * (len * 0.5 - 0.004);
        gripGroup.add(collar);
      }

      const plug = new THREE.Mesh(
        new THREE.SphereGeometry(gripR * 0.94, 10, 8),
        this.mats.matteBlack
      );
      plug.position.y = len * 0.5 + 0.001;
      gripGroup.add(plug);

      if (withLever) {
        const perch = new THREE.Mesh(
          new THREE.CylinderGeometry(gripR * 0.96, gripR * 0.96, 0.018, 12),
          this.mats.stemClamp
        );
        perch.position.y = -len * 0.5 - 0.014;
        gripGroup.add(perch);

        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.016, 0.088, 0.008),
          this.mats.brushedSilver
        );
        blade.position.set(0.036, -len * 0.25, sideSign * 0.006);
        blade.rotation.z = -0.22;
        gripGroup.add(blade);

        if (sideSign === 1 && this.showTwistThrottle) {
          const camHousing = new THREE.Mesh(
            new THREE.CylinderGeometry(gripR + 0.007, gripR + 0.007, 0.024, 14),
            this.mats.stemClamp
          );
          camHousing.position.y = -len * 0.5 + 0.006;
          gripGroup.add(camHousing);

          const twistBarrel = new THREE.Mesh(
            new THREE.CylinderGeometry(gripR + 0.0032, gripR + 0.0032, len * 0.46, 14),
            this.mats.rubberGrip
          );
          twistBarrel.position.y = -len * 0.22;
          gripGroup.add(twistBarrel);

          const stopRing = new THREE.Mesh(
            new THREE.TorusGeometry(gripR + 0.0045, 0.0022, 8, 14),
            this.mats.collarRed
          );
          stopRing.rotation.x = Math.PI / 2;
          stopRing.position.y = -len * 0.46;
          gripGroup.add(stopRing);

          const cableExit = new THREE.Mesh(
            new THREE.CylinderGeometry(0.0042, 0.0042, 0.036, 8),
            this.mats.brushedSilver
          );
          cableExit.rotation.z = Math.PI / 2;
          cableExit.position.set(gripR + 0.016, -len * 0.5 + 0.006, 0.006);
          gripGroup.add(cableExit);
        }
      }

      g.add(gripGroup);
    };

    // 2. Style-Specific Sculpted Geometry for All 15 Handlebar Types
    if (style === 'bmx_high_rise') {
      addTube(
        [
          [-0.026, 0.205, -hw],
          [-0.014, 0.208, -hw * 0.64],
          [-0.004, 0.112, -hw * 0.42],
          [0, 0.006, -hw * 0.24],
          [0, 0, -hw * 0.08],
          [0, 0, hw * 0.08],
          [0, 0.006, hw * 0.24],
          [-0.004, 0.112, hw * 0.42],
          [-0.014, 0.208, hw * 0.64],
          [-0.026, 0.205, hw],
        ],
        tubeR,
        barMat
      );
      const crossbar = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR * 0.82, tubeR * 0.82, hw * 1.02, 14),
        barMat
      );
      crossbar.rotation.x = Math.PI / 2;
      crossbar.position.set(-0.008, 0.148, 0);
      g.add(crossbar);

      for (const s of [-1, 1] as const) {
        addGrip(
          [-0.016, 0.207, s * hw * 0.67],
          [-0.026, 0.205, s * hw],
          tubeR + 0.0042,
          includeLevers,
          s
        );
      }
    } else if (style === 'flat') {
      const sw = -hw * 0.09;
      addTube(
        [
          [sw, 0.004, -hw],
          [sw * 0.45, 0.002, -hw * 0.55],
          [0, 0, -hw * 0.16],
          [0, 0, hw * 0.16],
          [sw * 0.45, 0.002, hw * 0.55],
          [sw, 0.004, hw],
        ],
        tubeR,
        barMat
      );
      for (const s of [-1, 1] as const) {
        addGrip(
          [sw * 0.55, 0.0025, s * hw * 0.6],
          [sw, 0.004, s * hw],
          tubeR + 0.0042,
          includeLevers,
          s
        );
      }
    } else if (style === 'road_drop') {
      const dropPts: Array<[number, number, number]> = [
        [-0.01, -0.124, -hw * 1.03],
        [0.062, -0.116, -hw * 1.02],
        [0.084, -0.046, -hw],
        [0.064, 0, -hw * 0.98],
        [0.004, 0.004, -hw * 0.72],
        [0, 0, -hw * 0.25],
        [0, 0, hw * 0.25],
        [0.004, 0.004, hw * 0.72],
        [0.064, 0, hw * 0.98],
        [0.084, -0.046, hw],
        [0.062, -0.116, hw * 1.02],
        [-0.01, -0.124, hw * 1.03],
      ];
      addTube(dropPts, tubeR + 0.0024, this.mats.espressoTape);

      for (const s of [-1, 1]) {
        const plug = new THREE.Mesh(
          new THREE.SphereGeometry(tubeR + 0.0025, 10, 8),
          this.mats.matteBlack
        );
        plug.position.set(-0.012, -0.124, s * hw * 1.03);
        g.add(plug);

        if (includeLevers) {
          const hood = new THREE.Mesh(
            new THREE.BoxGeometry(0.042, 0.056, 0.024),
            this.mats.rubberGrip
          );
          hood.position.set(0.095, 0.015, s * hw * 0.98);
          hood.rotation.z = -0.35;
          g.add(hood);
        }
      }
    } else if (style === 'classic_drop') {
      addTube(
        [
          [-0.026, -0.136, -hw],
          [0.056, -0.138, -hw],
          [0.094, -0.068, -hw],
          [0.074, -0.004, -hw * 0.98],
          [0.008, 0.002, -hw * 0.74],
          [0, 0, -hw * 0.25],
          [0, 0, hw * 0.25],
          [0.008, 0.002, hw * 0.74],
          [0.074, -0.004, hw * 0.98],
          [0.094, -0.068, hw],
          [0.056, -0.138, hw],
          [-0.026, -0.136, hw],
        ],
        tubeR,
        this.mats.brushedSilver
      );
      for (const s of [-1, 1]) {
        const plug = new THREE.Mesh(
          new THREE.SphereGeometry(tubeR * 0.96, 10, 8),
          this.mats.matteBlack
        );
        plug.position.set(-0.028, -0.136, s * hw);
        g.add(plug);
      }
    } else if (style === 'riser') {
      const sw = -hw * 0.14;
      addTube(
        [
          [sw, 0.046, -hw],
          [sw * 0.45, 0.042, -hw * 0.58],
          [0, 0.012, -hw * 0.3],
          [0, 0, -hw * 0.14],
          [0, 0, hw * 0.14],
          [0, 0.012, hw * 0.3],
          [sw * 0.45, 0.042, hw * 0.58],
          [sw, 0.046, hw],
        ],
        tubeR,
        barMat
      );
      for (const s of [-1, 1] as const) {
        addGrip(
          [sw * 0.55, 0.043, s * hw * 0.62],
          [sw, 0.046, s * hw],
          tubeR + 0.0042,
          includeLevers,
          s
        );
      }
    } else if (style === 'v_high_rise') {
      addTube(
        [
          [-0.022, 0.196, -hw],
          [-0.014, 0.198, -hw * 0.62],
          [-0.004, 0.088, -hw * 0.34],
          [0, 0.004, -hw * 0.12],
          [0, 0, 0],
          [0, 0.004, hw * 0.12],
          [-0.004, 0.088, hw * 0.34],
          [-0.014, 0.198, hw * 0.62],
          [-0.022, 0.196, hw],
        ],
        tubeR,
        barMat
      );
      for (const s of [-1, 1] as const) {
        addGrip(
          [-0.016, 0.1975, s * hw * 0.66],
          [-0.022, 0.196, s * hw],
          tubeR + 0.0042,
          includeLevers,
          s
        );
      }
    } else if (style === 'goat_horn') {
      addTube(
        [
          [0.082, 0.118, -hw * 0.78],
          [0.076, 0.052, -hw * 0.98],
          [0.026, 0.006, -hw * 0.96],
          [-0.012, -0.016, -hw * 0.62],
          [0, 0, -hw * 0.24],
          [0, 0, hw * 0.24],
          [-0.012, -0.016, hw * 0.62],
          [0.026, 0.006, hw * 0.96],
          [0.076, 0.052, hw * 0.98],
          [0.082, 0.118, hw * 0.78],
        ],
        tubeR,
        barMat
      );
      for (const s of [-1, 1] as const) {
        addGrip(
          [0.075, 0.054, s * hw * 0.97],
          [0.082, 0.118, s * hw * 0.78],
          tubeR + 0.0032,
          false,
          s
        );
      }
    } else if (style === 'butterfly') {
      addTube(
        [
          [0.008, 0.028, -hw * 0.24],
          [0.112, 0.092, -hw * 0.34],
          [0.152, 0.088, -hw * 0.84],
          [0.09, 0.034, -hw],
          [-0.008, 0.004, -hw * 0.88],
          [-0.012, 0, -hw * 0.42],
          [0, 0, -hw * 0.14],
          [0, 0, hw * 0.14],
          [-0.012, 0, hw * 0.42],
          [-0.008, 0.004, hw * 0.88],
          [0.09, 0.034, hw],
          [0.152, 0.088, hw * 0.84],
          [0.112, 0.092, hw * 0.34],
          [0.008, 0.028, hw * 0.24],
        ],
        tubeR + 0.003,
        this.mats.rubberGrip
      );
      const topBridge = new THREE.Mesh(
        new THREE.CylinderGeometry(tubeR + 0.003, tubeR + 0.003, hw * 0.76, 14),
        this.mats.rubberGrip
      );
      topBridge.rotation.x = Math.PI / 2;
      topBridge.position.set(0.118, 0.09, 0);
      g.add(topBridge);
    } else if (style === 'bullhorn') {
      addTube(
        [
          [0.138, 0.076, -hw * 0.94],
          [0.112, 0.018, -hw],
          [0.034, 0.002, -hw * 0.96],
          [0, 0, -hw * 0.54],
          [0, 0, -hw * 0.18],
          [0, 0, hw * 0.18],
          [0, 0, hw * 0.54],
          [0.034, 0.002, hw * 0.96],
          [0.112, 0.018, hw],
          [0.138, 0.076, hw * 0.94],
        ],
        tubeR,
        barMat
      );
      for (const s of [-1, 1] as const) {
        addGrip(
          [0.112, 0.02, s * hw * 0.99],
          [0.138, 0.076, s * hw * 0.94],
          tubeR + 0.0032,
          false,
          s
        );
      }
    } else if (style === 'aero_tt_basebar') {
      // Hero #10: Airfoil carbon TT basebar + pursuit brake levers + aero risers + orange-piped forearm cups + twin S-bend extensions
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0.032, 0);
      wingShape.quadraticCurveTo(0.01, 0.011, -0.026, 0.006);
      wingShape.quadraticCurveTo(-0.036, 0, -0.026, -0.006);
      wingShape.quadraticCurveTo(0.01, -0.011, 0.032, 0);
      const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: hw * 1.88,
        bevelEnabled: true,
        bevelThickness: 0.003,
        bevelSize: 0.002,
        bevelSegments: 2,
      });
      wingGeo.translate(0, 0, -hw * 0.94);
      g.add(new THREE.Mesh(wingGeo, this.mats.matteBlack));

      // Forward pursuit basebar brake horns + aero TT levers
      for (const s of [-1, 1] as const) {
        addTube(
          [
            [0.002, 0, s * hw * 0.9],
            [0.052, -0.004, s * hw],
            [0.145, 0.004, s * hw],
          ],
          tubeR,
          this.mats.matteBlack
        );
        addGrip(
          [0.068, -0.002, s * hw],
          [0.145, 0.004, s * hw],
          tubeR + 0.0022,
          false,
          s
        );
        if (includeLevers) {
          // Sleek reverse-pull TT bar-end aero brake lever blade
          const ttLever = new THREE.Mesh(
            new THREE.BoxGeometry(0.062, 0.014, 0.009),
            this.mats.brushedSilver
          );
          ttLever.position.set(0.156, -0.018, s * hw);
          ttLever.rotation.z = 0.28;
          g.add(ttLever);
        }

        // Aero riser pedestal supporting forearm pad & extension pole
        const padZ = s * Math.min(0.095, hw * 0.46);
        const riserTower = new THREE.Mesh(
          new THREE.BoxGeometry(0.034, 0.044, 0.018),
          this.mats.stemClamp
        );
        riserTower.position.set(0.022, 0.024, padZ);
        g.add(riserTower);

        // Curved ergonomic forearm armrest cup + foam cushion + matte-orange piping
        const cupBase = new THREE.Mesh(
          new THREE.BoxGeometry(0.088, 0.01, 0.072),
          this.mats.matteBlack
        );
        cupBase.position.set(0.022, 0.048, padZ);
        g.add(cupBase);

        const padFoam = new THREE.Mesh(
          new THREE.BoxGeometry(0.082, 0.012, 0.064),
          this.mats.rubberGrip
        );
        padFoam.position.set(0.022, 0.056, padZ);
        g.add(padFoam);

        const orangePiping = new THREE.Mesh(
          new THREE.BoxGeometry(0.086, 0.0045, 0.068),
          this.mats.collarOrange
        );
        orangePiping.position.set(0.022, 0.051, padZ);
        g.add(orangePiping);

        // Twin elevated S-bend / ski-bend carbon aero extension poles
        const extZ = s * Math.min(0.058, hw * 0.28);
        addTube(
          [
            [-0.024, 0.042, extZ],
            [0.065, 0.044, extZ],
            [0.165, 0.05, extZ],
            [0.228, 0.066, extZ * 0.94],
            [0.278, 0.082, extZ * 0.9],
          ],
          0.0111,
          this.mats.matteBlack
        );
        addGrip(
          [0.195, 0.058, extZ * 0.96],
          [0.275, 0.081, extZ * 0.9],
          0.0132,
          false,
          s
        );
        // Bar-end aero shifter toggle button
        const shifterTip = new THREE.Mesh(
          new THREE.CylinderGeometry(0.0085, 0.011, 0.024, 10),
          this.mats.brushedSilver
        );
        shifterTip.rotation.z = -Math.PI * 0.42;
        shifterTip.position.set(0.288, 0.085, extZ * 0.9);
        g.add(shifterTip);
      }
    } else if (style === 'swept_cruiser_ape') {
      // #11: Tall 165 mm rise + deep -155 mm cruiser ergonomic pullback
      addTube(
        [
          [-0.158, 0.165, -hw],
          [-0.095, 0.168, -hw * 0.72],
          [-0.022, 0.145, -hw * 0.48],
          [0, 0.045, -hw * 0.28],
          [0, 0, -hw * 0.12],
          [0, 0, hw * 0.12],
          [0, 0.045, hw * 0.28],
          [-0.022, 0.145, hw * 0.48],
          [-0.095, 0.168, hw * 0.72],
          [-0.158, 0.165, hw],
        ],
        tubeR + 0.0018,
        barMat
      );
      for (const s of [-1, 1] as const) {
        addGrip(
          [-0.098, 0.167, s * hw * 0.73],
          [-0.158, 0.165, s * hw],
          tubeR + 0.0046,
          includeLevers,
          s
        );
      }
    } else if (style === 'moto_fatbar') {
      // #12: Tapered 28.6 mm center -> 22.2 mm grip ends + CNC moto pad
      const sw = -0.048;
      // Beefy 28.6 mm center riser span
      addTube(
        [
          [-0.012, 0.036, -hw * 0.4],
          [0, 0.004, -hw * 0.18],
          [0, 0, hw * 0.18],
          [-0.012, 0.036, hw * 0.4],
        ],
        0.0143,
        this.mats.matteBlack
      );
      // Tapered outer arms down to 22.2 mm grips
      addTube(
        [
          [sw, 0.062, -hw],
          [sw * 0.55, 0.058, -hw * 0.62],
          [-0.012, 0.036, -hw * 0.38],
          [0, 0, -hw * 0.15],
          [0, 0, hw * 0.15],
          [-0.012, 0.036, hw * 0.38],
          [sw * 0.55, 0.058, hw * 0.62],
          [sw, 0.062, hw],
        ],
        tubeR,
        this.mats.matteBlack
      );
      // Molded center crossbar foam pad w/ orange trim
      const barPad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.02, 0.02, hw * 0.46, 14),
        this.mats.rubberGrip
      );
      barPad.rotation.x = Math.PI / 2;
      barPad.position.set(0, 0.022, 0);
      g.add(barPad);
      const padStripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0206, 0.0206, hw * 0.14, 14),
        this.mats.collarOrange
      );
      padStripe.rotation.x = Math.PI / 2;
      padStripe.position.set(0, 0.022, 0);
      g.add(padStripe);

      for (const s of [-1, 1] as const) {
        addGrip(
          [sw * 0.58, 0.058, s * hw * 0.64],
          [sw, 0.062, s * hw],
          tubeR + 0.0046,
          includeLevers,
          s
        );
      }
    } else if (style === 'clip_on_sport') {
      // #13: Split CNC Ø46 mm USD fork-stanchion collars + 7-deg downward sport tubes
      const forkStanceZ = 0.102;
      for (const s of [-1, 1] as const) {
        // Billet Ø46 mm split stanchion collar + gold fork-top reference ring
        const collar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.029, 0.029, 0.036, 18),
          this.mats.stemClamp
        );
        collar.position.set(0, 0, s * forkStanceZ);
        g.add(collar);

        const forkCap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.023, 0.023, 0.044, 16),
          this.mats.forkGold
        );
        forkCap.position.set(0, 0.002, s * forkStanceZ);
        g.add(forkCap);

        // Angled CNC bar boss clamping tube at 7 deg droop & 12 deg backsweep
        const p0: [number, number, number] = [-0.006, -0.006, s * (forkStanceZ + 0.018)];
        const p1: [number, number, number] = [-0.046, -0.04, s * hw];
        addTube([p0, p1], tubeR, this.mats.matteBlack);
        addGrip(
          [-0.018, -0.016, s * (forkStanceZ + 0.055)],
          p1,
          tubeR + 0.004,
          includeLevers,
          s
        );
      }
    } else if (style === 'uss_twinstick') {
      // #14: Under-seat recumbent cross-tube + twin upright ergonomic thumbs-up side sticks
      const pivotHub = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, 0.055, 16),
        this.mats.stemClamp
      );
      g.add(pivotHub);

      for (const s of [-1, 1] as const) {
        addTube(
          [
            [0, 0, 0],
            [0.012, 0.025, s * hw * 0.58],
            [0.01, 0.088, s * hw],
            [-0.006, 0.245, s * hw],
          ],
          tubeR,
          this.mats.matteBlack
        );
        addGrip(
          [0.002, 0.145, s * hw],
          [-0.006, 0.265, s * hw],
          tubeR + 0.004,
          includeLevers,
          s
        );
      }
    } else {
      // #15: "velo_tiller" — Folding U-joint central aero tiller + narrow 340 mm curved T-bar
      const uJoint = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.02, 0.046, 14),
        this.mats.brushedSilver
      );
      g.add(uJoint);

      // Swept folding tiller stem column rising toward pilot torso
      addTube(
        [
          [0, 0.012, 0],
          [0.012, 0.115, 0],
          [-0.012, 0.212, 0],
        ],
        0.013,
        this.mats.matteBlack
      );

      // Central micro-OLED telemetry pod atop tiller T-junction
      const dashPod = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, 0.022, 0.058),
        this.mats.stemClamp
      );
      dashPod.position.set(0.002, 0.228, 0);
      dashPod.rotation.z = -0.35;
      g.add(dashPod);

      // Compact 300-420 mm curved aero T-bar keeping elbows inside velomobile walls
      addTube(
        [
          [-0.028, 0.214, -hw],
          [-0.012, 0.216, -hw * 0.45],
          [-0.012, 0.214, hw * 0.45],
          [-0.028, 0.214, hw],
        ],
        tubeR,
        this.mats.matteBlack
      );
      for (const s of [-1, 1] as const) {
        addGrip(
          [-0.014, 0.215, s * hw * 0.42],
          [-0.028, 0.214, s * hw],
          tubeR + 0.0038,
          includeLevers,
          s
        );
      }
    }

    return g;
  }

  public dispose(): void {
    this.clearGroup(this.mountedBarHolder);
    this.clearGroup(this.galleryGroup);
    Object.values(this.mats).forEach((m) => m.dispose());
  }
}
