import * as THREE from 'three';
import type { BikeFrameGeometrySpec } from '../logic/frameGeometry';
import {
  FRAME_SHELL_PRESETS,
  SHELL_MATERIAL_FINISHES,
  SHELL_THICKNESS_SCALE,
  type FrameShellPresetId,
  type FrameShellPresetSpec,
  type ShellMaterialFinishId,
} from '../logic/frameShellPresets';
import type { ShellThicknessMode } from '../types/studio';
import type { Vec3Tuple } from './geometryHelpers';
import { buildRecumbentModelYShellOverlay } from './recumbentModelYShellOverlay';

export type ExtendedFrameShellPresetId = FrameShellPresetId;

export interface FrameShellRebuildOptions {
  twoSeaterMode?: boolean;
  accentHex?: string;
  frameHex?: string;
}

/**
 * Interactive 3D Pre-Made Frame & Fork Shells Rig for Sparky v3.
 *
 * Renders framebuilder-grade monocoque clamshells + matching sculpted front fork shrouds
 * across all shared vehicle families (including new `aero_beam_mono` + `bayonet_aero` fork
 * shroud, E-glass galvanic isolation scarf rings, X-Ray internal cable tunnels, EPDM battery
 * bay seal lips, and ESC chill-plate cooling louvers), and delegates `rtrike_08` & `model_y_14`
 * directly to `buildRecumbentModelYShellOverlay()`.
 *
 * All meshes live outside bikeRoot (`isNonSolidHelper = true`) so collision-drag physics remain crisp,
 * and `forkShellGroup` steers live in sync with the active bike's front fork steering axis.
 */
export class FrameShellRig {
  public readonly group = new THREE.Group();
  public readonly leftShellGroup = new THREE.Group();
  public readonly rightShellGroup = new THREE.Group();
  public readonly forkShellGroup = new THREE.Group();
  public readonly hardwareGroup = new THREE.Group();
  public readonly recumbentDelegatedGroup = new THREE.Group();

  private forkLeftShroud = new THREE.Group();
  private forkRightShroud = new THREE.Group();
  private forkCrownCowl = new THREE.Group();

