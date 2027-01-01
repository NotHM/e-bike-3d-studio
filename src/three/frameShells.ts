import * as THREE from 'three';
import type { BikeFrameGeometrySpec } from '../logic/frameGeometry';
import {
  FRAME_SHELL_PRESETS,
  SHELL_MATERIAL_FINISHES,
  type FrameShellPresetId,
  type ShellMaterialFinishId,
} from '../logic/frameShellPresets';

/**
 * Interactive 3D Pre-Made Framebuilding Shells Rig for Sparky.
 *
 * Renders two complementary framebuilding families fitted directly to the active bike:
 *   1. Pre-made hollow-look Left/Right bonded monocoque clamshells across 5 archetypes
 *      (diamond_aero, step_through, moto_cradle, cargo_spine, trike_keel) with stepped
 *      internal joggle bonding flanges, epoxy bondline reveal, and internal bulkhead ribs.
 *   2. Standardized drop-in machined alloy/brass/steel hardware framebuilding shells
 *      (tapered ZS44/56 / EC44 / Moto headtube shell, BSA/T47/PF30 or Direct-Drive ESC
 *      spine shell, 31.6/34.9mm seat-cluster collar shell, and rear thru-axle / 14mm
 *      hub-motor torque dropout shells).
 *
 * Every mesh is tagged userData.isNonSolidHelper = true and lives outside bikeRoot so
 * mobile bike triangle budgets and collision-drag physics remain unaffected.
 */
export class FrameShellRig {
  public readonly group = new THREE.Group();
  public readonly leftShellGroup = new THREE.Group();
  public readonly rightShellGroup = new THREE.Group();
  public readonly hardwareGroup = new THREE.Group();

  private preset: FrameShellPresetId = 'off';
  private finish: ShellMaterialFinishId = 'carbon_3k';
  private splitRatio = 0.35;
  private showHardware = true;

  private outerShellMat: THREE.MeshPhysicalMaterial;
  private innerRibMat: THREE.MeshStandardMaterial;
  private joggleBondMat: THREE.MeshStandardMaterial;
  private aluShellMat: THREE.MeshStandardMaterial;
  private brassShellMat: THREE.MeshStandardMaterial;
  private steelDropoutMat: THREE.MeshStandardMaterial;
  private seamLineMat: THREE.LineBasicMaterial;

  constructor() {
    this.group.name = 'premade_frame_shells_rig';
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

    this.group.add(this.leftShellGroup, this.rightShellGroup, this.hardwareGroup);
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

  public setSplitPercent(pct: number): void {
    this.splitRatio = Math.max(0, Math.min(1, pct / 100));
    this.applyVisibilityAndSplit();
  }

  public setShowHardware(show: boolean): void {
    this.showHardware = show;
    this.applyVisibilityAndSplit();
  }

  private applyVisibilityAndSplit(): void {
    const active = this.preset !== 'off';
    this.group.visible = active;
    if (!active) return;

    const isHardwareOnly = this.preset === 'hardware_shell_kit';
    this.leftShellGroup.visible = !isHardwareOnly;
    this.rightShellGroup.visible = !isHardwareOnly;
    this.hardwareGroup.visible = isHardwareOnly || this.showHardware;

    const sep = this.splitRatio * 0.22; // up to 220 mm lateral split per shell half (-Z left, +Z right)
    this.leftShellGroup.position.set(0, 0, -sep);
    this.rightShellGroup.position.set(0, 0, sep);
  }

  public rebuildForSpec(
    spec: BikeFrameGeometrySpec,
    preset: FrameShellPresetId
  ): void {
    this.preset = preset;
    this.clearGroup(this.leftShellGroup);
    this.clearGroup(this.rightShellGroup);
    this.clearGroup(this.hardwareGroup);

    if (preset === 'off') {
      this.group.visible = false;
      return;
    }

    const cfg = FRAME_SHELL_PRESETS[preset];
    this.buildHardwareShells(spec, cfg);
    if (cfg.category === 'monocoque_clamshell') {
      this.buildMonocoqueClamshells(spec, cfg);
    }

    this.tagNonSolid(this.group);
    this.applyVisibilityAndSplit();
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

    // Build tailored 2D side-elevation profile per pre-made framebuilding shell archetype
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

    const halfW = cfg.halfWidthMm / 1000;
    const shellDepth = Math.max(0.026, halfW * 0.82);

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: shellDepth,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.007,
      bevelSegments: 2,
      curveSegments: 8,
    });

