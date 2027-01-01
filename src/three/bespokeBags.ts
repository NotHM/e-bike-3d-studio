import * as THREE from 'three';
import type { BespokeBagSpec } from '../logic/frameGeometry';

/**
 * Procedural custom-fitted waterproof Ripstop Nylon frame/cargo bag ("Bespoke Bags")
 * built directly from each bike's open frame cavity polygon.
 */
export class BespokeBagRig {
  public readonly group = new THREE.Group();
  private fabricMat: THREE.MeshStandardMaterial;
  private zipMat: THREE.MeshStandardMaterial;
  private strapMat: THREE.MeshStandardMaterial;
  private pullMat: THREE.MeshStandardMaterial;

  constructor() {
    this.group.name = 'bespoke_bag_rig';
    this.group.visible = false;

    this.fabricMat = new THREE.MeshStandardMaterial({
      color: 0x262d36,
      metalness: 0.06,
      roughness: 0.84,
    });
    this.zipMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.35,
      roughness: 0.4,
    });
    this.strapMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.08,
      roughness: 0.9,
    });
    this.pullMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.25,
      roughness: 0.4,
    });
  }

  private clearChildren(): void {
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).geometry?.dispose();
      }
    });
    this.group.clear();
  }

  public setAccentHex(hex: string): void {
    this.pullMat.color.set(hex);
  }

  public rebuildForBag(bag: BespokeBagSpec): void {
    this.clearChildren();
    if (bag.polygonXY.length < 3) return;

    const shape = new THREE.Shape();
    shape.moveTo(bag.polygonXY[0][0], bag.polygonXY[0][1]);
    for (let i = 1; i < bag.polygonXY.length; i++) {
      shape.lineTo(bag.polygonXY[i][0], bag.polygonXY[i][1]);
    }
    shape.closePath();

    const bevel = Math.min(0.012, bag.widthM * 0.14);
    const coreDepth = Math.max(0.02, bag.widthM - bevel * 2);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: coreDepth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: 0.008,
      bevelSegments: 3,
    });
    const zCenter = bag.zCenterM ?? 0;
    geo.translate(0, 0, zCenter - coreDepth * 0.5);

    const body = new THREE.Mesh(geo, this.fabricMat);
    body.castShadow = true;
    body.receiveShadow = true;
    body.userData.isNonSolidHelper = true;
    this.group.add(body);

    // Compute bounding box to place waterproof side zipper & orange pull tab along upper flank
    const xs = bag.polygonXY.map((p) => p[0]);
    const ys = bag.polygonXY.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const zipLen = Math.max(0.08, (maxX - minX) * 0.68);
    const zipY = minY + (maxY - minY) * 0.72;
    const zipX = (minX + maxX) * 0.5;
    const flankZ = zCenter + bag.widthM * 0.5 + 0.003;

    const zipTrack = new THREE.Mesh(new THREE.BoxGeometry(zipLen, 0.011, 0.005), this.zipMat);
    zipTrack.position.set(zipX, zipY, flankZ);
    zipTrack.userData.isNonSolidHelper = true;
    this.group.add(zipTrack);

    const pullTab = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.012, 0.008), this.pullMat);
    pullTab.position.set(zipX + zipLen * 0.36, zipY - 0.006, flankZ + 0.004);
    pullTab.rotation.z = -0.35;
    pullTab.userData.isNonSolidHelper = true;
    this.group.add(pullTab);

    // Velcro wrap-around mounting straps at each anchor
    for (const [ax, ay] of bag.strapAnchors) {
      const strap = new THREE.Mesh(
        new THREE.BoxGeometry(0.026, 0.032, bag.widthM + 0.014),
        this.strapMat
      );
      strap.position.set(ax, ay, zCenter);
      strap.userData.isNonSolidHelper = true;
      this.group.add(strap);
    }
  }

  public dispose(): void {
    this.clearChildren();
    this.fabricMat.dispose();
    this.zipMat.dispose();
    this.strapMat.dispose();
    this.pullMat.dispose();
  }
}