  private preset: ExtendedFrameShellPresetId = 'off';
  private finish: ShellMaterialFinishId = 'carbon_3k';
  private thicknessMode: ShellThicknessMode = 'thick';
  private splitRatio = 0.0;
  private showHardware = true;
  private showForks = true;
  private twoSeaterMode = false;
  private accentHex: string | undefined = undefined;
  private frameHex: string | undefined = undefined;
  private delegatedModelId: 'rtrike_08' | 'model_y_14' | null = null;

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
  private eglassVeilMat: THREE.MeshStandardMaterial;
  private cableTunnelMat: THREE.MeshStandardMaterial;
  private hvTunnelMat: THREE.MeshStandardMaterial;
  private epdmSealMat: THREE.MeshStandardMaterial;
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
      metalness: 0.3,
      roughness: 0.38,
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
    // 0.15 mm E-glass galvanic isolation veil (translucent amber-green barrier ring)
    this.eglassVeilMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0x854d0e,
      emissiveIntensity: 0.22,
      roughness: 0.32,
      metalness: 0.05,
      transparent: true,
      opacity: 0.85,
    });
    // Internal PTFE hydraulic/shift cable conduit tunnel
    this.cableTunnelMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0369a1,
      emissiveIntensity: 0.28,
      roughness: 0.35,
      metalness: 0.12,
    });
    // Internal shielded HV battery/ESC conduit tunnel
    this.hvTunnelMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0x9a3412,
      emissiveIntensity: 0.32,
      roughness: 0.38,
      metalness: 0.12,
    });
    // Waterproof EPDM D-profile battery bay gasket lip
    this.epdmSealMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.92,
      metalness: 0.04,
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
      this.hardwareGroup,
      this.recumbentDelegatedGroup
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

  public setPreset(preset: ExtendedFrameShellPresetId): void {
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

    if (this.delegatedModelId) {
      this.rebuildDelegatedRecumbentOverlay();
    }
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
    if (this.delegatedModelId) {
      this.rebuildDelegatedRecumbentOverlay();
    } else {
      this.applyVisibilityAndSplit();
    }
  }

  public setShowHardware(show: boolean): void {
    this.showHardware = show;
    this.applyVisibilityAndSplit();
  }

  public setShowForks(show: boolean): void {
    this.showForks = show;
    this.applyVisibilityAndSplit();
  }

  public setTwoSeaterMode(on: boolean): void {
    if (this.twoSeaterMode === on) return;
    this.twoSeaterMode = on;
    if (this.delegatedModelId) {
      this.rebuildDelegatedRecumbentOverlay();
    }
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

    if (this.delegatedModelId) {
      this.recumbentDelegatedGroup.visible = true;
      this.leftShellGroup.visible = false;
      this.rightShellGroup.visible = false;
      this.forkShellGroup.visible = false;
      this.hardwareGroup.visible = false;
      return;
    }

    this.recumbentDelegatedGroup.visible = false;
    const isHardwareOnly = this.preset === 'hardware_shell_kit';
    this.leftShellGroup.visible = !isHardwareOnly;
    this.rightShellGroup.visible = !isHardwareOnly;
    this.forkShellGroup.visible = !isHardwareOnly && this.showForks;
    this.hardwareGroup.visible = isHardwareOnly || this.showHardware;

    const sep = this.splitRatio * 0.22;
    this.leftShellGroup.position.set(0, 0, -sep);
    this.rightShellGroup.position.set(0, 0, sep);

    const forkSep = this.splitRatio * 0.095;
    this.forkLeftShroud.position.set(0, 0, -forkSep);
    this.forkRightShroud.position.set(0, 0, forkSep);
    this.forkCrownCowl.position.set(this.splitRatio * 0.055, this.splitRatio * 0.03, 0);
  }

  private rebuildDelegatedRecumbentOverlay(): void {
    if (!this.delegatedModelId) return;
    this.clearGroup(this.recumbentDelegatedGroup);
    const overlay = buildRecumbentModelYShellOverlay({
      modelId: this.delegatedModelId,
      twoSeaterMode: this.twoSeaterMode,
      splitOpenRatio: this.splitRatio,
      xrayOn: this.finish === 'translucent_inspect',
      accentHex: this.accentHex,
      frameHex: this.frameHex,
    });
    this.tagNonSolid(overlay);
    this.recumbentDelegatedGroup.add(overlay);
  }

  public rebuildForSpec(
    spec: BikeFrameGeometrySpec,
    preset: ExtendedFrameShellPresetId,
    steerAxis?: Vec3Tuple,
    steerPivot?: Vec3Tuple,
    options?: FrameShellRebuildOptions
  ): void {
    this.lastSpec = spec;
    // Automatically elevate road_aero_13 monocoque shells to aero_beam_mono when enabled
    this.preset =
      spec.modelId === 'road_aero_13' && preset !== 'off' && preset !== 'hardware_shell_kit'
        ? 'aero_beam_mono'
        : preset;
    if (steerAxis) this.steerAxis.set(steerAxis[0], steerAxis[1], steerAxis[2]).normalize();
    if (steerPivot) this.steerPivot.set(steerPivot[0], steerPivot[1], steerPivot[2]);
    if (options?.twoSeaterMode !== undefined) this.twoSeaterMode = options.twoSeaterMode;
    if (options?.accentHex !== undefined) this.accentHex = options.accentHex;
    if (options?.frameHex !== undefined) this.frameHex = options.frameHex;

    this.clearGroup(this.leftShellGroup);
    this.clearGroup(this.rightShellGroup);
    this.clearGroup(this.forkLeftShroud);
    this.clearGroup(this.forkRightShroud);
    this.clearGroup(this.forkCrownCowl);
    this.clearGroup(this.hardwareGroup);
    this.clearGroup(this.recumbentDelegatedGroup);

    if (this.preset === 'off') {
      this.delegatedModelId = null;
      this.group.visible = false;
      return;
    }

    // Delegate Recumbent (rtrike_08) & Model Y Aeromobile (model_y_14) to shared 1P/2P overlay!
    if (spec.modelId === 'rtrike_08' || spec.modelId === 'model_y_14') {
      this.delegatedModelId = spec.modelId;
      this.rebuildDelegatedRecumbentOverlay();
      this.applyVisibilityAndSplit();
      return;
    }

    this.delegatedModelId = null;
    const cfg = FRAME_SHELL_PRESETS[this.preset];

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
    cfg: FrameShellPresetSpec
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

    const thickScale =
      cfg.id === 'aero_beam_mono' ? 1.0 : SHELL_THICKNESS_SCALE[this.thicknessMode];
    const halfW = (cfg.halfWidthMm / 1000) * thickScale;
    const shellDepth = Math.max(0.022, halfW * 0.88);
    const bevelT =
      cfg.id === 'aero_beam_mono' ? 0.005 : this.thicknessMode === 'thick' ? 0.014 : 0.008;
    const bevelS =
      cfg.id === 'aero_beam_mono' ? 0.004 : this.thicknessMode === 'thick' ? 0.012 : 0.007;

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: shellDepth,
      bevelEnabled: true,
      bevelThickness: bevelT,
      bevelSize: bevelS,
      bevelSegments: 4,
      curveSegments: 16,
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

    const isElectricShell =
      cfg.id === 'scrambler_moto' ||
      cfg.id === 'cruiser_swept' ||
      cfg.id === 'cargo_spine' ||
      cfg.id === 'hubless_mono';

    // Archetype-specific exterior sculpted features, orange bento pod, EPDM battery lips & ESC cooling vents
    const midTop = htTop.clone().lerp(st, 0.45);
    const ribLen = Math.max(0.22, htTop.distanceTo(st) * 0.54);
    const ribAngle = Math.atan2(htTop.y - st.y, htTop.x - st.x);

    for (const side of [-1, 1] as const) {
      const targetG = side < 0 ? this.leftShellGroup : this.rightShellGroup;
      const outerZ = side * (shellDepth + bevelT + 0.002);

      if (cfg.id === 'aero_beam_mono') {
        // Signature matte-orange top aero bento pod cheeks integrated atop horizontal beam
        const bentoSide = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.068, 0.005),
          this.accentTrimMat
        );
        bentoSide.position.set(0.04, 0.745, outerZ);
        bentoSide.rotation.z = -0.15;
        targetG.add(bentoSide);

        // Rear seat-tower tool-bay flush seam trim
        const towerHatch = new THREE.Mesh(
          new THREE.BoxGeometry(0.012, 0.165, 0.006),
          this.innerRibMat
        );
        towerHatch.position.set(st.x - 0.1, 0.71, outerZ * 0.92);
        targetG.add(towerHatch);
      } else {
        const shoulderRib = new THREE.Mesh(
          new THREE.BoxGeometry(ribLen, 0.016, 0.008),
          this.accentTrimMat
        );
        shoulderRib.position.set(midTop.x, midTop.y + 0.012, outerZ);
        shoulderRib.rotation.z = ribAngle;
        targetG.add(shoulderRib);
      }

      if (cfg.id === 'scrambler_moto') {
        const tankBlister = new THREE.Mesh(
          new THREE.BoxGeometry(0.28, 0.095, 0.018),
          this.outerShellMat
        );
        tankBlister.position.set(htTop.x - 0.2, htTop.y - 0.05, side * (shellDepth + bevelT * 0.55));
        tankBlister.rotation.z = 0.1;
        targetG.add(tankBlister);

        const plateShield = new THREE.Mesh(
          new THREE.BoxGeometry(0.21, 0.125, 0.012),
          this.aluShellMat
        );
        plateShield.position.set(st.x - 0.14, st.y - 0.07, side * (shellDepth + bevelT * 0.45));
        plateShield.rotation.z = -0.14;
        targetG.add(plateShield);
      }

      // ESC Heat-Dissipation NACA Cooling Louvers + Waterproof EPDM Battery Bay Seal Lip on Electric Shells
      if (isElectricShell) {
        const ventAnchor = htBot.clone().lerp(bb, 0.52);
        for (let i = 0; i < 3; i++) {
          const louver = new THREE.Mesh(
            new THREE.BoxGeometry(0.014, 0.044, 0.007),
            this.epdmSealMat
          );
          louver.position.set(ventAnchor.x - 0.03 + i * 0.028, ventAnchor.y + 0.02, outerZ);
          louver.rotation.z = -0.35;
          targetG.add(louver);
        }

        // Waterproof EPDM battery bay perimeter seal lip (visible in split & X-Ray modes)
        const bayCenter = htBot.clone().lerp(st, 0.48);
        const epdmLip = new THREE.Mesh(
          new THREE.TorusGeometry(0.088, 0.0055, 6, 20),
          this.epdmSealMat
        );
        epdmLip.scale.set(1.5, 0.72, 1);
        epdmLip.position.set(bayCenter.x, bayCenter.y - 0.1, side * 0.011);
        targetG.add(epdmLip);
      }
    }

    // Internal PTFE Cable / Hydraulic Hose & HV Phase-Wire Routing Tunnels (visible in X-Ray & exploded split!)
    const cablePts =
      cfg.id === 'aero_beam_mono'
        ? [
            new THREE.Vector3(htTop.x, htTop.y - 0.04, -shellDepth * 0.42),
            new THREE.Vector3((htTop.x + st.x) * 0.5, 0.655, -shellDepth * 0.42),
            new THREE.Vector3(st.x + 0.02, 0.64, -shellDepth * 0.42),
            new THREE.Vector3(bb.x, bb.y + 0.02, -shellDepth * 0.42),
            new THREE.Vector3(ra.x + 0.04, ra.y, -shellDepth * 0.38),
          ]
        : [
            new THREE.Vector3(htTop.x, htTop.y - 0.03, -shellDepth * 0.48),
            new THREE.Vector3(htBot.x - 0.04, htBot.y - 0.06, -shellDepth * 0.48),
            new THREE.Vector3(bb.x + 0.04, bb.y + 0.04, -shellDepth * 0.48),
            new THREE.Vector3(ra.x + 0.04, ra.y + 0.02, -shellDepth * 0.42),
          ];
    const cableCurve = new THREE.CatmullRomCurve3(cablePts);
    this.leftShellGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 28, 0.0055, 8, false), this.cableTunnelMat)
    );

    if (isElectricShell) {
      const hvPts = [
        new THREE.Vector3(htBot.x - 0.06, htBot.y - 0.08, shellDepth * 0.46),
        new THREE.Vector3(bb.x + 0.02, bb.y + 0.02, shellDepth * 0.46),
        new THREE.Vector3(ra.x + 0.05, ra.y, shellDepth * 0.4),
      ];
      this.rightShellGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hvPts), 22, 0.007, 8, false),
          this.hvTunnelMat
        )
      );
    }

    // Stepped internal joggle epoxy bondline perimeter rim on Left half
    const jogglePts3D = [...outerPts, outerPts[0]].map((p) => new THREE.Vector3(p.x, p.y, 0.003));
    this.leftShellGroup.add(
      new THREE.Line(new THREE.BufferGeometry().setFromPoints(jogglePts3D), this.seamLineMat)
    );

    const lipTubeCurve = new THREE.CatmullRomCurve3(
      outerPts.map((p) => new THREE.Vector3(p.x, p.y, 0.001)),
      true
    );
    this.leftShellGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(lipTubeCurve, 48, 0.0035, 6, true), this.joggleBondMat)
    );

    // Internal transverse stiffening bulkhead ribs inside BOTH hollow halves
    const ribAnchors =
      cfg.id === 'aero_beam_mono'
        ? [
            new THREE.Vector2(0.18, 0.655),
            new THREE.Vector2(-0.04, 0.655),
            new THREE.Vector2(-0.18, 0.66),
            new THREE.Vector2(-0.14, 0.44),
          ]
        : [
            htBot.clone().lerp(bb, 0.35),
            htBot.clone().lerp(bb, 0.7),
            bb.clone().lerp(st, 0.48),
            bb.clone().lerp(ra, 0.45),
          ];
    for (const anchor of ribAnchors) {
      const ribGeoL = new THREE.BoxGeometry(0.007, 0.052, shellDepth * 0.66);
      const ribL = new THREE.Mesh(ribGeoL, this.innerRibMat);
      ribL.position.set(anchor.x, anchor.y, -(0.008 + shellDepth * 0.3));
      this.leftShellGroup.add(ribL);

      const ribR = new THREE.Mesh(ribGeoL.clone(), this.innerRibMat);
      ribR.position.set(anchor.x, anchor.y, 0.008 + shellDepth * 0.3);
      this.rightShellGroup.add(ribR);
    }
  }

  private buildForkShells(
    spec: BikeFrameGeometrySpec,
    cfg: FrameShellPresetSpec
  ): void {
    const isBayonet = cfg.forkShell.style === 'bayonet_aero';
    const thickScale = isBayonet ? 1.0 : SHELL_THICKNESS_SCALE[this.thicknessMode];
    const chord = (cfg.forkShell.shroudChordMm / 1000) * thickScale;

    if (spec.frontTrackHalfM) {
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

    const topAnchor = isBayonet
      ? new THREE.Vector3(spec.headBot[0] + 0.005, spec.headBot[1] + 0.01, 0)
      : new THREE.Vector3(spec.headTop[0] + 0.025, spec.headTop[1] + 0.02, 0);
    const axleAnchor = new THREE.Vector3(spec.frontAxle[0], spec.frontAxle[1], 0);
    const forkVec = axleAnchor.clone().sub(topAnchor);
    const forkLen = forkVec.length();
    const forkDir = forkVec.clone().normalize();
    const forkQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, -1, 0),
      forkDir
    );
    const legZ = cfg.forkShell.legStanceHalfMm / 1000;

    // Aerodynamic NACA teardrop-foil cross-section extruded along each fork blade
    const foilShape = new THREE.Shape();
    const rx = chord * 0.52;
    const rz = (isBayonet ? 0.012 : 0.021) * thickScale;
    foilShape.moveTo(rx, 0);
    foilShape.quadraticCurveTo(rx * 0.45, rz, -rx * 0.5, rz * 0.72);
    foilShape.quadraticCurveTo(-rx, 0, -rx * 0.5, -rz * 0.72);
    foilShape.quadraticCurveTo(rx * 0.45, -rz, rx, 0);

    if (isBayonet) {
      // Single-piece deep bladed carbon aero fork legs + seamless nose-hinge bayonet fairing!
      const bladeGeo = new THREE.ExtrudeGeometry(foilShape, {
        depth: forkLen,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.003,
        bevelSegments: 2,
        curveSegments: 16,
      });
      bladeGeo.rotateX(Math.PI / 2);

      for (const side of [-1, 1] as const) {
        const targetG = side < 0 ? this.forkLeftShroud : this.forkRightShroud;
        const legGroup = new THREE.Group();
        legGroup.position.copy(topAnchor);
        legGroup.position.z = side * legZ;
        legGroup.quaternion.copy(forkQuat);

        legGroup.add(new THREE.Mesh(bladeGeo, this.outerShellMat));

        const stripe = new THREE.Mesh(
          new THREE.BoxGeometry(0.006, forkLen * 0.72, 0.004),
          this.accentTrimMat
        );
        stripe.position.set(rx * 0.45, -forkLen * 0.45, side * (rz + 0.0015));
        legGroup.add(stripe);

        targetG.add(legGroup);
      }

      // Flush bayonet nose-hinge cowl blending headtube directly into fork crown
      const bayonetNose = new THREE.Mesh(
        new THREE.BoxGeometry(chord * 0.92, 0.11, legZ * 1.95),
        this.outerShellMat
      );
      bayonetNose.position.set(
        (spec.headTop[0] + spec.headBot[0]) * 0.5 + 0.02,
        (spec.headTop[1] + spec.headBot[1]) * 0.5,
        0
      );
      bayonetNose.quaternion.copy(forkQuat);
      this.forkCrownCowl.add(bayonetNose);
      return;
    }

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

      const upperMesh = new THREE.Mesh(upperBladeGeo, this.outerShellMat);
      upperMesh.position.y = -0.02;
      legGroup.add(upperMesh);

      const lowerMesh = new THREE.Mesh(lowerGuardGeo, this.outerShellMat);
      lowerMesh.scale.set(0.86, 1, 0.88);
      lowerMesh.position.y = -(upperLen + 0.025);
      legGroup.add(lowerMesh);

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

    if (cfg.forkShell.hasCrownCowl) {
      const crownMid = topAnchor.clone().lerp(axleAnchor, 0.24);
      const cowl = new THREE.Mesh(
        new THREE.BoxGeometry(chord * 0.85, 0.095, legZ * 2.18),
        this.outerShellMat
      );
      cowl.position.copy(crownMid);
      cowl.quaternion.copy(forkQuat);
      this.forkCrownCowl.add(cowl);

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
    id: Exclude<ExtendedFrameShellPresetId, 'off'>,
    htTop: THREE.Vector2,
    htBot: THREE.Vector2,
    bb: THREE.Vector2,
    st: THREE.Vector2,
    ra: THREE.Vector2
  ): { outerPts: THREE.Vector2[]; holePts: THREE.Vector2[][] } {
    const midTop = htTop.clone().lerp(st, 0.5);
    const midDown = htBot.clone().lerp(bb, 0.5);

    if (id === 'aero_beam_mono') {
      // Pure cantilevered Z-monocoque Aero Beam (zero downtube, zero seatstays, curved rear disc hugger!)
      const outerPts = [
        new THREE.Vector2(htTop.x + 0.026, htTop.y + 0.012),
        new THREE.Vector2(htBot.x + 0.028, htBot.y - 0.008),
        new THREE.Vector2(0.255, 0.61),
        new THREE.Vector2(-0.155, 0.61),
        new THREE.Vector2(bb.x + 0.036, bb.y - 0.032),
        new THREE.Vector2(ra.x - 0.02, ra.y - 0.022),
        new THREE.Vector2(ra.x - 0.015, ra.y + 0.022),
        // Curved rear 700c disc hugger arc (R = 0.363 m centered at rearAxle)
        new THREE.Vector2(-0.145, 0.36),
        new THREE.Vector2(-0.195, 0.525),
        new THREE.Vector2(-0.318, 0.65),
        new THREE.Vector2(-0.318, 0.805),
        new THREE.Vector2(st.x, st.y + 0.006),
        new THREE.Vector2(-0.184, 0.806),
        new THREE.Vector2(0.28, 0.72),
      ];
      return { outerPts, holePts: [] };
    }

    if (id === 'scrambler_moto') {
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
    cfg: FrameShellPresetSpec
  ): void {
    const htTop = new THREE.Vector3(spec.headTop[0], spec.headTop[1], 0);
    const htBot = new THREE.Vector3(spec.headBot[0], spec.headBot[1], 0);
    const bb = new THREE.Vector3(spec.bbDatum[0], spec.bbDatum[1], 0);
    const st = new THREE.Vector3(spec.seatTop[0], spec.seatTop[1], 0);
    const ra = new THREE.Vector3(spec.rearAxle[0], spec.rearAxle[1], 0);

    // 1. Headtube 18° Tapered Scarf Sleeve + 0.15 mm E-Glass Galvanic Isolation Rings
    const htVec = htTop.clone().sub(htBot);
    const htLen = Math.max(0.095, htVec.length() + 0.02);
    const htMid = htTop.clone().add(htBot).multiplyScalar(0.5);
    const htQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      htVec.clone().normalize()
    );
    const topR = cfg.hardwareShells.headtube === 'moto_triple' ? 0.034 : 0.026;
    const botR =
      cfg.hardwareShells.headtube === 'straight_ec44'
        ? 0.026
        : cfg.hardwareShells.headtube === 'moto_triple'
          ? 0.034
          : 0.031;

    const htShell = new THREE.Group();
    htShell.position.copy(htMid);
    htShell.quaternion.copy(htQuat);
    htShell.name = 'hw_headtube_shell';
    const htBody = new THREE.Mesh(
      new THREE.CylinderGeometry(topR, botR, htLen, 20, 1, true),
      this.aluShellMat
    );
    // Upper & lower E-glass galvanic isolation veil rings between 6061 alloy & CFRP
    const eglassTop = new THREE.Mesh(
      new THREE.CylinderGeometry(topR + 0.0028, topR + 0.0042, 0.016, 20),
      this.eglassVeilMat
    );
    eglassTop.position.y = htLen * 0.28;
    const eglassBot = new THREE.Mesh(
      new THREE.CylinderGeometry(botR + 0.0042, botR + 0.0028, 0.016, 20),
      this.eglassVeilMat
    );
    eglassBot.position.y = -htLen * 0.28;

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
    htShell.add(htBody, eglassTop, eglassBot, htCupTop, htCupBot);
    this.hardwareGroup.add(htShell);

    // 2. BB Scarf Shell (w/ E-glass isolation rings & Tandem Twin-BB) OR Direct-Drive ESC Chill-Plate
    if (cfg.hardwareShells.bbOrSpine === 'direct_drive_spine') {
      const spineGroup = new THREE.Group();
      spineGroup.position.copy(bb);
      spineGroup.name = 'hw_direct_drive_spine_shell';
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.072, 0.092), this.aluShellMat);
      const chillPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.132, 0.01, 0.102),
        this.brassShellMat
      );
      chillPlate.position.y = -0.036;
      const veilWrap = new THREE.Mesh(
        new THREE.BoxGeometry(0.114, 0.074, 0.095),
        this.eglassVeilMat
      );
      spineGroup.add(box, chillPlate, veilWrap);
      this.hardwareGroup.add(spineGroup);
    } else {
      const bbW = cfg.hardwareShells.bbOrSpine === 't47_86' ? 0.088 : 0.072;
      const bbR =
        cfg.hardwareShells.bbOrSpine === 't47_86' || cfg.hardwareShells.bbOrSpine === 'pf30'
          ? 0.027
          : 0.022;
      const bbGroup = new THREE.Group();
      bbGroup.position.copy(bb);
      bbGroup.name = 'hw_bb_shell';
      const bbShell = new THREE.Mesh(
        new THREE.CylinderGeometry(bbR, bbR, bbW, 20),
        this.brassShellMat
      );
      bbShell.rotation.x = Math.PI / 2;
      const bbVeil = new THREE.Mesh(
        new THREE.CylinderGeometry(bbR + 0.002, bbR + 0.002, bbW * 0.72, 20),
        this.eglassVeilMat
      );
      bbVeil.rotation.x = Math.PI / 2;
      bbGroup.add(bbShell, bbVeil);
      this.hardwareGroup.add(bbGroup);

      if (spec.modelId === 'tandem_12') {
        const stokerBb = new THREE.Mesh(
          new THREE.CylinderGeometry(0.022, 0.022, 0.072, 20),
          this.brassShellMat
        );
        stokerBb.rotation.x = Math.PI / 2;
        stokerBb.position.set(-0.485, 0.29, 0);
        this.hardwareGroup.add(stokerBb);
      }
    }

    // 3. Seatpost Cluster Scarf Shell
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
    const seatVeil = new THREE.Mesh(
      new THREE.CylinderGeometry(seatR + 0.0028, seatR + 0.0038, 0.028, 18),
      this.eglassVeilMat
    );
    seatVeil.position.y = -0.018;
    const pinchEar = new THREE.Mesh(
      new THREE.BoxGeometry(0.016, 0.02, 0.016),
      this.brassShellMat
    );
    pinchEar.position.set(-seatR - 0.005, 0.022, 0);
    seatCluster.add(seatSleeve, seatVeil, pinchEar);
    this.hardwareGroup.add(seatCluster);

    // 4. Hardened Chromoly / Alloy Rear Dropout Shells + Scarf Bonding Tongues
    const dropOffsetZ = spec.modelId === 'road_aero_13' || spec.modelId === 'tandem_12' ? 0.066 : 0.076;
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
    this.clearGroup(this.recumbentDelegatedGroup);
    this.outerShellMat.dispose();
    this.accentTrimMat.dispose();
    this.innerRibMat.dispose();
    this.joggleBondMat.dispose();
    this.aluShellMat.dispose();
    this.brassShellMat.dispose();
    this.steelDropoutMat.dispose();
    this.eglassVeilMat.dispose();
    this.cableTunnelMat.dispose();
    this.hvTunnelMat.dispose();
    this.epdmSealMat.dispose();
    this.seamLineMat.dispose();
  }
}