    // Left shell (-Z in Three.js world = brake side)
    const leftMesh = new THREE.Mesh(extrudeGeo, this.outerShellMat);
    leftMesh.scale.z = -1;
    leftMesh.position.z = -0.0015;
    leftMesh.name = `${cfg.id}_shell_left`;
    this.leftShellGroup.add(leftMesh);

    // Right shell (+Z in Three.js world = drive side)
    const rightMesh = new THREE.Mesh(extrudeGeo.clone(), this.outerShellMat);
    rightMesh.position.z = 0.0015;
    rightMesh.name = `${cfg.id}_shell_right`;
    this.rightShellGroup.add(rightMesh);

    // Stepped internal joggle epoxy bondline perimeter rim on Left half
    const jogglePts3D = [...outerPts, outerPts[0]].map(
      (p) => new THREE.Vector3(p.x, p.y, 0.003)
    );
    const joggleGeo = new THREE.BufferGeometry().setFromPoints(jogglePts3D);
    const joggleLine = new THREE.Line(joggleGeo, this.seamLineMat);
    this.leftShellGroup.add(joggleLine);

    // Molded joggle bonding lip strip along top/down edges on Left half
    const lipTubeCurve = new THREE.CatmullRomCurve3(
      outerPts.map((p) => new THREE.Vector3(p.x, p.y, 0.001)),
      true
    );
    const lipGeo = new THREE.TubeGeometry(lipTubeCurve, 44, 0.0032, 6, true);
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
      const ribGeoL = new THREE.BoxGeometry(0.006, 0.052, shellDepth * 0.65);
      const ribL = new THREE.Mesh(ribGeoL, this.innerRibMat);
      ribL.position.set(anchor.x, anchor.y, -(0.009 + shellDepth * 0.3));
      this.leftShellGroup.add(ribL);

      const ribR = new THREE.Mesh(ribGeoL.clone(), this.innerRibMat);
      ribR.position.set(anchor.x, anchor.y, 0.009 + shellDepth * 0.3);
      this.rightShellGroup.add(ribR);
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

    if (id === 'step_through') {
      // Swept low-entry U-profile with deep reinforced battery spine
      const dip = bb.clone().lerp(htBot, 0.38).add(new THREE.Vector2(0, -0.02));
      const outerPts = [
        new THREE.Vector2(htTop.x + 0.032, htTop.y + 0.025),
        new THREE.Vector2(htBot.x + 0.038, htBot.y - 0.02),
        new THREE.Vector2(dip.x + 0.03, dip.y - 0.045),
        new THREE.Vector2(bb.x + 0.04, bb.y - 0.042),
        new THREE.Vector2(ra.x - 0.028, ra.y - 0.025),
        new THREE.Vector2(ra.x - 0.022, ra.y + 0.028),
        new THREE.Vector2(st.x - 0.028, st.y + 0.025),
        new THREE.Vector2(st.x + 0.028, st.y + 0.015),
        new THREE.Vector2(bb.x - 0.025, bb.y + 0.065),
        new THREE.Vector2(dip.x - 0.02, dip.y + 0.062),
        new THREE.Vector2(htBot.x - 0.032, htBot.y + 0.055),
        new THREE.Vector2(htTop.x - 0.032, htTop.y + 0.018),
      ];
      const rearHole = this.insetTriangle(st, bb, ra, 0.32);
      return { outerPts, holePts: [rearHole] };
    }

    if (id === 'moto_cradle') {
      // High-shoulder twin-spar tank & armored battery perimeter cradle
      const tankCrest = midTop.clone().add(new THREE.Vector2(0.05, 0.065));
      const bellyFront = midDown.clone().add(new THREE.Vector2(0.04, -0.055));
      const outerPts = [
        new THREE.Vector2(htTop.x + 0.038, htTop.y + 0.03),
        new THREE.Vector2(htBot.x + 0.042, htBot.y - 0.025),
        new THREE.Vector2(bellyFront.x, bellyFront.y),
        new THREE.Vector2(bb.x + 0.045, bb.y - 0.048),
        new THREE.Vector2(ra.x - 0.03, ra.y - 0.028),
        new THREE.Vector2(ra.x - 0.024, ra.y + 0.03),
        new THREE.Vector2(st.x - 0.032, st.y + 0.032),
        new THREE.Vector2(tankCrest.x, tankCrest.y),
      ];
      const frontHole = this.insetQuad(htTop, htBot, bb, st, 0.33);
      const rearHole = this.insetTriangle(st, bb, ra, 0.33);
      return { outerPts, holePts: [frontHole, rearHole] };
    }

