import * as THREE from 'three';
import { computeFrameMetrics, type BikeFrameGeometrySpec } from '../logic/frameGeometry';
import { applyFitAdjustments, type FitAdjustments, type Vec3 } from '../logic/riderErgonomics';

export interface DimensionTag3D {
  id: string;
  label: string;
  worldPos: Vec3;
  color: 'amber' | 'sky' | 'violet' | 'emerald';
}

export interface RulerMeasurement {
  pointA: Vec3;
  pointB: Vec3;
  distMm: number;
  dxMm: number;
  dyMm: number;
  dzMm: number;
}

/**
 * 3D CAD Dimension Lines, Angle Protractors, and Point-to-Point Tape Measure overlay.
 */
export class CadDimensionOverlayRig {
  public readonly dimGroup = new THREE.Group();
  public readonly angleGroup = new THREE.Group();
  public readonly rulerGroup = new THREE.Group();

  private amberMat: THREE.LineBasicMaterial;
  private skyMat: THREE.LineBasicMaterial;
  private violetMat: THREE.LineBasicMaterial;
  private emeraldMat: THREE.LineBasicMaterial;
  private arcFillMat: THREE.MeshBasicMaterial;
  private pinMat: THREE.MeshStandardMaterial;

  public dimTags: DimensionTag3D[] = [];
  public angleTags: DimensionTag3D[] = [];

