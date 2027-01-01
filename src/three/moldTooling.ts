import * as THREE from 'three';
import type { BikeFrameGeometrySpec } from '../logic/frameGeometry';
import type { VehicleBuildArchitecture } from '../logic/minimalistBom';

export type MoldViewMode = 'off' | 'frame' | 'fork' | 'both';

/**
 * Interactive 3D Composite & CNC Clamshell Mold Viewer ("SparkFoundry Mold Tooling").
 * Wraps the active bike's frame (Left/Right split along Z = 0) and fork (Front/Rear split
 * along fork chord) in translucent clamshell mold halves with vacuum grooves, dowel pins,
 * M8 perimeter clamping bolts, 220mm FDM tile grid seams, orange inflatable silicone
 * bladder cores, and removable alloy/steel core mandrels.
 */
export class MoldToolingRig {
  public readonly group = new THREE.Group();
  public readonly frameLeftGroup = new THREE.Group();
  public readonly frameRightGroup = new THREE.Group();
  public readonly frameMandrelGroup = new THREE.Group();
  public readonly forkFrontGroup = new THREE.Group();
  public readonly forkRearGroup = new THREE.Group();
  public readonly forkMandrelGroup = new THREE.Group();

  private mode: MoldViewMode = 'off';
  private splitRatio = 0.45;
  private showTileSeams = true;
  private forkNormal = new THREE.Vector3(1, 0, 0);

  private leftMoldMat: THREE.MeshPhysicalMaterial;
  private rightMoldMat: THREE.MeshPhysicalMaterial;
  private bladderMat: THREE.MeshStandardMaterial;
  private mandrelBrassMat: THREE.MeshStandardMaterial;
  private mandrelSteelMat: THREE.MeshStandardMaterial;
  private boltMat: THREE.MeshStandardMaterial;
  private grooveMat: THREE.LineBasicMaterial;
  private tileLineMat: THREE.LineDashedMaterial;

