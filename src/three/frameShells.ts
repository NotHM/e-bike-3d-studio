import * as THREE from 'three';
import type { BikeFrameGeometrySpec } from '../logic/frameGeometry';
import {
  FRAME_SHELL_PRESETS,
  SHELL_MATERIAL_FINISHES,
  SHELL_THICKNESS_SCALE,
  type FrameShellPresetId,
  type ShellMaterialFinishId,
} from '../logic/frameShellPresets';
import type { ShellThicknessMode } from '../types/studio';
import type { Vec3Tuple } from './geometryHelpers';

/**
 * Interactive 3D Pre-Made Frame & Fork Shells Rig for Sparky.
 *
 * Renders reusable, beefier e-bike monocoque clamshells + matching sculpted front fork
 * shrouds across 5 shared vehicle families (including the dedicated Scrambler armor shell,
 * Cruiser swept shell, Cargo spine shell, Tadpole trike keel shell, and Hubless mono shell)
 * plus drop-in CNC alloy/brass hardware shells.
 *
 * All meshes live outside bikeRoot (`isNonSolidHelper = true`) so collision-drag physics remain crisp,
 * and `forkShellGroup` steers live in sync with the active bike's front fork steering axis!
 */
export class FrameShellRig {
  public readonly group = new THREE.Group();
  public readonly leftShellGroup = new THREE.Group();
  public readonly rightShellGroup = new THREE.Group();
  public readonly forkShellGroup = new THREE.Group();
  public readonly hardwareGroup = new THREE.Group();

  private forkLeftShroud = new THREE.Group();
  private forkRightShroud = new THREE.Group();
  private forkCrownCowl = new THREE.Group();

  private preset: FrameShellPresetId = 'off';
  private finish: ShellMaterialFinishId = 'carbon_3k';
  private thicknessMode: ShellThicknessMode = 'thick';
  private splitRatio = 0.0;
  private showHardware = true;
  private showForks = true;

  private lastSpec: BikeFrameGeometrySpec | null = null;
  private steerAxis = new THREE.Vector3(-0.32, 0.95, 0).normalize();
  private steerPivot = new THREE.Vector3(0.4, 0.85, 0);
  private steerAngleRad = 0;

  private outerShellMat: THREE.MeshPhysicalMaterial;
  private accentTrimMat: THREE.MeshStandardMaterial;
  private innerRibMat: THREE.MeshStandardMaterial;
  private joggleBondMat: THREE.MeshStandardMaterial;
  private aluShellMat: THREE.MeshStandardMaterial;
  private brassShellMat: THREE.MeshStandardMaterial;
  private steelDropoutMat: THREE.MeshStandardMaterial;
  private seamLineMat: THREE.LineBasicMaterial;

