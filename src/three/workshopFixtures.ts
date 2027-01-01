import * as THREE from 'three';
import type { BikeFrameGeometrySpec } from '../logic/frameGeometry';
import type { FitAdjustments } from '../logic/riderErgonomics';

/**
 * 3D Frame-Building Alignment Fixture Jig ("See Fixtures") clamping rear axle,
 * front axle(s), bottom bracket / foot datum, headtube angle miter cone, and seatpost tower,
 * plus steering-axis trail laser down to Y = 0.
 */
export class WorkshopFixtureRig {
  public readonly group = new THREE.Group();
  private railMat: THREE.MeshStandardMaterial;
  private anodizedMat: THREE.MeshStandardMaterial;
  private brassMat: THREE.MeshStandardMaterial;
  private laserMat: THREE.LineDashedMaterial;
  private datumMat: THREE.LineBasicMaterial;

  constructor() {
    this.group.name = 'workshop_fixture_rig';
    this.group.visible = false;

    this.railMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.82,
      roughness: 0.28,
    });
    this.anodizedMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.72,
      roughness: 0.34,
    });
    this.brassMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.85,
      roughness: 0.24,
    });
    this.laserMat = new THREE.LineDashedMaterial({
      color: 0xf97316,
      dashSize: 0.035,
      gapSize: 0.02,
      transparent: true,
      opacity: 0.9,
    });
    this.datumMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.5,
    });
  }

  private clearChildren(): void {
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    this.group.clear();
  }

  private addHelper(obj: THREE.Object3D): void {
    obj.userData.isNonSolidHelper = true;
    this.group.add(obj);
  }

  private addBox(w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material): void {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    this.addHelper(mesh);
  }

  private addTowerToDatum(
    railZ: number,
    targetX: number,
    targetY: number,
    targetZ: number,
    coneRadius = 0.024
  ): void {
    // Base carriage clamped onto 80/20 spine rail
    this.addBox(0.085, 0.055, 0.072, targetX, 0.048, railZ, this.anodizedMat);
    // Vertical slotted extrusion post
    const towerH = Math.max(0.08, targetY + 0.05);
    this.addBox(0.034, towerH, 0.034, targetX, 0.04 + towerH * 0.5, railZ, this.railMat);
    // Horizontal cross-arm reaching inward to datum center
    const armLen = Math.abs(targetZ - railZ);
    if (armLen > 0.01) {
      this.addBox(0.028, 0.028, armLen, targetX, targetY, (railZ + targetZ) * 0.5, this.anodizedMat);
    }
    // Machined brass clamping cone / mandrel at exact datum
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(coneRadius * 0.55, coneRadius, 0.042, 16),
      this.brassMat
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(targetX, targetY, targetZ);
    this.addHelper(cone);
  }

  public rebuildForSpec(spec: BikeFrameGeometrySpec, adj: FitAdjustments): void {
    this.clearChildren();

    const minX = Math.min(spec.rearAxle[0], spec.bbDatum[0], spec.seatTop[0]) - 0.16;
    const maxX = Math.max(spec.frontAxle[0], spec.bbDatum[0], spec.headBot[0]) + 0.16;
    const spineLen = maxX - minX;
    const spineMidX = (minX + maxX) * 0.5;
    // Place main 80/20 fixture rail cleanly outboard on -Z side (clear of trike front track!)
    const railZ = spec.frontTrackHalfM ? -(spec.frontTrackHalfM + 0.14) : -0.38;

    // Extruded 80/20 workshop spine bed + leveling feet
    this.addBox(spineLen, 0.056, 0.056, spineMidX, 0.034, railZ, this.railMat);
    [minX + 0.08, spineMidX, maxX - 0.08].forEach((fx) => {
      this.addBox(0.06, 0.014, 0.34, fx, 0.007, railZ, this.anodizedMat);
    });

    // 1. Rear Axle Dropout Tower
    this.addTowerToDatum(railZ, spec.rearAxle[0], spec.rearAxle[1], -0.14, 0.024);

    // 2. Front Axle Tower(s)
    if (spec.frontTrackHalfM) {
      this.addTowerToDatum(railZ, spec.frontAxle[0], spec.frontAxle[1], -spec.frontTrackHalfM - 0.04, 0.024);
      // Crossbar under front wheels to right-side (+Z) track gauge tower
      const oppZ = spec.frontTrackHalfM + 0.14;
      this.addBox(0.04, 0.032, oppZ - railZ, spec.frontAxle[0], 0.018, (oppZ + railZ) * 0.5, this.railMat);
      this.addTowerToDatum(oppZ, spec.frontAxle[0], spec.frontAxle[1], spec.frontTrackHalfM + 0.04, 0.024);
    } else {
      this.addTowerToDatum(railZ, spec.frontAxle[0], spec.frontAxle[1], -0.13, 0.024);
    }

    // 3. Bottom Bracket / Foot Datum Puck Tower
    this.addTowerToDatum(railZ, spec.bbDatum[0], spec.bbDatum[1], -0.09, 0.03);

    // 4. Headtube Miter Cone Tower & Laser Steering-Axis Trail Line
    const hMidX = (spec.headTop[0] + spec.headBot[0]) * 0.5;
    const hMidY = (spec.headTop[1] + spec.headBot[1]) * 0.5;
    this.addTowerToDatum(railZ, hMidX, hMidY, -0.05, 0.026);

    const tGround = spec.headTop[1] / Math.max(0.001, spec.headTop[1] - spec.headBot[1]);
    const groundX = spec.headTop[0] + tGround * (spec.headBot[0] - spec.headTop[0]);
    const laserPts = [
      new THREE.Vector3(spec.headTop[0] - (spec.headBot[0] - spec.headTop[0]) * 0.4, spec.headTop[1] + (spec.headTop[1] - spec.headBot[1]) * 0.4, 0),
      new THREE.Vector3(groundX, 0.005, 0),
    ];
    const laserGeo = new THREE.BufferGeometry().setFromPoints(laserPts);
    const laserLine = new THREE.Line(laserGeo, this.laserMat);
    laserLine.computeLineDistances();
    this.addHelper(laserLine);

    // Trail marker puck on floor between front contact patch & steering axis intersection
    const trailCenterX = (groundX + spec.frontAxle[0]) * 0.5;
    const trailLen = Math.max(0.015, Math.abs(groundX - spec.frontAxle[0]));
    this.addBox(trailLen, 0.008, 0.036, trailCenterX, 0.006, 0, this.brassMat);

    // 5. Seat Height Reference Post
    const seatY = spec.ergo.seatAnchor[1] + adj.seatHeightMm / 1000;
    this.addTowerToDatum(railZ, spec.ergo.seatAnchor[0], seatY, -0.14, 0.018);

    // 6. Centerline (Z=0) Ground Datum Rail
    const clGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(minX - 0.1, 0.008, 0),
      new THREE.Vector3(maxX + 0.1, 0.008, 0),
    ]);
    this.addHelper(new THREE.Line(clGeo, this.datumMat));
  }

  public dispose(): void {
    this.clearChildren();
    this.railMat.dispose();
    this.anodizedMat.dispose();
    this.brassMat.dispose();
    this.laserMat.dispose();
    this.datumMat.dispose();
  }
}