    if (id === 'cargo_spine') {
      // Deep low-CG front box keel extending forward beneath steering column
      const cargoNoseBot = new THREE.Vector2(htBot.x + 0.16, bb.y - 0.038);
      const cargoNoseTop = new THREE.Vector2(htBot.x + 0.16, bb.y + 0.062);
      const outerPts = [
        new THREE.Vector2(htTop.x + 0.034, htTop.y + 0.022),
        new THREE.Vector2(htBot.x + 0.036, htBot.y - 0.015),
        cargoNoseTop,
        cargoNoseBot,
        new THREE.Vector2(bb.x + 0.03, bb.y - 0.045),
        new THREE.Vector2(ra.x - 0.028, ra.y - 0.025),
        new THREE.Vector2(ra.x - 0.022, ra.y + 0.028),
        new THREE.Vector2(st.x - 0.03, st.y + 0.026),
        new THREE.Vector2(midTop.x, midTop.y + 0.032),
      ];
      const frontHole = this.insetQuad(htTop, htBot, bb, st, 0.34);
      const rearHole = this.insetTriangle(st, bb, ra, 0.34);
      return { outerPts, holePts: [frontHole, rearHole] };
    }

    if (id === 'trike_keel') {
      // Low aerodynamic nose bulkhead + backbone keel for reverse/tadpole trikes
      const noseTop = new THREE.Vector2(htTop.x + 0.09, Math.min(htTop.y, bb.y + 0.24));
      const noseBot = new THREE.Vector2(htBot.x + 0.1, bb.y - 0.035);
      const outerPts = [
        noseTop,
        noseBot,
        new THREE.Vector2(bb.x + 0.035, bb.y - 0.04),
        new THREE.Vector2(ra.x - 0.028, ra.y - 0.024),
        new THREE.Vector2(ra.x - 0.022, ra.y + 0.028),
        new THREE.Vector2(st.x - 0.028, st.y + 0.028),
        new THREE.Vector2(midTop.x, Math.min(midTop.y + 0.02, st.y + 0.04)),
      ];
      const rearHole = this.insetTriangle(st, bb, ra, 0.35);
      return { outerPts, holePts: [rearHole] };
    }

    // Default: diamond_aero
    const outerPts = [
      new THREE.Vector2(htTop.x + 0.032, htTop.y + 0.024),
      new THREE.Vector2(htBot.x + 0.034, htBot.y - 0.018),
      new THREE.Vector2(midDown.x + 0.022, midDown.y - 0.035),
      new THREE.Vector2(bb.x + 0.036, bb.y - 0.038),
      new THREE.Vector2(ra.x - 0.026, ra.y - 0.022),
      new THREE.Vector2(ra.x - 0.022, ra.y + 0.024),
      new THREE.Vector2(st.x - 0.026, st.y + 0.024),
      new THREE.Vector2(midTop.x, midTop.y + 0.026),
    ];
    const frontHole = this.insetQuad(htTop, htBot, bb, st, 0.32);
    const rearHole = this.insetTriangle(st, bb, ra, 0.33);
    return { outerPts, holePts: [frontHole, rearHole] };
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

    // 1. Machined Headtube Hardware Shell (ZS44/56, EC44, or Moto 55mm neck)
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

    // 2. Bottom Bracket Shell (BSA/T47/PF30) OR Direct-Drive Structural ESC Spine Shell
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

    // 3. Seatpost Cluster Shell with Rear Binder Ear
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

    // 4. Left & Right Rear Dropout Hardware Shells (Thru-Axle or 14mm Hub Torque Slot)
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
    this.clearGroup(this.hardwareGroup);
    this.outerShellMat.dispose();
    this.innerRibMat.dispose();
    this.joggleBondMat.dispose();
    this.aluShellMat.dispose();
    this.brassShellMat.dispose();
    this.steelDropoutMat.dispose();
    this.seamLineMat.dispose();
  }
}