  constructor() {
    this.group.name = 'premade_frame_and_fork_shells_rig';
    this.group.visible = false;

    const initFinish = SHELL_MATERIAL_FINISHES[this.finish];
    this.outerShellMat = new THREE.MeshPhysicalMaterial({
      color: initFinish.colorHex,
      metalness: initFinish.metalness,
      roughness: initFinish.roughness,
      transparent: true,
      opacity: initFinish.opacity,
      clearcoat: initFinish.clearcoat,
      side: THREE.DoubleSide,
    });
    this.accentTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.35,
      roughness: 0.35,
    });
    this.innerRibMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.35,
      roughness: 0.55,
      side: THREE.DoubleSide,
    });
    this.joggleBondMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x065f46,
      emissiveIntensity: 0.35,
      metalness: 0.15,
      roughness: 0.4,
    });
    this.aluShellMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      metalness: 0.88,
      roughness: 0.22,
    });
    this.brassShellMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.86,
      roughness: 0.24,
    });
    this.steelDropoutMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.9,
      roughness: 0.25,
    });
    this.seamLineMat = new THREE.LineBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
    });

    this.forkShellGroup.name = 'fork_shells_group';
    this.forkShellGroup.add(this.forkLeftShroud, this.forkRightShroud, this.forkCrownCowl);
    this.group.add(
      this.leftShellGroup,
      this.rightShellGroup,
      this.forkShellGroup,
      this.hardwareGroup
    );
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

  public setPreset(preset: FrameShellPresetId): void {
    this.preset = preset;
    this.applyVisibilityAndSplit();
  }

  public setFinish(finish: ShellMaterialFinishId): void {
    this.finish = finish;
    const cfg = SHELL_MATERIAL_FINISHES[finish];
    this.outerShellMat.color.setHex(cfg.colorHex);
    this.outerShellMat.metalness = cfg.metalness;
    this.outerShellMat.roughness = cfg.roughness;
    this.outerShellMat.opacity = cfg.opacity;
    this.outerShellMat.clearcoat = cfg.clearcoat;
    this.outerShellMat.depthWrite = cfg.opacity > 0.75;
    this.outerShellMat.needsUpdate = true;
  }

  public setThicknessMode(mode: ShellThicknessMode): void {
    if (this.thicknessMode === mode) return;
    this.thicknessMode = mode;
    if (this.lastSpec && this.preset !== 'off') {
      this.rebuildForSpec(this.lastSpec, this.preset);
    }
  }

  public setSplitPercent(pct: number): void {
    this.splitRatio = Math.max(0, Math.min(1, pct / 100));
    this.applyVisibilityAndSplit();
  }

  public setShowHardware(show: boolean): void {
    this.showHardware = show;
    this.applyVisibilityAndSplit();
  }

  public setShowForks(show: boolean): void {
    this.showForks = show;
    this.applyVisibilityAndSplit();
  }

  public setSteeringPose(angleRad: number, axisLocal?: Vec3Tuple, pivotLocal?: Vec3Tuple): void {
    this.steerAngleRad = angleRad;
    if (axisLocal) {
      this.steerAxis.set(axisLocal[0], axisLocal[1], axisLocal[2]).normalize();
    }
    if (pivotLocal) {
      this.steerPivot.set(pivotLocal[0], pivotLocal[1], pivotLocal[2]);
    }
    this.applyForkSteerTransform();
  }

  private applyForkSteerTransform(): void {
    if (this.lastSpec?.frontTrackHalfM || Math.abs(this.steerAngleRad) < 0.001) {
      this.forkShellGroup.quaternion.identity();
      this.forkShellGroup.position.set(0, 0, 0);
      return;
    }
    const q = new THREE.Quaternion().setFromAxisAngle(this.steerAxis, this.steerAngleRad);
    this.forkShellGroup.quaternion.copy(q);
    this.forkShellGroup.position
      .copy(this.steerPivot)
      .applyQuaternion(q)
      .negate()
      .add(this.steerPivot);
  }

  private applyVisibilityAndSplit(): void {
    const active = this.preset !== 'off';
    this.group.visible = active;
    if (!active) return;

    const isHardwareOnly = this.preset === 'hardware_shell_kit';
    this.leftShellGroup.visible = !isHardwareOnly;
    this.rightShellGroup.visible = !isHardwareOnly;
    this.forkShellGroup.visible = !isHardwareOnly && this.showForks;
    this.hardwareGroup.visible = isHardwareOnly || this.showHardware;

    const sep = this.splitRatio * 0.22; // lateral clamshell split (-Z left, +Z right)
    this.leftShellGroup.position.set(0, 0, -sep);
    this.rightShellGroup.position.set(0, 0, sep);

    const forkSep = this.splitRatio * 0.095;
    this.forkLeftShroud.position.set(0, 0, -forkSep);
    this.forkRightShroud.position.set(0, 0, forkSep);
    this.forkCrownCowl.position.set(this.splitRatio * 0.055, this.splitRatio * 0.03, 0);
  }

  public rebuildForSpec(
    spec: BikeFrameGeometrySpec,
    preset: FrameShellPresetId,
    steerAxis?: Vec3Tuple,
    steerPivot?: Vec3Tuple
  ): void {
    this.lastSpec = spec;
    this.preset = preset;
    if (steerAxis) this.steerAxis.set(steerAxis[0], steerAxis[1], steerAxis[2]).normalize();
    if (steerPivot) this.steerPivot.set(steerPivot[0], steerPivot[1], steerPivot[2]);

    this.clearGroup(this.leftShellGroup);
    this.clearGroup(this.rightShellGroup);
    this.clearGroup(this.forkLeftShroud);
    this.clearGroup(this.forkRightShroud);
    this.clearGroup(this.forkCrownCowl);
    this.clearGroup(this.hardwareGroup);

    if (preset === 'off') {
      this.group.visible = false;
      return;
    }

    const cfg = FRAME_SHELL_PRESETS[preset];
    this.buildHardwareShells(spec, cfg);
    if (cfg.category === 'monocoque_clamshell') {
      this.buildMonocoqueClamshells(spec, cfg);
      this.buildForkShells(spec, cfg);
    }

    this.tagNonSolid(this.group);
    this.applyVisibilityAndSplit();
    this.applyForkSteerTransform();
  }

  private buildMonocoqueClamshells(
    spec: BikeFrameGeometrySpec,
    cfg: (typeof FRAME_SHELL_PRESETS)[Exclude<FrameShellPresetId, 'off'>]
  ): void {
    const htTop = new THREE.Vector2(spec.headTop[0], spec.headTop[1]);
    const htBot = new THREE.Vector2(spec.headBot[0], spec.headBot[1]);
    const bb = new THREE.Vector2(spec.bbDatum[0], spec.bbDatum[1]);
    const st = new THREE.Vector2(spec.seatTop[0], spec.seatTop[1]);
    const ra = new THREE.Vector2(spec.rearAxle[0], spec.rearAxle[1]);

    const { outerPts, holePts } = this.computeArchetypeContour(
      cfg.id,
      htTop,
      htBot,
      bb,
      st,
      ra
    );

    const shape = new THREE.Shape(outerPts);
    for (const hole of holePts) {
      if (hole.length >= 3) {
        shape.holes.push(new THREE.Path(hole));
      }
    }

    // Thick e-bike mode boosts clamshell width & bevel shoulder fullness by +36%
    const thickScale = SHELL_THICKNESS_SCALE[this.thicknessMode];
    const halfW = (cfg.halfWidthMm / 1000) * thickScale;
    const shellDepth = Math.max(0.036, halfW * 0.9);
    const bevelT = this.thicknessMode === 'thick' ? 0.014 : 0.008;
    const bevelS = this.thicknessMode === 'thick' ? 0.012 : 0.007;

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: shellDepth,
      bevelEnabled: true,
      bevelThickness: bevelT,
      bevelSize: bevelS,
      bevelSegments: 4,
      curveSegments: 14,
    });

    const leftMesh = new THREE.Mesh(extrudeGeo, this.outerShellMat);
    leftMesh.scale.z = -1;
    leftMesh.position.z = -0.002;
    leftMesh.name = `${cfg.id}_shell_left`;
    this.leftShellGroup.add(leftMesh);

    const rightMesh = new THREE.Mesh(extrudeGeo.clone(), this.outerShellMat);
    rightMesh.position.z = 0.002;
    rightMesh.name = `${cfg.id}_shell_right`;
    this.rightShellGroup.add(rightMesh);

    // Sculpted outer side shoulder accent rib & louver recesses giving beefier e-bike depth
    const midTop = htTop.clone().lerp(st, 0.45);
    const ribLen = Math.max(0.22, htTop.distanceTo(st) * 0.56);
    const ribAngle = Math.atan2(htTop.y - st.y, htTop.x - st.x);
    for (const side of [-1, 1] as const) {
      const targetG = side < 0 ? this.leftShellGroup : this.rightShellGroup;
      const shoulderRib = new THREE.Mesh(
        new THREE.BoxGeometry(ribLen, 0.018, 0.009),
        this.accentTrimMat
      );
      shoulderRib.position.set(
        midTop.x,
        midTop.y + 0.012,
        side * (shellDepth + bevelT + 0.003)
      );
      shoulderRib.rotation.z = ribAngle;
      targetG.add(shoulderRib);

      // Dedicated Scrambler side number-plate / tank louver blisters
      if (cfg.id === 'scrambler_moto') {
        const tankBlister = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.095, 0.018),
          this.outerShellMat
        );
        tankBlister.position.set(
          htTop.x - 0.2,
          htTop.y - 0.05,
          side * (shellDepth + bevelT * 0.55)
        );
        tankBlister.rotation.z = 0.1;
        targetG.add(tankBlister);

        // Rear side number-plate shield over scrambler seat subframe
        const plateShield = new THREE.Mesh(
          new THREE.BoxGeometry(0.21, 0.125, 0.012),
          this.aluShellMat
        );
        plateShield.position.set(
          st.x - 0.14,
          st.y - 0.07,
          side * (shellDepth + bevelT * 0.45)
        );
        plateShield.rotation.z = -0.14;
        targetG.add(plateShield);
      }
    }

    // Stepped internal joggle epoxy bondline perimeter rim on Left half
    const jogglePts3D = [...outerPts, outerPts[0]].map(
      (p) => new THREE.Vector3(p.x, p.y, 0.003)
    );
    const joggleGeo = new THREE.BufferGeometry().setFromPoints(jogglePts3D);
    const joggleLine = new THREE.Line(joggleGeo, this.seamLineMat);
    this.leftShellGroup.add(joggleLine);

    const lipTubeCurve = new THREE.CatmullRomCurve3(
      outerPts.map((p) => new THREE.Vector3(p.x, p.y, 0.001)),
      true
    );
    const lipGeo = new THREE.TubeGeometry(lipTubeCurve, 48, 0.0035, 6, true);
    const lipMesh = new THREE.Mesh(lipGeo, this.joggleBondMat);
    this.leftShellGroup.add(lipMesh);

    // Internal transverse stiffening bulkhead ribs inside BOTH hollow halves
    const ribAnchors = [
      htBot.clone().lerp(bb, 0.35),
      htBot.clone().lerp(bb, 0.7),
      bb.clone().lerp(st, 0.48),
      bb.clone().lerp(ra, 0.45),
    ];
    for (const anchor of ribAnchors) {
      const ribGeoL = new THREE.BoxGeometry(0.007, 0.056, shellDepth * 0.68);
      const ribL = new THREE.Mesh(ribGeoL, this.innerRibMat);
      ribL.position.set(anchor.x, anchor.y, -(0.009 + shellDepth * 0.32));
      this.leftShellGroup.add(ribL);

      const ribR = new THREE.Mesh(ribGeoL.clone(), this.innerRibMat);
      ribR.position.set(anchor.x, anchor.y, 0.009 + shellDepth * 0.32);
      this.rightShellGroup.add(ribR);
    }
  }

  /**
   * Builds matching pre-made Front Fork Shroud Shells (for 2-wheelers) OR
   * Dual Front Suspension Upright & A-Arm Aero Shrouds (for reverse tadpole trikes).
   */
  private buildForkShells(
    spec: BikeFrameGeometrySpec,
    cfg: (typeof FRAME_SHELL_PRESETS)[Exclude<FrameShellPresetId, 'off'>]
  ): void {
    const thickScale = SHELL_THICKNESS_SCALE[this.thicknessMode];
    const chord = (cfg.forkShell.shroudChordMm / 1000) * thickScale;

    if (spec.frontTrackHalfM) {
      // Reverse tadpole trike: dual sculpted front kingpin upright shrouds + A-arm aero covers
      const fx = spec.frontAxle[0];
      const fy = spec.frontAxle[1];
      const trackZ = spec.frontTrackHalfM - 0.065;
      for (const side of [-1, 1] as const) {
        const g = side < 0 ? this.forkLeftShroud : this.forkRightShroud;
        const uprightShell = new THREE.Mesh(
          new THREE.CylinderGeometry(chord * 0.36, chord * 0.42, 0.2, 18),
          this.outerShellMat
        );
        uprightShell.scale.set(1.35, 1, 0.72);
        uprightShell.position.set(fx, fy + 0.04, side * trackZ);
        g.add(uprightShell);

        // Streamlined A-arm shroud blister bridging inboard bulkhead toward kingpin
        const armSpan = Math.max(0.16, trackZ - 0.14);
        const armCover = new THREE.Mesh(
          new THREE.BoxGeometry(chord * 1.15, 0.036 * thickScale, armSpan),
          this.outerShellMat
        );
        armCover.position.set(fx, fy + 0.075, side * (0.14 + armSpan * 0.5));
        g.add(armCover);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(chord * 0.9, 0.008, armSpan * 0.85),
          this.accentTrimMat
        );
        trim.position.set(fx, fy + 0.095, side * (0.14 + armSpan * 0.5));
        g.add(trim);
      }
      return;
    }

    // 2-Wheeler: sculpted left & right aero fork leg shrouds aligned dead-on with headTop -> frontAxle
    const topAnchor = new THREE.Vector3(spec.headTop[0] + 0.025, spec.headTop[1] + 0.02, 0);
    const axleAnchor = new THREE.Vector3(spec.frontAxle[0], spec.frontAxle[1], 0);
    const forkVec = axleAnchor.clone().sub(topAnchor);
    const forkLen = forkVec.length();
    const forkDir = forkVec.clone().normalize();
    const forkQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      forkDir
    );
    const legZ = cfg.forkShell.legStanceHalfMm / 1000;

    // Aerodynamic teardrop-foil cross-section extruded along each fork blade!
    const foilShape = new THREE.Shape();
    const rx = chord * 0.52;
    const rz = 0.021 * thickScale;
    foilShape.moveTo(rx, 0);
    foilShape.quadraticCurveTo(rx * 0.45, rz, -rx * 0.5, rz * 0.72);
    foilShape.quadraticCurveTo(-rx, 0, -rx * 0.5, -rz * 0.72);
    foilShape.quadraticCurveTo(rx * 0.45, -rz, rx, 0);

    const upperLen = forkLen * 0.56;
    const lowerLen = forkLen * 0.42;

    const upperBladeGeo = new THREE.ExtrudeGeometry(foilShape, {
      depth: upperLen,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 14,
    });
    upperBladeGeo.rotateX(Math.PI / 2);

    const lowerGuardGeo = new THREE.ExtrudeGeometry(foilShape, {
      depth: lowerLen,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 12,
    });
    lowerGuardGeo.rotateX(Math.PI / 2);

    for (const side of [-1, 1] as const) {
      const targetG = side < 0 ? this.forkLeftShroud : this.forkRightShroud;
      const legGroup = new THREE.Group();
      legGroup.position.copy(topAnchor);
      legGroup.position.z = side * legZ;
      legGroup.quaternion.copy(forkQuat);

      // Upper beefy stanchion armor shroud
      const upperMesh = new THREE.Mesh(upperBladeGeo, this.outerShellMat);
      upperMesh.position.y = -0.02;
      legGroup.add(upperMesh);

      // Lower fork slider mud/rock armor guard sleeve
      const lowerMesh = new THREE.Mesh(lowerGuardGeo, this.outerShellMat);
      lowerMesh.scale.set(0.86, 1, 0.88);
      lowerMesh.position.y = -(upperLen + 0.025);
      legGroup.add(lowerMesh);

      // Molded wiper transition collar ring + orange aero edge accent
      const sealCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(rx * 0.62, rx * 0.58, 0.024, 16),
        this.aluShellMat
      );
      sealCollar.position.y = -(upperLen + 0.02);
      legGroup.add(sealCollar);

      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.008, upperLen * 0.78, 0.006),
        this.accentTrimMat
      );
      stripe.position.set(rx * 0.45, -upperLen * 0.52, side * (rz + 0.002));
      legGroup.add(stripe);

      targetG.add(legGroup);
    }

    // Matching Molded Fork Crown Aero Cowl & Fender Arch Bridge
    if (cfg.forkShell.hasCrownCowl) {
      const crownMid = topAnchor.clone().lerp(axleAnchor, 0.24);
      const cowl = new THREE.Mesh(
        new THREE.BoxGeometry(chord * 0.85, 0.095, legZ * 2.18),
        this.outerShellMat
      );
      cowl.position.copy(crownMid);
      cowl.quaternion.copy(forkQuat);
      this.forkCrownCowl.add(cowl);

      // Sculpted lower fork arch brace clearing the front tire crown cleanly
      const archPos = topAnchor.clone().lerp(axleAnchor, 0.52);
      const arch = new THREE.Mesh(
        new THREE.BoxGeometry(chord * 0.48, 0.026, legZ * 2.08),
        this.aluShellMat
      );
      arch.position.copy(archPos);
      arch.quaternion.copy(forkQuat);
      this.forkCrownCowl.add(arch);
    }
  }

  private computeArchetypeContour(
    id: Exclude<FrameShellPresetId, 'off'>,
    htTop: THREE.Vector2,
    htBot: THREE.Vector2,
    bb: THREE.Vector2,
    st: THREE.Vector2,
    ra: THREE.Vector2
  ): { outerPts: THREE.Vector2[]; holePts: THREE.Vector2[][] } {
    const midTop = htTop.clone().lerp(st, 0.5);
    const midDown = htBot.clone().lerp(bb, 0.5);

    if (id === 'scrambler_moto') {
      // Dedicated Scrambler beefy twin-cradle fairing tightly contouring main triangle & seat subframe (clears rear tire/crank cleanly!)
      const tankCrest = midTop.clone().add(new THREE.Vector2(0.06, 0.078));
      const bellyFront = midDown.clone().add(new THREE.Vector2(0.05, -0.048));
      const tailSub = new THREE.Vector2(ra.x + 0.06, st.y - 0.02);
      const rearCorner = new THREE.Vector2(bb.x - 0.16, bb.y + 0.04);
      const outerPts = [
        new THREE.Vector2(htTop.x + 0.04, htTop.y + 0.03),
        new THREE.Vector2(htBot.x + 0.042, htBot.y - 0.02),
        bellyFront,
        new THREE.Vector2(bb.x + 0.035, bb.y - 0.032),
        rearCorner,
        new THREE.Vector2(ra.x + 0.06, st.y - 0.14),
        tailSub,
        new THREE.Vector2(st.x - 0.03, st.y + 0.032),
        tankCrest,
      ];
      const frontHole = this.insetQuad(htTop, htBot, bb, st, 0.34);
      return { outerPts, holePts: [frontHole] };
    }

    if (id === 'cruiser_swept') {
      // Sweeping muscular cruiser teardrop-shoulder shell keeping the mid-drive BB cradle open & clear
      const dip = bb.clone().lerp(htBot, 0.42).add(new THREE.Vector2(0.03, -0.024));
      const tankArch = midTop.clone().add(new THREE.Vector2(0.08, 0.092));
      const outerPts = [
        new THREE.Vector2(htTop.x + 0.042, htTop.y + 0.032),
        new THREE.Vector2(htBot.x + 0.044, htBot.y - 0.022),
        new THREE.Vector2(dip.x + 0.036, dip.y - 0.048),
        new THREE.Vector2(bb.x + 0.046, bb.y - 0.044),
        new THREE.Vector2(ra.x - 0.03, ra.y - 0.026),
        new THREE.Vector2(ra.x - 0.024, ra.y + 0.03),
        new THREE.Vector2(st.x - 0.034, st.y + 0.03),
        tankArch,
      ];
      const frontHole = this.insetQuad(htTop, htBot, bb, st, 0.28);
      const rearHole = this.insetTriangle(st, bb, ra, 0.34);
      return { outerPts, holePts: [frontHole, rearHole] };
    }

    if (id === 'cargo_spine') {
      const cargoNoseBot = new THREE.Vector2(htBot.x + 0.16, bb.y - 0.042);
      const cargoNoseTop = new THREE.Vector2(htBot.x + 0.16, bb.y + 0.072);
      const outerPts = [
        new THREE.Vector2(htTop.x + 0.038, htTop.y + 0.026),
        new THREE.Vector2(htBot.x + 0.04, htBot.y - 0.015),
        cargoNoseTop,
        cargoNoseBot,
        new THREE.Vector2(bb.x + 0.035, bb.y - 0.048),
        new THREE.Vector2(ra.x - 0.028, ra.y - 0.026),
        new THREE.Vector2(ra.x - 0.022, ra.y + 0.03),
        new THREE.Vector2(st.x - 0.03, st.y + 0.028),
        new THREE.Vector2(midTop.x, midTop.y + 0.038),
      ];
      const frontHole = this.insetQuad(htTop, htBot, bb, st, 0.34);
      const rearHole = this.insetTriangle(st, bb, ra, 0.34);
      return { outerPts, holePts: [frontHole, rearHole] };
    }

    if (id === 'trike_keel') {
      const noseTop = new THREE.Vector2(htTop.x + 0.1, Math.min(htTop.y, bb.y + 0.26));
      const noseBot = new THREE.Vector2(htBot.x + 0.11, bb.y - 0.038);
      const outerPts = [
        noseTop,
        noseBot,
        new THREE.Vector2(bb.x + 0.038, bb.y - 0.042),
        new THREE.Vector2(ra.x - 0.028, ra.y - 0.024),
        new THREE.Vector2(ra.x - 0.022, ra.y + 0.03),
        new THREE.Vector2(st.x - 0.028, st.y + 0.03),
        new THREE.Vector2(midTop.x, Math.min(midTop.y + 0.024, st.y + 0.045)),
      ];
      const rearHole = this.insetTriangle(st, bb, ra, 0.35);
      return { outerPts, holePts: [rearHole] };
    }

    // hubless_mono: Angular perimeter shell with large open center cutout for the Hollow Cargo Core!
    const crest = midTop.clone().add(new THREE.Vector2(0.06, 0.09));
    const chin = midDown.clone().add(new THREE.Vector2(0.08, -0.055));
    const outerPts = [
      new THREE.Vector2(htTop.x + 0.045, htTop.y + 0.035),
      new THREE.Vector2(htBot.x + 0.05, htBot.y - 0.025),
      chin,
      new THREE.Vector2(bb.x + 0.045, bb.y - 0.048),
      new THREE.Vector2(ra.x - 0.02, ra.y + 0.04),
      new THREE.Vector2(st.x - 0.06, st.y + 0.042),
      crest,
    ];
    const hollowCargoWindow = this.insetQuad(htTop, htBot, bb, st, 0.25);
    return { outerPts, holePts: [hollowCargoWindow] };
  }

  private insetQuad(
    a: THREE.Vector2,
    b: THREE.Vector2,
    c: THREE.Vector2,
    d: THREE.Vector2,
    t: number
  ): THREE.Vector2[] {
    const center = new THREE.Vector2(
      (a.x + b.x + c.x + d.x) * 0.25,
      (a.y + b.y + c.y + d.y) * 0.25
    );
    return [a, b, c, d].map((p) => p.clone().lerp(center, t));
  }

  private insetTriangle(
    a: THREE.Vector2,
    b: THREE.Vector2,
    c: THREE.Vector2,
    t: number
  ): THREE.Vector2[] {
    const center = new THREE.Vector2(
      (a.x + b.x + c.x) * (1 / 3),
      (a.y + b.y + c.y) * (1 / 3)
    );
    return [a, b, c].map((p) => p.clone().lerp(center, t));
  }

  private buildHardwareShells(
    spec: BikeFrameGeometrySpec,
    cfg: (typeof FRAME_SHELL_PRESETS)[Exclude<FrameShellPresetId, 'off'>]
  ): void {
    const htTop = new THREE.Vector3(spec.headTop[0], spec.headTop[1], 0);
    const htBot = new THREE.Vector3(spec.headBot[0], spec.headBot[1], 0);
    const bb = new THREE.Vector3(spec.bbDatum[0], spec.bbDatum[1], 0);
    const st = new THREE.Vector3(spec.seatTop[0], spec.seatTop[1], 0);
    const ra = new THREE.Vector3(spec.rearAxle[0], spec.rearAxle[1], 0);

    const htVec = htTop.clone().sub(htBot);
    const htLen = Math.max(0.11, htVec.length() + 0.025);
    const htMid = htTop.clone().add(htBot).multiplyScalar(0.5);
    const htQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      htVec.clone().normalize()
    );
    const topR = cfg.hardwareShells.headtube === 'moto_triple' ? 0.034 : 0.027;
    const botR =
      cfg.hardwareShells.headtube === 'straight_ec44'
        ? 0.027
        : cfg.hardwareShells.headtube === 'moto_triple'
          ? 0.034
          : 0.032;

    const htShell = new THREE.Group();
    htShell.position.copy(htMid);
    htShell.quaternion.copy(htQuat);
    htShell.name = 'hw_headtube_shell';
    const htBody = new THREE.Mesh(
      new THREE.CylinderGeometry(topR, botR, htLen, 20, 1, true),
      this.aluShellMat
    );
    const htCupTop = new THREE.Mesh(
      new THREE.TorusGeometry(topR + 0.002, 0.0045, 8, 20),
      this.brassShellMat
    );
    htCupTop.rotation.x = Math.PI / 2;
    htCupTop.position.y = htLen / 2 - 0.005;
    const htCupBot = new THREE.Mesh(
      new THREE.TorusGeometry(botR + 0.002, 0.005, 8, 20),
      this.brassShellMat
    );
    htCupBot.rotation.x = Math.PI / 2;
    htCupBot.position.y = -htLen / 2 + 0.005;
    htShell.add(htBody, htCupTop, htCupBot);
    this.hardwareGroup.add(htShell);

    if (cfg.hardwareShells.bbOrSpine === 'direct_drive_spine') {
      const spineGroup = new THREE.Group();
      spineGroup.position.copy(bb);
      spineGroup.name = 'hw_direct_drive_spine_shell';
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.072, 0.092),
        this.aluShellMat
      );
      const chillPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.125, 0.01, 0.102),
        this.brassShellMat
      );
      chillPlate.position.y = -0.036;
      spineGroup.add(box, chillPlate);
      this.hardwareGroup.add(spineGroup);
    } else {
      const bbW = cfg.hardwareShells.bbOrSpine === 't47_86' ? 0.088 : 0.072;
      const bbR =
        cfg.hardwareShells.bbOrSpine === 't47_86' || cfg.hardwareShells.bbOrSpine === 'pf30'
          ? 0.027
          : 0.022;
      const bbShell = new THREE.Mesh(
        new THREE.CylinderGeometry(bbR, bbR, bbW, 20),
        this.brassShellMat
      );
      bbShell.rotation.x = Math.PI / 2;
      bbShell.position.copy(bb);
      bbShell.name = 'hw_bb_shell';
      this.hardwareGroup.add(bbShell);
    }

    const seatDir = st.clone().sub(bb).normalize();
    const seatQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      seatDir
    );
    const seatCluster = new THREE.Group();
    seatCluster.position.copy(st);
    seatCluster.quaternion.copy(seatQuat);
    seatCluster.name = 'hw_seat_cluster_shell';
    const seatR = (cfg.hardwareShells.seatClusterOdMm / 1000) * 0.5 + 0.004;
    const seatSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(seatR, seatR + 0.002, 0.072, 18),
      this.aluShellMat
    );
    const pinchEar = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.02, 0.016),
      this.brassShellMat
    );
    pinchEar.position.set(-seatR - 0.005, 0.022, 0);
    seatCluster.add(seatSleeve, pinchEar);
    this.hardwareGroup.add(seatCluster);

    const dropOffsetZ = 0.076;
    for (const side of [-1, 1]) {
      const dropGroup = new THREE.Group();
      dropGroup.position.set(ra.x, ra.y, side * dropOffsetZ);
      dropGroup.name = side > 0 ? 'hw_dropout_shell_left' : 'hw_dropout_shell_right';
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.056, 0.052, 0.012),
        this.steelDropoutMat
      );
      const axleCollar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.016, 16),
        this.brassShellMat
      );
      axleCollar.rotation.x = Math.PI / 2;
      dropGroup.add(plate, axleCollar);
      this.hardwareGroup.add(dropGroup);
    }
  }

  public dispose(): void {
    this.clearGroup(this.leftShellGroup);
    this.clearGroup(this.rightShellGroup);
    this.clearGroup(this.forkLeftShroud);
    this.clearGroup(this.forkRightShroud);
    this.clearGroup(this.forkCrownCowl);
    this.clearGroup(this.hardwareGroup);
    this.outerShellMat.dispose();
    this.accentTrimMat.dispose();
    this.innerRibMat.dispose();
    this.joggleBondMat.dispose();
    this.aluShellMat.dispose();
    this.brassShellMat.dispose();
    this.steelDropoutMat.dispose();
    this.seamLineMat.dispose();
  }
}