  constructor() {
    this.dimGroup.name = 'cad_dimensions_overlay';
    this.angleGroup.name = 'cad_angles_overlay';
    this.rulerGroup.name = 'cad_ruler_overlay';
    this.dimGroup.visible = false;
    this.angleGroup.visible = false;
    this.rulerGroup.visible = false;

    this.amberMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.92 });
    this.skyMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
    this.violetMat = new THREE.LineBasicMaterial({ color: 0xa78bfa, transparent: true, opacity: 0.92 });
    this.emeraldMat = new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.95 });
    this.arcFillMat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.pinMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x059669,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    });
  }

  private clearGroup(g: THREE.Group): void {
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    g.clear();
  }

  private addLine(g: THREE.Group, a: Vec3, b: Vec3, mat: THREE.Material): void {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...a),
      new THREE.Vector3(...b),
    ]);
    const line = new THREE.Line(geo, mat);
    line.userData.isNonSolidHelper = true;
    g.add(line);
  }

  private addTickedSpan(
    g: THREE.Group,
    a: Vec3,
    b: Vec3,
    tickDir: Vec3,
    mat: THREE.Material
  ): void {
    this.addLine(g, a, b, mat);
    const t = 0.028;
    this.addLine(
      g,
      [a[0] - tickDir[0] * t, a[1] - tickDir[1] * t, a[2] - tickDir[2] * t],
      [a[0] + tickDir[0] * t, a[1] + tickDir[1] * t, a[2] + tickDir[2] * t],
      mat
    );
    this.addLine(
      g,
      [b[0] - tickDir[0] * t, b[1] - tickDir[1] * t, b[2] - tickDir[2] * t],
      [b[0] + tickDir[0] * t, b[1] + tickDir[1] * t, b[2] + tickDir[2] * t],
      mat
    );
  }

  public rebuildForSpec(spec: BikeFrameGeometrySpec, adj: FitAdjustments): void {
    this.clearGroup(this.dimGroup);
    this.clearGroup(this.angleGroup);
    this.dimTags = [];
    this.angleTags = [];

    const metrics = computeFrameMetrics(spec.modelId, adj);
    const ergo = applyFitAdjustments(spec.ergo, adj);
    const zDim = spec.frontTrackHalfM ? spec.frontTrackHalfM + 0.14 : 0.3;

    // 1. Wheelbase dimension along ground plane
    const wbY = 0.03;
    this.addTickedSpan(
      this.dimGroup,
      [spec.rearAxle[0], wbY, zDim],
      [spec.frontAxle[0], wbY, zDim],
      [0, 1, 0],
      this.amberMat
    );
    this.addLine(this.dimGroup, [spec.rearAxle[0], spec.rearAxle[1], zDim], [spec.rearAxle[0], wbY, zDim], this.amberMat);
    this.addLine(this.dimGroup, [spec.frontAxle[0], spec.frontAxle[1], zDim], [spec.frontAxle[0], wbY, zDim], this.amberMat);
    this.dimTags.push({
      id: 'dim_wb',
      label: `WB ${metrics.wheelbaseMm} mm`,
      worldPos: [(spec.rearAxle[0] + spec.frontAxle[0]) * 0.5, wbY + 0.03, zDim],
      color: 'amber',
    });

    // 2. Stack & Reach L-dimensions from BB datum
    const bb = spec.bbDatum;
    const headX = spec.headTop[0] + adj.barReachMm / 1000;
    const headY = spec.headTop[1] + adj.barRiseMm / 1000;
    this.addTickedSpan(this.dimGroup, [bb[0], bb[1], zDim], [bb[0], headY, zDim], [1, 0, 0], this.skyMat);
    this.addTickedSpan(this.dimGroup, [bb[0], headY, zDim], [headX, headY, zDim], [0, 1, 0], this.skyMat);
    this.dimTags.push(
      {
        id: 'dim_stack',
        label: `Stack ${metrics.stackMm} mm`,
        worldPos: [bb[0] - 0.04, (bb[1] + headY) * 0.5, zDim],
        color: 'sky',
      },
      {
        id: 'dim_reach',
        label: `Reach ${metrics.reachMm} mm`,
        worldPos: [(bb[0] + headX) * 0.5, headY + 0.04, zDim],
        color: 'sky',
      }
    );

    // 3. Seat height vertical dimension
    const seatX = ergo.seatAnchor[0];
    const seatY = ergo.seatAnchor[1];
    this.addTickedSpan(
      this.dimGroup,
      [seatX - 0.14, 0.01, zDim],
      [seatX - 0.14, seatY, zDim],
      [1, 0, 0],
      this.amberMat
    );
    this.dimTags.push({
      id: 'dim_seat',
      label: `Seat ${metrics.seatHeightMm} mm`,
      worldPos: [seatX - 0.16, seatY * 0.55, zDim],
      color: 'amber',
    });

    // 4. Handlebar width span above grips
    const barY = ergo.barGripRight[1] + 0.1;
    this.addTickedSpan(
      this.dimGroup,
      [ergo.barGripLeft[0], barY, ergo.barGripLeft[2] - 0.065],
      [ergo.barGripRight[0], barY, ergo.barGripRight[2] + 0.065],
      [0, 1, 0],
      this.violetMat
    );
    this.dimTags.push({
      id: 'dim_barw',
      label: `Bar ${metrics.barWidthMm} mm`,
      worldPos: [ergo.barGripRight[0], barY + 0.04, 0],
      color: 'violet',
    });

    // 5. Angle Protractors: Head Tube Angle & Seat/Backrest Angle
    const htaRad = (metrics.headTubeAngleDeg * Math.PI) / 180;
    const hOrigin = spec.headBot;
    const arcR = 0.2;
    this.addLine(this.angleGroup, [hOrigin[0] - 0.22, hOrigin[1], zDim * 0.7], [hOrigin[0] + 0.24, hOrigin[1], zDim * 0.7], this.violetMat);
    this.addLine(
      this.angleGroup,
      [hOrigin[0], hOrigin[1], zDim * 0.7],
      [hOrigin[0] - Math.cos(htaRad) * 0.34, hOrigin[1] + Math.sin(htaRad) * 0.34, zDim * 0.7],
      this.violetMat
    );
    const hArcGeo = new THREE.RingGeometry(arcR * 0.72, arcR, 20, 1, Math.PI - htaRad, htaRad);
    const hArcMesh = new THREE.Mesh(hArcGeo, this.arcFillMat);
    hArcMesh.position.set(hOrigin[0], hOrigin[1], zDim * 0.7);
    hArcMesh.userData.isNonSolidHelper = true;
    this.angleGroup.add(hArcMesh);
    this.angleTags.push({
      id: 'ang_hta',
      label: `HTA ${metrics.headTubeAngleDeg}° · Trail ${metrics.trailMm} mm`,
      worldPos: [hOrigin[0] - 0.16, hOrigin[1] + 0.16, zDim * 0.7],
      color: 'violet',
    });

    const staRad = (metrics.seatTubeAngleDeg * Math.PI) / 180;
    const sOrigin = spec.seatBot;
    this.addLine(this.angleGroup, [sOrigin[0] - 0.2, sOrigin[1], zDim * 0.7], [sOrigin[0] + 0.2, sOrigin[1], zDim * 0.7], this.skyMat);
    this.addLine(
      this.angleGroup,
      [sOrigin[0], sOrigin[1], zDim * 0.7],
      [sOrigin[0] - Math.cos(staRad) * 0.34, sOrigin[1] + Math.sin(staRad) * 0.34, zDim * 0.7],
      this.skyMat
    );
    this.angleTags.push({
      id: 'ang_sta',
      label: `STA ${metrics.seatTubeAngleDeg}°`,
      worldPos: [sOrigin[0] - 0.15, sOrigin[1] + 0.15, zDim * 0.7],
      color: 'sky',
    });
  }

  public updateRuler(pointA: Vec3 | null, pointB: Vec3 | null): RulerMeasurement | null {
    this.clearGroup(this.rulerGroup);
    if (!pointA) {
      this.rulerGroup.visible = false;
      return null;
    }
    this.rulerGroup.visible = true;
    const pinGeo = new THREE.SphereGeometry(0.014, 12, 10);
    const pinA = new THREE.Mesh(pinGeo, this.pinMat);
    pinA.position.set(...pointA);
    pinA.userData.isNonSolidHelper = true;
    this.rulerGroup.add(pinA);

    if (!pointB) return null;

    const pinB = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), this.pinMat);
    pinB.position.set(...pointB);
    pinB.userData.isNonSolidHelper = true;
    this.rulerGroup.add(pinB);

    this.addLine(this.rulerGroup, pointA, pointB, this.emeraldMat);

    const dx = pointB[0] - pointA[0];
    const dy = pointB[1] - pointA[1];
    const dz = pointB[2] - pointA[2];
    const dist = Math.hypot(dx, dy, dz);
    return {
      pointA,
      pointB,
      distMm: Math.round(dist * 10000) / 10,
      dxMm: Math.round(dx * 10000) / 10,
      dyMm: Math.round(dy * 10000) / 10,
      dzMm: Math.round(dz * 10000) / 10,
    };
  }

  public dispose(): void {
    this.clearGroup(this.dimGroup);
    this.clearGroup(this.angleGroup);
    this.clearGroup(this.rulerGroup);
    this.amberMat.dispose();
    this.skyMat.dispose();
    this.violetMat.dispose();
    this.emeraldMat.dispose();
    this.arcFillMat.dispose();
    this.pinMat.dispose();
  }
}