  constructor() {
    this.group.name = 'mold_tooling_rig';
    this.group.visible = false;

    this.leftMoldMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.45,
      roughness: 0.28,
      transparent: true,
      opacity: 0.42,
      clearcoat: 0.6,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.rightMoldMat = new THREE.MeshPhysicalMaterial({
      color: 0x64748b,
      metalness: 0.55,
      roughness: 0.34,
      transparent: true,
      opacity: 0.42,
      clearcoat: 0.5,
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
      opacity: 0.85,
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
      opacity: 0.9,
    });
    this.tileLineMat = new THREE.LineDashedMaterial({
      color: 0xf8fafc,
      dashSize: 0.025,
      gapSize: 0.015,
      transparent: true,
      opacity: 0.45,
    });

    this.group.add(
      this.frameLeftGroup,
      this.frameRightGroup,
      this.frameMandrelGroup,
      this.forkFrontGroup,
      this.forkRearGroup,
      this.forkMandrelGroup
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
    obj.userData.isNonSolidHelper = true;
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
    this.applySplitTransform();
  }

  public setShowTileSeams(show: boolean): void {
    this.showTileSeams = show;
    this.group.traverse((obj) => {
      if (obj.userData.isTileGrid) obj.visible = show;
    });
  }

  private syncVisibility(): void {
    const showFrame = this.mode === 'frame' || this.mode === 'both';
    const showFork = this.mode === 'fork' || this.mode === 'both';
    this.group.visible = showFrame || showFork;
    this.frameLeftGroup.visible = showFrame;
    this.frameRightGroup.visible = showFrame;
    this.frameMandrelGroup.visible = showFrame;
    this.forkFrontGroup.visible = showFork;
    this.forkRearGroup.visible = showFork;
    this.forkMandrelGroup.visible = showFork;
  }

  private applySplitTransform(): void {
    const frameSep = 0.015 + this.splitRatio * 0.36;
    // In Three.js: +Z is right (drive side), -Z is left (brake disc side)
    this.frameLeftGroup.position.set(0, 0, -frameSep);
    this.frameRightGroup.position.set(0, 0, frameSep);

    const forkSep = 0.01 + this.splitRatio * 0.24;
    this.forkFrontGroup.position.copy(this.forkNormal).multiplyScalar(forkSep);
    this.forkRearGroup.position.copy(this.forkNormal).multiplyScalar(-forkSep);
  }

  public rebuildForSpec(
    spec: BikeFrameGeometrySpec,
    architecture: VehicleBuildArchitecture
  ): void {
    this.clearGroup(this.frameLeftGroup);
    this.clearGroup(this.frameRightGroup);
    this.clearGroup(this.frameMandrelGroup);
    this.clearGroup(this.forkFrontGroup);
    this.clearGroup(this.forkRearGroup);
    this.clearGroup(this.forkMandrelGroup);

    this.buildFrameMold(spec, architecture !== 'minimalist_direct_drive');
    this.buildForkMold(spec);
    this.syncVisibility();
    this.applySplitTransform();
  }

  private buildFrameMold(spec: BikeFrameGeometrySpec, withBbMandrel: boolean): void {
    const ht = spec.headTop;
    const hb = spec.headBot;
    const bb = spec.bbDatum;
    const st = spec.seatTop;
    const ra = spec.rearAxle;

    // Outer perimeter flange polygon wrapping the main frame silhouette in XY (+65mm flange margin)
    const hullPts: Array<[number, number]> = [
      [ht[0] + 0.06, ht[1] + 0.055],
      [hb[0] + 0.075, hb[1] - 0.01],
      [Math.max(bb[0] + 0.14, (hb[0] + bb[0]) * 0.55), Math.min(bb[1] + 0.06, (hb[1] + bb[1]) * 0.45)],
      [bb[0] + 0.06, Math.max(0.14, bb[1] - 0.08)],
      [ra[0] - 0.065, Math.max(0.16, ra[1] - 0.07)],
      [ra[0] - 0.07, ra[1] + 0.08],
      [st[0] - 0.08, st[1] + 0.07],
    ];

    const shape = new THREE.Shape();
    shape.moveTo(hullPts[0][0], hullPts[0][1]);
    for (let i = 1; i < hullPts.length; i++) {
      shape.lineTo(hullPts[i][0], hullPts[i][1]);
    }
    shape.closePath();

    const halfDepth = 0.062;
    const extrudeOpts: THREE.ExtrudeGeometryOptions = {
      depth: halfDepth,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.006,
      bevelSegments: 2,
    };

    const buildHalf = (target: THREE.Group, sideSign: -1 | 1, mat: THREE.Material) => {
      const geo = new THREE.ExtrudeGeometry(shape, extrudeOpts);
      if (sideSign < 0) {
        geo.translate(0, 0, -halfDepth - 0.004);
      } else {
        geo.translate(0, 0, 0.004);
      }
      const shell = new THREE.Mesh(geo, mat);
      this.addHelper(target, shell);

      // Continuous O-ring vacuum seal groove loop on parting face
      const groovePts = hullPts.map(([x, y]) => new THREE.Vector3(x, y, sideSign * 0.006));
      groovePts.push(groovePts[0].clone());
      const grooveLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(groovePts),
        this.grooveMat
      );
      this.addHelper(target, grooveLine);

      // Perimeter M8 clamp bolts + alignment dowel cones along flange vertices
      hullPts.forEach(([bx, by], idx) => {
        const bolt = new THREE.Mesh(
          new THREE.CylinderGeometry(0.007, 0.007, halfDepth + 0.018, 8),
          this.boltMat
        );
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(bx, by, sideSign * (halfDepth * 0.5 + 0.004));
        this.addHelper(target, bolt);

        // Tapered brass alignment cones on Left (-Z) parting face
        if (sideSign < 0 && idx % 2 === 0) {
          const next = hullPts[(idx + 1) % hullPts.length];
          const px = (bx + next[0]) * 0.5;
          const py = (by + next[1]) * 0.5;
          const pin = new THREE.Mesh(
            new THREE.CylinderGeometry(0.005, 0.008, 0.018, 10),
            this.mandrelBrassMat
          );
          pin.rotation.x = Math.PI / 2;
          pin.position.set(px, py, 0.004);
          this.addHelper(target, pin);
        }
      });

      // 220 mm FDM Printable Tile Grid Seam Lines on exterior mold face
      const xs = hullPts.map((p) => p[0]);
      const ys = hullPts.map((p) => p[1]);
      const minX = Math.min(...xs);
      const maxX = Math.max(...xs);
      const minY = Math.min(...ys);
      const maxY = Math.max(...ys);
      const faceZ = sideSign * (halfDepth + 0.012);
      const seamPts: THREE.Vector3[] = [];
      for (let gx = Math.ceil(minX / 0.2) * 0.2; gx < maxX; gx += 0.2) {
        seamPts.push(new THREE.Vector3(gx, minY, faceZ), new THREE.Vector3(gx, maxY, faceZ));
      }
      for (let gy = Math.ceil(minY / 0.2) * 0.2; gy < maxY; gy += 0.2) {
        seamPts.push(new THREE.Vector3(minX, gy, faceZ), new THREE.Vector3(maxX, gy, faceZ));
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
      }
    };

    buildHalf(this.frameLeftGroup, -1, this.leftMoldMat);
    buildHalf(this.frameRightGroup, 1, this.rightMoldMat);

    // Inflatable Silicone Bladder Core looping cleanly through monocoque cavity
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
    const bladderMesh = new THREE.Mesh(
      new THREE.TubeGeometry(bladderCurve, 36, 0.018, 10, true),
      this.bladderMat
    );
    this.addHelper(this.frameMandrelGroup, bladderMesh);

    // Removable CNC Alloy/Steel Core Mandrels
    // 1) Tapered IS42/IS52 Headtube Mandrel
    const hDir = new THREE.Vector3(ht[0] - hb[0], ht[1] - hb[1], 0).normalize();
    this.addCylinderBetween(
      this.frameMandrelGroup,
      [hb[0] - hDir.x * 0.05, hb[1] - hDir.y * 0.05, 0],
      [ht[0] + hDir.x * 0.06, ht[1] + hDir.y * 0.06, 0],
      0.021,
      this.mandrelBrassMat
    );
    // 2) Seatpost Bladder Inflation Port Mandrel
    this.addCylinderBetween(
      this.frameMandrelGroup,
      [st[0], st[1] - 0.04, 0],
      [st[0] - 0.03, st[1] + 0.09, 0],
      0.016,
      this.bladderMat
    );
    // 3) Rear Dropout Thru-Axle Mandrel & Brake Caliper Post-Mount Bosses
    this.addCylinderBetween(
      this.frameMandrelGroup,
      [ra[0], ra[1], -0.15],
      [ra[0], ra[1], 0.15],
      0.011,
      this.mandrelSteelMat
    );
    // 4) Optional BSA 68mm BB Mandrel vs Bonded 6061-T6 Controller Thermal Chill-Plate
    if (withBbMandrel) {
      this.addCylinderBetween(
        this.frameMandrelGroup,
        [bb[0], bb[1], -0.12],
        [bb[0], bb[1], 0.12],
        0.022,
        this.mandrelSteelMat
      );
    } else {
      const chillPlate = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.018, 0.072),
        this.mandrelSteelMat
      );
      chillPlate.position.set(bb[0] + 0.06, Math.max(0.18, bb[1] - 0.02), 0);
      this.addHelper(this.frameMandrelGroup, chillPlate);
    }
  }

  private buildForkMold(spec: BikeFrameGeometrySpec): void {
    const ht = spec.headTop;
    const hb = spec.headBot;
    const fa = spec.frontAxle;
    const halfSpan = spec.frontTrackHalfM ? Math.min(0.24, spec.frontTrackHalfM * 0.5) : 0.105;

    // Fork axis vector from front axle up through headtube
    const forkTop = new THREE.Vector3(ht[0], ht[1] + 0.04, 0);
    const forkBot = new THREE.Vector3(fa[0], fa[1], 0);
    const axis = new THREE.Vector3().subVectors(forkTop, forkBot);
    const totalLen = Math.max(0.35, axis.length());
    const axisDir = axis.clone().normalize();
    // Forward demold pull normal perpendicular to fork blade axis in XY plane
    this.forkNormal.set(axisDir.y, -axisDir.x, 0).normalize();

    const mid = new THREE.Vector3().addVectors(forkTop, forkBot).multiplyScalar(0.5);
    const forkQuat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axisDir);

    const buildForkHalf = (target: THREE.Group, pullSign: -1 | 1, mat: THREE.Material) => {
      const container = new THREE.Group();
      container.position.copy(mid);
      container.quaternion.copy(forkQuat);

      const shell = new THREE.Mesh(
        new THREE.BoxGeometry(0.036, totalLen + 0.08, halfSpan * 2 + 0.09),
        mat
      );
      shell.position.set(pullSign * 0.022, 0, 0);
      this.addHelper(container, shell);

      // Perimeter M8 clamp bolts on left & right fork mold flanges
      for (const sz of [-1, 1]) {
        for (const ty of [-0.42, -0.1, 0.22, 0.44]) {
          const bolt = new THREE.Mesh(
            new THREE.CylinderGeometry(0.0055, 0.0055, 0.048, 8),
            this.boltMat
          );
          bolt.rotation.z = Math.PI / 2;
          bolt.position.set(pullSign * 0.022, ty * totalLen, sz * (halfSpan + 0.03));
          this.addHelper(container, bolt);
        }
      }
      target.add(container);
    };

    buildForkHalf(this.forkFrontGroup, 1, this.leftMoldMat);
    buildForkHalf(this.forkRearGroup, -1, this.rightMoldMat);

    // Fork Mandrels: Steerer Bladder Core + 15x110mm Thru-Axle Bar + Brake Post-Mount Pins
    this.addCylinderBetween(
      this.forkMandrelGroup,
      [hb[0], hb[1], 0],
      [ht[0], ht[1] + 0.08, 0],
      0.015,
      this.bladderMat
    );
    this.addCylinderBetween(
      this.forkMandrelGroup,
      [fa[0], fa[1], -halfSpan - 0.05],
      [fa[0], fa[1], halfSpan + 0.05],
      0.01,
      this.mandrelSteelMat
    );
    // Left-blade (-Z) 180mm caliper post-mount locating pins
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

  public dispose(): void {
    this.clearGroup(this.frameLeftGroup);
    this.clearGroup(this.frameRightGroup);
    this.clearGroup(this.frameMandrelGroup);
    this.clearGroup(this.forkFrontGroup);
    this.clearGroup(this.forkRearGroup);
    this.clearGroup(this.forkMandrelGroup);
    this.leftMoldMat.dispose();
    this.rightMoldMat.dispose();
    this.bladderMat.dispose();
    this.mandrelBrassMat.dispose();
    this.mandrelSteelMat.dispose();
    this.boltMat.dispose();
    this.grooveMat.dispose();
    this.tileLineMat.dispose();
  }
}
