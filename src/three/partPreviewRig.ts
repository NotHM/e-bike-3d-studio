import * as THREE from 'three';

export interface PreviewCameraFit {
  target: [number, number, number];
  radius: number;
  theta: number;
  phi: number;
}

/**
 * Isolated Studio Pedestal Rig for Part Library preview.
 * Lazily instantiated only when the user previews a standalone part outside the active bike,
 * keeping initial bundle & WebGL startup lean. Zero second WebGL context needed.
 */
export class PartPreviewRig {
  public readonly group = new THREE.Group();
  private readonly pedestalGroup = new THREE.Group();
  private readonly contentHolder = new THREE.Group();
  private currentDispose: (() => void) | null = null;
  private pedestalMat: THREE.MeshStandardMaterial;
  private trimRingMat: THREE.MeshStandardMaterial;

  private readonly pedestalHeight = 0.056;

  constructor() {
    this.group.name = 'part_library_pedestal_rig';
    this.group.visible = false;

    this.pedestalMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.1,
      roughness: 0.42,
    });
    this.trimRingMat = new THREE.MeshStandardMaterial({
      color: 0xf97316,
      emissive: 0x9a3412,
      emissiveIntensity: 0.25,
      metalness: 0.35,
      roughness: 0.32,
    });

    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.5, this.pedestalHeight, 48),
      this.pedestalMat
    );
    plinth.position.y = this.pedestalHeight * 0.5;
    plinth.receiveShadow = true;
    plinth.userData.isNonSolidHelper = true;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.465, 0.008, 10, 64),
      this.trimRingMat
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = this.pedestalHeight - 0.004;
    ring.userData.isNonSolidHelper = true;

    this.pedestalGroup.add(plinth, ring);
    this.group.add(this.pedestalGroup, this.contentHolder);
  }

  /**
   * Mounts a built 3D part centered over the pedestal with `min.y` grounded cleanly
   * onto the plinth top, returning an ideal spherical camera orbit framing.
   */
  public mountObject(
    object: THREE.Object3D,
    disposeFn?: () => void
  ): PreviewCameraFit {
    this.clear();
    this.currentDispose = disposeFn ?? null;

    object.traverse((obj) => {
      obj.userData.isNonSolidHelper = true;
    });
    this.contentHolder.add(object);
    this.contentHolder.position.set(0, 0, 0);
    this.contentHolder.scale.set(1, 1, 1);

    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) {
      this.group.visible = true;
      return { target: [0, 0.35, 0], radius: 1.5, theta: 0.72, phi: 1.28 };
    }

    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z, 0.08);
    // Keep normal parts at 1:1 true scale; gently fit oversized chassis/molds onto pedestal
    const scale = maxDim > 1.25 ? 1.05 / maxDim : 1.0;
    object.scale.setScalar(scale);
    object.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(object);
    const center = scaledBox.getCenter(new THREE.Vector3());
    const minY = scaledBox.min.y;
    const targetClearanceY = this.pedestalHeight + 0.04;
    object.position.x -= center.x;
    object.position.z -= center.z;
    object.position.y += targetClearanceY - minY;
    object.updateMatrixWorld(true);

    const finalBox = new THREE.Box3().setFromObject(object);
    const finalCenter = finalBox.getCenter(new THREE.Vector3());
    const finalSize = finalBox.getSize(new THREE.Vector3());
    const boundingR = Math.max(0.22, finalSize.length() * 0.5);

    this.group.visible = true;
    return {
      target: [finalCenter.x, finalCenter.y, finalCenter.z],
      radius: Math.max(0.95, Math.min(3.4, boundingR * 2.55)),
      theta: 0.72,
      phi: 1.26,
    };
  }

  public clear(): void {
    if (this.currentDispose) {
      this.currentDispose();
      this.currentDispose = null;
    }
    while (this.contentHolder.children.length > 0) {
      const child = this.contentHolder.children[0];
      this.contentHolder.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
    }
    this.group.visible = false;
  }

  public dispose(): void {
    this.clear();
    this.pedestalMat.dispose();
    this.trimRingMat.dispose();
  }
}
