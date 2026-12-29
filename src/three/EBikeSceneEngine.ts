import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CAMERA_PRESETS, MODEL_META } from '../data/models';
import { getPartCatalogEntry } from '../data/partCatalog';
import { layoutCalloutLabels, type RawProjectedAnchor } from '../logic/labelLayout';
import {
  computeUnionBox,
  mergeClosestColliderBoxes,
  resolvePartMovement,
  type PhysicsPartSnapshot,
  type Vec3,
} from '../logic/partPhysics';
import {
  clampPhi,
  clampRadius,
  computeWheelSpinDelta,
  dampScalar,
  stepDriveSpeed,
} from '../logic/studioMath';
import type {
  BikeCompartmentMeta,
  BikeModelId,
  BikePartMeta,
  CameraPreset,
  CollisionFeedback,
  DragAxisMode,
  LabelMode,
  LocalBoxBounds,
  MechanicalFitRule,
  PartCategory,
  ProjectedCallout,
  RegisteredPart,
  SceneMetrics,
} from '../types/studio';
import { buildAVReverseTrike } from './builders/buildAVReverseTrike';
import { buildAWWCargoMoped } from './builders/buildAWWCargoMoped';
import { buildBigniuChopper } from './builders/buildBigniuChopper';
import { buildGekkoTrike } from './builders/buildGekkoTrike';
import { buildMT1DirtBike } from './builders/buildMT1DirtBike';
import { buildS7Moped } from './builders/buildS7Moped';
import { buildStealthTrike } from './builders/buildStealthTrike';
import { buildStructuralWheel00 } from './builders/buildStructuralWheel00';
import { buildTamobykeT73 } from './builders/buildTamobykeT73';
import { buildVergeTS } from './builders/buildVergeTS';
import {
  smoothstep01,
  type BuildContext,
  type CompartmentTargetSpec,
  type LabelAnchorSpec,
  type PartCostAndSubcomponents,
  type SteeringTargetSpec,
  type SubgroupExplodeSpec,
  type Vec3Tuple,
  type WheelViewState,
} from './geometryHelpers';
import {
  createStudioMaterials,
  disposeStudioMaterials,
  type StudioMaterialLibrary,
} from './materials';
import { createContactShadowTexture } from './textures';

const _rightVec = new THREE.Vector3();
const _upVec = new THREE.Vector3();
const _mouseNdc = new THREE.Vector2();
const _camDir = new THREE.Vector3();
const _planeIntersect = new THREE.Vector3();
const _tmpBox = new THREE.Box3();
const _zeroVec = new THREE.Vector3(0, 0, 0);
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _vC = new THREE.Vector3();
const _steerAxis = new THREE.Vector3();
const _steerPivot = new THREE.Vector3();
const _steerQuat = new THREE.Quaternion();
const _projWorld = new THREE.Vector3();
const _projNdc = new THREE.Vector3();
const _projDirWorld = new THREE.Vector3();
const _projBiasNdc = new THREE.Vector3();
const _guideColor = new THREE.Color();

const CATEGORY_GUIDE_HEX: Record<PartCategory, number> = {
  Chassis: 0xf97316,
  Bodywork: 0x10b981,
  'Custom 2-Seater': 0x14b8a6,
  Powertrain: 0x38bdf8,
  Suspension: 0x60a5fa,
  Wheels: 0xf59e0b,
  Cockpit: 0xa78bfa,
  Lighting: 0xfbbf24,
  Drivetrain: 0xf43f5e,
  Accessories: 0x94a3b8,
};

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      (probeCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export interface EngineCallbacks {
  onPartsChanged: (parts: BikePartMeta[]) => void;
  onPartSelected: (partId: string | null) => void;
  onSpeedChanged: (speedMph: number) => void;
  onMetricsChanged: (metrics: SceneMetrics) => void;
  onLabelsProjected?: (callouts: ProjectedCallout[]) => void;
  onCompartmentsChanged?: (compartments: BikeCompartmentMeta[]) => void;
  onCollisionChanged?: (feedback: CollisionFeedback) => void;
  onAnyPartMovedChanged?: (hasMoved: boolean) => void;
  onContextLost?: (lost: boolean) => void;
}

export class EBikeSceneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private pmremEnvTexture: THREE.Texture | null = null;
  private materials: StudioMaterialLibrary;
  private contactShadowMat: THREE.MeshBasicMaterial;
  private contactShadowTex: THREE.Texture;
  private contactDisc: THREE.Mesh;
  private floorMesh: THREE.Mesh;
  private gridHelper: THREE.GridHelper;
  private guideLines: THREE.LineSegments;
  private guideLinesMat: THREE.LineDashedMaterial;
  private gltfLoader = new GLTFLoader();
  private loadGeneration = 0;

  private bikeRoot: THREE.Group | null = null;
  private partRegistry: RegisteredPart[] = [];
  private frontWheelSpinGroups: THREE.Group[] = [];
  private rearWheelSpinGroup: THREE.Group | null = null;
  private extraFrontSpinGroups: Array<{ group: THREE.Group; speedScale: number }> = [];
  private extraRearSpinGroups: Array<{ group: THREE.Group; speedScale: number }> = [];
  private animatedCallbacks: Array<
    (dt: number, elapsedSec: number, speedMph: number, maxSpeed: number) => void
  > = [];
  private explodeCallbacks: Array<(ratio: number) => void> = [];
  private viewStateCallbacks: Array<(state: WheelViewState) => void> = [];
  private subgroupExplodes: SubgroupExplodeSpec[] = [];
  private labelAnchors: LabelAnchorSpec[] = [];
  private labelMode: LabelMode = 'off';
  private labelsRightInset = 16;
  private labelsDirty = true;
  private lastProjectedSignature = '';
  private elapsedSimSec = 0;
  private crankSpinGroup: THREE.Group | null = null;
  private pedalCounterGroups: THREE.Group[] = [];
  private headlightBeam: THREE.Mesh | null = null;
  private headlightPointLight: THREE.PointLight | null = null;
  private headlightLensMeshes: THREE.Mesh[] = [];
  private taillightLensMeshes: THREE.Mesh[] = [];
  private steeringTargets: SteeringTargetSpec[] = [];
  private compartmentTargets: Array<{
    spec: CompartmentTargetSpec;
    goalRatio: number;
    currentRatio: number;
  }> = [];

  private isSoftwareGl: boolean;
  private raycaster = new THREE.Raycaster();

  // State
  private modelId: BikeModelId = 'wheel_00';
  private activePreset: CameraPreset = 'hero';
  private selectedPartId: string | null = null;
  private explodeGoal = 0;
  private explodeCurrent = 0;
  private steerGoalRad = 0;
  private steerCurrentRad = 0;
  private compartmentGlobalGoal = 0;
  private lightsOn = false;
  private driveActive = false;
  private autoRotate = false;
  private wireframeMode = false;
  private twoSeaterMode = false;
  private structuralHubMode = true;
  private structuralCutaway = false;
  private structuralCutawayPlane = new THREE.Plane(new THREE.Vector3(-0.7, -0.7, 0).normalize(), 0.255);
  private structuralCutawayPlanes: [THREE.Plane, THREE.Plane] = [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.34),
  ];
  private structuralSteppedPlanesA: [THREE.Plane, THREE.Plane] = [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.025),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.365),
  ];
  private structuralSteppedPlanesB: [THREE.Plane, THREE.Plane] = [
    new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0.05),
    new THREE.Plane(new THREE.Vector3(0, -1, 0), 0.39),
  ];
  private studioBright = false;
  private collisionEnabled = true;
  private dragAxisMode: DragAxisMode = 'free';
  private currentSpeed = 0;
  private lastReportedSpeed = -1;
  private lastHasMoved = false;

  // Camera state
  private cam = {
    theta: 0.72,
    phi: 1.32,
    radius: 2.95,
    target: new THREE.Vector3(0, 0.58, 0),
    goalTheta: 0.72,
    goalPhi: 1.32,
    goalRadius: 2.95,
    goalTarget: new THREE.Vector3(0, 0.58, 0),
  };

  // Pointer & Part Dragging tracking
  private isDraggingCamera = false;
  private isPanning = false;
  private draggingPartId: string | null = null;
  private wasSelectedBeforeDrag = false;
  private dragPlane = new THREE.Plane();
  private dragStartHitWorld = new THREE.Vector3();
  private dragStartTotalOffset = new THREE.Vector3();
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private pinchStartDist = 0;
  private pinchStartRadius = 2.95;

  // Render scheduling
  private frameId = 0;
  private renderBusy = false;
  private renderDirty = false;
  private lastTimeMs = performance.now();
  private disposed = false;

  constructor(container: HTMLElement, callbacks: EngineCallbacks, initialModel: BikeModelId = 'hubless_09') {
    this.container = container;
    this.callbacks = callbacks;
    this.modelId = initialModel;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0e1015);
    this.scene.fog = new THREE.Fog(0x0e1015, 6.5, 16);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.05, 50);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    // Studio IBL Environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnvTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnvTexture;
    pmrem.dispose();

    // 3-Point Warm/Cool Studio Lighting
    const hemi = new THREE.HemisphereLight(0xf8fafc, 0x1e293b, 0.85);
    this.scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffaf0, 1.35);
    keyLight.position.set(3.5, 5.2, 4.0);
    keyLight.castShadow = !this.isSoftwareGl;
    const shadowSize = this.isSoftwareGl ? 1024 : 2048;
    keyLight.shadow.mapSize.set(shadowSize, shadowSize);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    const d = 2.4;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    this.scene.add(keyLight);

    const overheadSoftbox = new THREE.DirectionalLight(0xe2e8f0, 0.58);
    overheadSoftbox.position.set(-0.6, 6.4, -1.8);
    this.scene.add(overheadSoftbox);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.65);
    rimLight.position.set(-4.0, 2.8, -3.2);
    this.scene.add(rimLight);

    const warmFill = new THREE.DirectionalLight(0xf97316, 0.35);
    warmFill.position.set(-2.2, 1.2, 3.0);
    this.scene.add(warmFill);

    // Floor, radial contact shadow disc & subtle grid
    this.floorMesh = new THREE.Mesh(
      new THREE.CircleGeometry(10, 64),
      new THREE.MeshStandardMaterial({ color: 0x13161c, roughness: 0.85, metalness: 0.12 })
    );
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    this.contactShadowTex = createContactShadowTexture();
    this.contactShadowMat = new THREE.MeshBasicMaterial({
      map: this.contactShadowTex,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.contactDisc = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), this.contactShadowMat);
    this.contactDisc.rotation.x = -Math.PI / 2;
    this.contactDisc.position.y = 0.008;
    this.scene.add(this.contactDisc);

    this.gridHelper = new THREE.GridHelper(8, 24, 0x334155, 0x1e293b);
    this.gridHelper.position.y = 0.02;
    const gridMats = Array.isArray(this.gridHelper.material)
      ? this.gridHelper.material
      : [this.gridHelper.material];
    gridMats.forEach((gm) => {
      gm.transparent = true;
      gm.opacity = 0.3;
    });
    this.scene.add(this.gridHelper);

    // Category-colored dashed assembly guide lines for exploded / moved parts
    this.guideLinesMat = new THREE.LineDashedMaterial({
      vertexColors: true,
      dashSize: 0.045,
      gapSize: 0.028,
      transparent: true,
      opacity: 0.65,
    });
    this.guideLines = new THREE.LineSegments(new THREE.BufferGeometry(), this.guideLinesMat);
    this.guideLines.visible = false;
    this.scene.add(this.guideLines);

    const maxAniso = this.isSoftwareGl
      ? 1
      : Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    this.materials = createStudioMaterials(maxAniso);

    this.bindEvents();
    this.loadModel(this.modelId);
    this.setCameraPreset('hero', true);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.updateCameraTransform();
    this.requestRender();
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('webglcontextlost', this.handleContextLost);
    dom.addEventListener('webglcontextrestored', this.handleContextRestored);
    dom.addEventListener('mousedown', this.handleMouseDown);
    dom.addEventListener('contextmenu', this.handleContextMenu);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('touchstart', this.handleTouchStart, { passive: true });
    dom.addEventListener('touchmove', this.handleTouchMove, { passive: true });
    dom.addEventListener('touchend', this.handleTouchEnd);

    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('resize', this.handleResize);
  }

  private unbindEvents(): void {
    const dom = this.renderer.domElement;
    dom.removeEventListener('webglcontextlost', this.handleContextLost);
    dom.removeEventListener('webglcontextrestored', this.handleContextRestored);
    dom.removeEventListener('mousedown', this.handleMouseDown);
    dom.removeEventListener('contextmenu', this.handleContextMenu);
    dom.removeEventListener('wheel', this.handleWheel);
    dom.removeEventListener('touchstart', this.handleTouchStart);
    dom.removeEventListener('touchmove', this.handleTouchMove);
    dom.removeEventListener('touchend', this.handleTouchEnd);

    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('resize', this.handleResize);
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = () => {
    this.callbacks.onContextLost?.(false);
    this.requestRender();
  };

  private handleContextMenu = (e: MouseEvent) => e.preventDefault();

  private updateNdcFromClient(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _mouseNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _mouseNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  private tryBeginPartDrag(clientX: number, clientY: number): boolean {
    this.updateNdcFromClient(clientX, clientY);
    this.raycaster.setFromCamera(_mouseNdc, this.camera);

    const pickables: THREE.Mesh[] = [];
    this.partRegistry.forEach((p) => {
      if (p.visible) {
        for (const m of p.meshes) {
          if (this.isObjectVisibleInHierarchy(m)) pickables.push(m);
        }
      }
    });
    const hits = this.raycaster.intersectObjects(pickables, false);
    if (hits.length === 0 || !hits[0].object.userData.partId) return false;

    const partId = hits[0].object.userData.partId as string;
    // When assembled (explode ~ 0), drag directly on an already-selected part; leave unselected clicks for orbit/select
    if (this.explodeCurrent <= 0.01 && this.selectedPartId !== partId) return false;

    const part = this.partRegistry.find((p) => p.id === partId);
    if (!part) return false;

    this.draggingPartId = partId;
    this.wasSelectedBeforeDrag = this.selectedPartId === partId;
    this.selectPart(partId, true);

    this.dragStartHitWorld.copy(hits[0].point);
    this.dragStartTotalOffset.copy(part.group.position).sub(part.basePos);

    this.camera.getWorldDirection(_camDir);
    if (this.dragAxisMode === 'free') {
      this.dragPlane.setFromNormalAndCoplanarPoint(_camDir.clone().negate(), this.dragStartHitWorld);
    } else {
      // Plane containing the constrained axis, facing camera as squarely as possible
      const axisVec = new THREE.Vector3(
        this.dragAxisMode === 'x' ? 1 : 0,
        this.dragAxisMode === 'y' ? 1 : 0,
        this.dragAxisMode === 'z' ? 1 : 0
      );
      const ortho = new THREE.Vector3().crossVectors(_camDir, axisVec);
      const planeNormal = new THREE.Vector3().crossVectors(axisVec, ortho);
      if (planeNormal.lengthSq() < 1e-5) {
        planeNormal.copy(_camDir).negate();
      } else {
        planeNormal.normalize();
      }
      this.dragPlane.setFromNormalAndCoplanarPoint(planeNormal, this.dragStartHitWorld);
    }

    this.renderer.domElement.style.cursor = 'move';
    return true;
  }

  private stepPartDrag(clientX: number, clientY: number): void {
    if (!this.draggingPartId) return;
    const part = this.partRegistry.find((p) => p.id === this.draggingPartId);
    if (!part) return;

    this.updateNdcFromClient(clientX, clientY);
    this.raycaster.setFromCamera(_mouseNdc, this.camera);
    if (!this.raycaster.ray.intersectPlane(this.dragPlane, _planeIntersect)) return;

    const delta = _planeIntersect.clone().sub(this.dragStartHitWorld);
    if (this.dragAxisMode === 'x') {
      delta.y = 0;
      delta.z = 0;
    } else if (this.dragAxisMode === 'y') {
      delta.x = 0;
      delta.z = 0;
    } else if (this.dragAxisMode === 'z') {
      delta.x = 0;
      delta.y = 0;
    }

    const desiredTotalOffset: Vec3 = [
      this.dragStartTotalOffset.x + delta.x,
      this.dragStartTotalOffset.y + delta.y,
      this.dragStartTotalOffset.z + delta.z,
    ];

    this.applyPhysicsMoveToPart(part, desiredTotalOffset);
    this.requestRender();
  }

  private buildPhysicsSnapshots(): PhysicsPartSnapshot[] {
    return this.partRegistry.map((p) => {
      const off: Vec3 = [
        p.group.position.x - p.basePos.x,
        p.group.position.y - p.basePos.y,
        p.group.position.z - p.basePos.z,
      ];
      return {
        id: p.id,
        name: p.name,
        visible: p.visible,
        basePos: [p.basePos.x, p.basePos.y, p.basePos.z],
        offset: off,
        localColliders: p.localColliders,
        localUnionBox: p.localUnionBox,
        mechanicalFits: p.mechanicalFits,
      };
    });
  }

  private applyPhysicsMoveToPart(part: RegisteredPart, desiredTotalOffset: Vec3): void {
    const snapshots = this.buildPhysicsSnapshots();
    const res = resolvePartMovement(part.id, desiredTotalOffset, snapshots, {
      collisionEnabled: this.collisionEnabled,
      floorY: 0,
      magneticSnap: true,
    });

    const [rx, ry, rz] = res.resolvedOffset;
    part.manualOffset.set(
      rx - part.explodeVec.x * this.explodeCurrent,
      ry - part.explodeVec.y * this.explodeCurrent,
      rz - part.explodeVec.z * this.explodeCurrent
    );
    part.group.position.set(part.basePos.x + rx, part.basePos.y + ry, part.basePos.z + rz);
    part.isMoved = part.manualOffset.length() > 0.008;
    part.collidingWith = res.blockedByIds;
    part.seatedWith = res.seatedWithIds;

    this.updateGuideLines();
    this.emitCollisionFeedback(part.id, res.blockedByIds, res.seatedWithIds, res.hitFloor);
    this.checkAnyMovedChanged();
  }

  private emitCollisionFeedback(
    movingPartId: string | null,
    blockedByIds: string[],
    seatedWithIds: string[],
    hitFloor: boolean
  ): void {
    this.applyCollisionHighlights(new Set(blockedByIds));
    const blockedByNames = blockedByIds
      .map((id) => this.partRegistry.find((p) => p.id === id)?.name ?? id);
    this.callbacks.onCollisionChanged?.({
      movingPartId,
      blockedByIds,
      blockedByNames,
      seatedWithIds,
      hitFloor,
    });
  }

  private applyCollisionHighlights(blockedSet: Set<string>): void {
    this.partRegistry.forEach((p) => {
      const isBlocked = blockedSet.has(p.id);
      const isSelected = !this.selectedPartId || p.id === this.selectedPartId;
      p.meshes.forEach((m) => {
        if (!m.material) return;
        if (!m.userData.origMat) m.userData.origMat = m.material;
        if (isBlocked) {
          if (!m.userData.collideMat) {
            const collide = (m.userData.origMat as THREE.MeshStandardMaterial).clone();
            collide.color.setHex(0xef4444);
            collide.emissive.setHex(0xdc2626);
            collide.emissiveIntensity = 0.45;
            collide.transparent = true;
            collide.opacity = 0.72;
            m.userData.collideMat = collide;
          }
          m.material = m.userData.collideMat;
        } else if (this.selectedPartId && !isSelected) {
          if (!m.userData.ghostMat) {
            const ghost = (m.userData.origMat as THREE.MeshStandardMaterial).clone();
            ghost.transparent = true;
            ghost.opacity = 0.14;
            ghost.depthWrite = false;
            m.userData.ghostMat = ghost;
          }
          m.material = m.userData.ghostMat;
        } else {
          m.material = m.userData.origMat;
        }
        (m.material as THREE.MeshStandardMaterial).wireframe = this.wireframeMode;
      });
    });

    this.emitViewState();
  }

  private checkAnyMovedChanged(): void {
    const anyMoved = this.partRegistry.some((p) => p.manualOffset.length() > 0.008);
    if (anyMoved !== this.lastHasMoved) {
      this.lastHasMoved = anyMoved;
      this.callbacks.onAnyPartMovedChanged?.(anyMoved);
    }
  }

  private handleMouseDown = (e: MouseEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
    this.lastPointerPos = { x: e.clientX, y: e.clientY };

    if (e.button === 0 && !e.shiftKey && this.tryBeginPartDrag(e.clientX, e.clientY)) {
      return;
    }

    this.isDraggingCamera = true;
    this.isPanning = e.button === 2 || e.shiftKey;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (this.draggingPartId) {
      this.stepPartDrag(e.clientX, e.clientY);
      return;
    }

    if (!this.isDraggingCamera) return;
    const dx = e.clientX - this.lastPointerPos.x;
    const dy = e.clientY - this.lastPointerPos.y;
    this.lastPointerPos = { x: e.clientX, y: e.clientY };

    if (this.isPanning) {
      const panSpeed = 0.0022 * this.cam.goalRadius;
      _rightVec.setFromMatrixColumn(this.camera.matrix, 0);
      _upVec.setFromMatrixColumn(this.camera.matrix, 1);
      this.cam.goalTarget.addScaledVector(_rightVec, -dx * panSpeed);
      this.cam.goalTarget.addScaledVector(_upVec, dy * panSpeed);
    } else {
      this.cam.goalTheta -= dx * 0.0075;
      this.cam.goalPhi = clampPhi(this.cam.goalPhi - dy * 0.0075);
    }
    this.requestRender();
  };

  private handleMouseUp = (e: MouseEvent) => {
    const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);

    if (this.draggingPartId) {
      const draggedId = this.draggingPartId;
      this.draggingPartId = null;
      this.renderer.domElement.style.cursor = '';
      if (moved < 5 && this.wasSelectedBeforeDrag) {
        this.selectPart(null, true);
      } else {
        this.emitParts();
      }
      this.emitCollisionFeedback(draggedId, [], [], false);
      return;
    }

    if (!this.isDraggingCamera) return;
    this.isDraggingCamera = false;
    this.isPanning = false;
    if (moved < 5 && e.button === 0) {
      this.handleRaycastPick(e.clientX, e.clientY);
    }
  };

  private handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    this.cam.goalRadius = clampRadius(this.cam.goalRadius + e.deltaY * 0.0022);
    this.labelsDirty = true;
    this.requestRender();
  };

  private handleTouchStart = (e: TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      this.pointerDownPos = { x: t.clientX, y: t.clientY };
      this.lastPointerPos = { x: t.clientX, y: t.clientY };
      if (!this.tryBeginPartDrag(t.clientX, t.clientY)) {
        this.isDraggingCamera = true;
      }
    } else if (e.touches.length === 2) {
      this.draggingPartId = null;
      this.isDraggingCamera = false;
      this.pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      this.pinchStartRadius = this.cam.goalRadius;
    }
  };

  private handleTouchMove = (e: TouchEvent) => {
    if (e.touches.length === 1 && this.draggingPartId) {
      this.stepPartDrag(e.touches[0].clientX, e.touches[0].clientY);
      return;
    }
    if (e.touches.length === 1 && this.isDraggingCamera) {
      const dx = e.touches[0].clientX - this.lastPointerPos.x;
      const dy = e.touches[0].clientY - this.lastPointerPos.y;
      this.lastPointerPos = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      this.cam.goalTheta -= dx * 0.0085;
      this.cam.goalPhi = clampPhi(this.cam.goalPhi - dy * 0.0085);
      this.requestRender();
    } else if (e.touches.length === 2 && this.pinchStartDist > 0) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scale = this.pinchStartDist / Math.max(10, dist);
      this.cam.goalRadius = clampRadius(this.pinchStartRadius * scale);
      this.requestRender();
    }
  };

  private handleTouchEnd = (e: TouchEvent) => {
    if (this.draggingPartId && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      const moved = Math.hypot(t.clientX - this.pointerDownPos.x, t.clientY - this.pointerDownPos.y);
      const draggedId = this.draggingPartId;
      this.draggingPartId = null;
      if (moved < 8 && this.wasSelectedBeforeDrag) {
        this.selectPart(null, true);
      } else {
        this.emitParts();
      }
      this.emitCollisionFeedback(draggedId, [], [], false);
      return;
    }

    if (this.isDraggingCamera && e.changedTouches.length === 1) {
      const t = e.changedTouches[0];
      const moved = Math.hypot(t.clientX - this.pointerDownPos.x, t.clientY - this.pointerDownPos.y);
      if (moved < 8) this.handleRaycastPick(t.clientX, t.clientY);
    }
    this.isDraggingCamera = false;
  };

  public handleResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.requestRender();
  };

  private disposeBikeGroup(root: THREE.Group): void {
    const sharedMaterials = new Set<THREE.Material>(Object.values(this.materials));
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && !sharedMaterials.has(m)) {
            m.dispose();
          }
        });
        if (mesh.userData.ghostMat && !sharedMaterials.has(mesh.userData.ghostMat)) {
          mesh.userData.ghostMat.dispose();
        }
        if (mesh.userData.collideMat && !sharedMaterials.has(mesh.userData.collideMat)) {
          mesh.userData.collideMat.dispose();
        }
      }
    });
  }

  /**
   * Voxelizes a single curved, diagonal, or annular mesh by binning triangle bounds
   * into grid cells so hollow bays, arches, and spoke interiors remain unobstructed.
   */
  private extractMeshVoxelColliders(
    mesh: THREE.Mesh,
    ox: number,
    oy: number,
    oz: number
  ): LocalBoxBounds[] {
    _tmpBox.setFromObject(mesh);
    if (_tmpBox.isEmpty()) return [];

    const meshMinX = _tmpBox.min.x - ox;
    const meshMinY = _tmpBox.min.y - oy;
    const meshMinZ = _tmpBox.min.z - oz;
    const meshMaxX = _tmpBox.max.x - ox;
    const meshMaxY = _tmpBox.max.y - oy;
    const meshMaxZ = _tmpBox.max.z - oz;

    const sx = meshMaxX - meshMinX;
    const sy = meshMaxY - meshMinY;
    const sz = meshMaxZ - meshMinZ;
    const maxDim = Math.max(sx, sy, sz);

    const geom = mesh.geometry;
    const pos = geom?.getAttribute('position');
    if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
      return [{ min: [meshMinX, meshMinY, meshMinZ], max: [meshMaxX, meshMaxY, meshMaxZ] }];
    }
    // Keep solid rectangular blocks and small brackets as 1 exact solid AABB
    if (!pos || pos.count === 0 || geom.type === 'BoxGeometry' || maxDim <= 0.15) {
      return [{ min: [meshMinX, meshMinY, meshMinZ], max: [meshMaxX, meshMaxY, meshMaxZ] }];
    }

    mesh.updateWorldMatrix(true, false);
    const idx = geom.index;
    const triCount = idx ? Math.floor(idx.count / 3) : Math.floor(pos.count / 3);
    if (triCount <= 0) {
      return [{ min: [meshMinX, meshMinY, meshMinZ], max: [meshMaxX, meshMaxY, meshMaxZ] }];
    }

    const cellSize = Math.max(0.065, maxDim / 8);
    const cellMap = new Map<string, LocalBoxBounds>();

    for (let t = 0; t < triCount; t++) {
      const i0 = idx ? idx.getX(t * 3) : t * 3;
      const i1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;

      _vA.fromBufferAttribute(pos, i0).applyMatrix4(mesh.matrixWorld);
      _vB.fromBufferAttribute(pos, i1).applyMatrix4(mesh.matrixWorld);
      _vC.fromBufferAttribute(pos, i2).applyMatrix4(mesh.matrixWorld);

      const tMinX = Math.min(_vA.x, _vB.x, _vC.x) - ox;
      const tMinY = Math.min(_vA.y, _vB.y, _vC.y) - oy;
      const tMinZ = Math.min(_vA.z, _vB.z, _vC.z) - oz;
      const tMaxX = Math.max(_vA.x, _vB.x, _vC.x) - ox;
      const tMaxY = Math.max(_vA.y, _vB.y, _vC.y) - oy;
      const tMaxZ = Math.max(_vA.z, _vB.z, _vC.z) - oz;

      const cx0 = Math.floor((tMinX - meshMinX) / cellSize);
      const cy0 = Math.floor((tMinY - meshMinY) / cellSize);
      const cz0 = Math.floor((tMinZ - meshMinZ) / cellSize);
      const cx1 = Math.floor((tMaxX - meshMinX) / cellSize);
      const cy1 = Math.floor((tMaxY - meshMinY) / cellSize);
      const cz1 = Math.floor((tMaxZ - meshMinZ) / cellSize);

      for (let ix = cx0; ix <= cx1; ix++) {
        const cMinX = Math.max(tMinX, meshMinX + ix * cellSize);
        const cMaxX = Math.min(tMaxX, meshMinX + (ix + 1) * cellSize);
        for (let iy = cy0; iy <= cy1; iy++) {
          const cMinY = Math.max(tMinY, meshMinY + iy * cellSize);
          const cMaxY = Math.min(tMaxY, meshMinY + (iy + 1) * cellSize);
          for (let iz = cz0; iz <= cz1; iz++) {
            const cMinZ = Math.max(tMinZ, meshMinZ + iz * cellSize);
            const cMaxZ = Math.min(tMaxZ, meshMinZ + (iz + 1) * cellSize);
            const key = `${ix},${iy},${iz}`;
            const cur = cellMap.get(key);
            if (!cur) {
              cellMap.set(key, {
                min: [cMinX, cMinY, cMinZ],
                max: [cMaxX, cMaxY, cMaxZ],
              });
            } else {
              if (cMinX < cur.min[0]) cur.min[0] = cMinX;
              if (cMinY < cur.min[1]) cur.min[1] = cMinY;
              if (cMinZ < cur.min[2]) cur.min[2] = cMinZ;
              if (cMaxX > cur.max[0]) cur.max[0] = cMaxX;
              if (cMaxY > cur.max[1]) cur.max[1] = cMaxY;
              if (cMaxZ > cur.max[2]) cur.max[2] = cMaxZ;
            }
          }
        }
      }
    }

    return Array.from(cellMap.values());
  }

  /**
   * Extracts tight compound AABBs for a part in its local group space (around basePos).
   * Decomposes curved/hollow/diagonal meshes into cell boxes and merges only closest pairs above 44
   * so frame triangles, fenders, and wheel spoke interiors never turn into blocking bricks.
   */
  private extractPartColliders(group: THREE.Group, meshes: THREE.Mesh[]): {
    localColliders: LocalBoxBounds[];
    localUnionBox: LocalBoxBounds;
  } {
    group.updateMatrixWorld(true);
    const ox = group.position.x;
    const oy = group.position.y;
    const oz = group.position.z;

    const boxes: LocalBoxBounds[] = [];
    for (const mesh of meshes) {
      if (mesh.userData.isNonSolidHelper || mesh.userData.isDecal) continue;
      if ((mesh as THREE.InstancedMesh).isInstancedMesh) {
        const inst = mesh as THREE.InstancedMesh;
        if (inst.count <= 0) continue;
        boxes.push(...this.extractMeshVoxelColliders(inst, ox, oy, oz));
        continue;
      }
      boxes.push(...this.extractMeshVoxelColliders(mesh, ox, oy, oz));
    }

    const reduced = mergeClosestColliderBoxes(boxes, 44);
    return {
      localColliders: reduced,
      localUnionBox: computeUnionBox(reduced),
    };
  }

  public loadModel(modelId: BikeModelId): void {
    this.modelId = modelId;
    this.loadGeneration += 1;
    const currentGen = this.loadGeneration;
    if (this.bikeRoot) {
      this.scene.remove(this.bikeRoot);
      this.disposeBikeGroup(this.bikeRoot);
    }

    // Scale contact shadow disc dynamically for wheel showcase vs bikes vs reverse trikes
    const isWheelOnly = modelId === 'wheel_00';
    const isTrike =
      modelId === 'rtrike_06' || modelId === 'rtrike_07' || modelId === 'rtrike_08';
    this.contactDisc.scale.set(isWheelOnly ? 0.52 : isTrike ? 1.12 : 1.0, isWheelOnly ? 0.42 : isTrike ? 1.48 : 1.0, 1.0);

    this.bikeRoot = new THREE.Group();
    this.scene.add(this.bikeRoot);

    this.partRegistry = [];
    this.selectedPartId = null;
    this.draggingPartId = null;
    this.frontWheelSpinGroups = [];
    this.rearWheelSpinGroup = null;
    this.extraFrontSpinGroups = [];
    this.extraRearSpinGroups = [];
    this.animatedCallbacks = [];
    this.explodeCallbacks = [];
    this.viewStateCallbacks = [];
    this.subgroupExplodes = [];
    this.labelAnchors = [];
    this.labelsDirty = true;
    this.lastProjectedSignature = '';
    this.crankSpinGroup = null;
    this.pedalCounterGroups = [];
    this.headlightBeam = null;
    this.headlightPointLight = null;
    this.headlightLensMeshes = [];
    this.taillightLensMeshes = [];
    this.steeringTargets = [];
    this.compartmentTargets = [];
    const cadOverrides: Array<{ partId: string; glbRelPath: string }> = [];

    const ctx: BuildContext = {
      mat: this.materials,
      lightsOn: this.lightsOn,
      twoSeaterMode: this.twoSeaterMode,
      structuralHubMode: this.structuralHubMode,
      cutawayPlane: this.structuralCutawayPlane,
      cutawayPlanes: this.structuralCutawayPlanes,
      cutawaySteppedPlanes: [this.structuralSteppedPlanesA, this.structuralSteppedPlanesB],
      getLightsOn: () => this.lightsOn,
      getCutawayOn: () => this.structuralCutaway,
      addExplodeCallback: (fn) => {
        this.explodeCallbacks.push(fn);
      },
      addViewStateCallback: (fn) => {
        this.viewStateCallbacks.push(fn);
      },
      registerPart: (
        id: string,
        name: string,
        category: PartCategory,
        desc: string,
        group: THREE.Group,
        explodeVec: Vec3Tuple,
        mechanicalFits: Record<string, MechanicalFitRule> = {},
        details?: PartCostAndSubcomponents
      ) => {
        const meshes: THREE.Mesh[] = [];
        group.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.userData.partId = id;
            meshes.push(mesh);
          }
        });

        this.bikeRoot!.add(group);
        const { localColliders, localUnionBox } = this.extractPartColliders(group, meshes);
        const catalog = details ?? getPartCatalogEntry(id);
        const subcomponents = catalog?.subcomponents ?? [];
        const priceUsd = catalog?.priceUsd ?? 0;

        this.partRegistry.push({
          id,
          name,
          category,
          desc,
          priceUsd,
          subcomponents,
          group,
          basePos: group.position.clone(),
          explodeVec: new THREE.Vector3(explodeVec[0], explodeVec[1], explodeVec[2]),
          manualOffset: new THREE.Vector3(0, 0, 0),
          localColliders,
          localUnionBox,
          mechanicalFits,
          visible: true,
          isMoved: false,
          collidingWith: [],
          seatedWith: [],
          meshes,
        });
      },
      setFrontWheelSpin: (g) => {
        this.frontWheelSpinGroups.push(g);
      },
      setRearWheelSpin: (g) => {
        this.rearWheelSpinGroup = g;
      },
      addFrontWheelSpin: (g, speedScale = 1) => {
        this.extraFrontSpinGroups.push({ group: g, speedScale });
      },
      addRearWheelSpin: (g, speedScale = 1) => {
        this.extraRearSpinGroups.push({ group: g, speedScale });
      },
      addAnimatedCallback: (fn) => {
        this.animatedCallbacks.push(fn);
      },
      addSteeringTarget: (spec) => {
        this.steeringTargets.push(spec);
      },
      addCompartmentTarget: (spec) => {
        this.compartmentTargets.push({
          spec,
          goalRatio: this.compartmentGlobalGoal,
          currentRatio: this.compartmentGlobalGoal,
        });
      },
      addLabelAnchor: (spec) => {
        this.labelAnchors.push(spec);
      },
      addSubgroupExplode: (spec) => {
        this.subgroupExplodes.push(spec);
      },
      setCrankSpin: (g) => {
        this.crankSpinGroup = g;
      },
      addPedalCounter: (g) => {
        this.pedalCounterGroups.push(g);
      },
      addHeadlightLens: (m) => {
        this.headlightLensMeshes.push(m);
      },
      addTaillightLens: (m) => {
        this.taillightLensMeshes.push(m);
      },
      setHeadlightBeam: (beam, light) => {
        this.headlightBeam = beam;
        this.headlightPointLight = light;
      },
      registerCadGlbOverride: (partId, glbRelPath) => {
        cadOverrides.push({ partId, glbRelPath });
      },
    };

    if (modelId === 'wheel_00') buildStructuralWheel00(ctx);
    else if (modelId === 'scrambler_01') buildTamobykeT73(ctx);
    else if (modelId === 'cruiser_02') buildBigniuChopper(ctx);
    else if (modelId === 'moped_03') buildS7Moped(ctx);
    else if (modelId === 'pitbike_04') buildMT1DirtBike(ctx);
    else if (modelId === 'cargo_05') buildAWWCargoMoped(ctx);
    else if (modelId === 'rtrike_06') buildAVReverseTrike(ctx);
    else if (modelId === 'rtrike_07') buildStealthTrike(ctx);
    else if (modelId === 'hubless_09') buildVergeTS(ctx);
    else buildGekkoTrike(ctx);

    // Preserve active explode offset, steering angle & compartment state immediately on rebuild
    this.applyExplodePose(this.explodeCurrent);
    this.applySteeringPose(this.steerCurrentRad);
    this.applyCompartmentPoses();

    this.applyLightState();
    this.applyWireframeState();
    this.syncCutawayPlaneToWheel();
    this.emitViewState();
    this.setCameraPreset(this.activePreset, false);
    this.updateGuideLines();
    this.emitParts();
    this.emitCompartments();
    this.callbacks.onPartSelected(null);
    this.emitCollisionFeedback(null, [], [], false);
    this.checkAnyMovedChanged();
    this.emitMetrics();
    this.requestRender();

    // Non-blocking hybrid CAD GLB override loading (falls back cleanly to procedural meshes if absent)
    if (cadOverrides.length > 0 && !this.disposed) {
      for (const override of cadOverrides) {
        void this.tryLoadCadGlbOverride(override.partId, override.glbRelPath, currentGen);
      }
    }
  }

  private async tryLoadCadGlbOverride(
    partId: string,
    glbRelPath: string,
    expectedGen: number
  ): Promise<void> {
    const cleanRel = glbRelPath.replace(/^\/+/, '');
    const baseUrl = import.meta.env.BASE_URL || '/';
    const url = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}${cleanRel}`;

    try {
      const head = await fetch(url, { method: 'HEAD' });
      if (!head.ok) return;
      const gltf = await this.gltfLoader.loadAsync(url);
      if (this.disposed || this.loadGeneration !== expectedGen) {
        this.disposeBikeGroup(gltf.scene);
        return;
      }

      const part = this.partRegistry.find((p) => p.id === partId);
      if (!part) {
        this.disposeBikeGroup(gltf.scene);
        return;
      }

      const steerCarrier = this.steeringTargets.find((t) => t.group.parent === part.group)?.group;
      const hostGroup = steerCarrier ?? part.group;

      // Remove procedural visual meshes while preserving group/steering carrier transform
      const oldMeshes = [...part.meshes];
      for (const old of oldMeshes) {
        old.removeFromParent();
        old.geometry?.dispose();
        if (old.userData.ghostMat) (old.userData.ghostMat as THREE.Material).dispose();
        if (old.userData.collideMat) (old.userData.collideMat as THREE.Material).dispose();
      }

      const nextMeshes: THREE.Mesh[] = [];
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.userData.partId = partId;
          mesh.userData.origMat = mesh.material;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          nextMeshes.push(mesh);
        }
      });

      hostGroup.add(gltf.scene);
      part.meshes = nextMeshes;
      const { localColliders, localUnionBox } = this.extractPartColliders(part.group, nextMeshes);
      part.localColliders = localColliders;
      part.localUnionBox = localUnionBox;

      this.selectPart(this.selectedPartId, true);
      this.applyWireframeState();
      this.emitMetrics();
      this.requestRender();
    } catch {
      // Static asset absent or offline — keep procedural mesh intact with zero disruption
    }
  }

  private triggerBlobDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Exports the active assembled e-bike/trike 3D model as a binary `.glb` file.
   */
  public async exportActiveModelGLB(): Promise<boolean> {
    if (!this.bikeRoot) return false;
    const exporter = new GLTFExporter();
    try {
      const result = await exporter.parseAsync(this.bikeRoot, { binary: true });
      if (result instanceof ArrayBuffer) {
        const blob = new Blob([result], { type: 'model/gltf-binary' });
        this.triggerBlobDownload(blob, `${this.modelId}.glb`);
        return true;
      }
      const jsonBlob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
      this.triggerBlobDownload(jsonBlob, `${this.modelId}.gltf`);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Exports the currently selected (or explicitly specified) part assembly as a binary `.stl` mesh.
   */
  public exportSelectedPartSTL(partId?: string | null): boolean {
    const targetId = partId ?? this.selectedPartId;
    if (!targetId) return false;
    const part = this.partRegistry.find((p) => p.id === targetId);
    if (!part) return false;
    try {
      const exporter = new STLExporter();
      const buffer = exporter.parse(part.group, { binary: true });
      const blob = new Blob([buffer as unknown as BlobPart], { type: 'application/sla' });
      this.triggerBlobDownload(blob, `${part.id}.stl`);
      return true;
    } catch {
      return false;
    }
  }

  private applyExplodePose(ratio: number, dampManualDt = 0): void {
    const isWheelOnly = this.modelId === 'wheel_00';
    const macroRatio = isWheelOnly ? ratio : smoothstep01(0.0, 0.58, ratio);
    const detailRatio = isWheelOnly ? ratio : smoothstep01(0.38, 1.0, ratio);

    if (this.bikeRoot) {
      this.bikeRoot.position.y = isWheelOnly ? 0 : 0.34 * macroRatio;
    }
    const baseShadow = this.studioBright ? 0.35 : 0.55;
    this.contactShadowMat.opacity = baseShadow * (1 - 0.58 * macroRatio);

    this.partRegistry.forEach((p) => {
      if (this.explodeGoal === 0 && dampManualDt > 0) {
        p.manualOffset.lerp(_zeroVec, Math.min(1, dampManualDt * 12));
      }
      p.group.position
        .copy(p.basePos)
        .addScaledVector(p.explodeVec, macroRatio)
        .add(p.manualOffset);
    });

    for (const sub of this.subgroupExplodes) {
      const f = sub.stage === 'macro' ? macroRatio : detailRatio;
      sub.group.position.set(
        sub.restPos[0] + sub.offset[0] * f,
        sub.restPos[1] + sub.offset[1] * f,
        sub.restPos[2] + sub.offset[2] * f
      );
    }

    this.explodeCallbacks.forEach((cb) => cb(ratio));
    this.syncCutawayPlaneToWheel();
    this.emitViewState();
    this.labelsDirty = true;
  }

  private isObjectVisibleInHierarchy(obj: THREE.Object3D): boolean {
    let cur: THREE.Object3D | null = obj;
    while (cur && cur !== this.scene) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  private emitViewState(): void {
    if (this.viewStateCallbacks.length === 0) return;
    let maxCompOpen = 0;
    for (const c of this.compartmentTargets) {
      if (c.currentRatio > maxCompOpen) maxCompOpen = c.currentRatio;
    }
    const state: WheelViewState = {
      cutawayOn: this.structuralCutaway,
      explodeRatio: this.explodeCurrent,
      compartmentOpen: maxCompOpen,
      lightsOn: this.lightsOn,
      selectedPartId: this.selectedPartId,
    };
    for (const cb of this.viewStateCallbacks) {
      cb(state);
    }
  }

  private updateGuideLines(): void {
    const show = this.explodeCurrent > 0.015 || this.partRegistry.some((p) => p.manualOffset.length() > 0.01);
    this.guideLines.visible = show;
    if (!show) return;

    const liftY = this.bikeRoot ? this.bikeRoot.position.y : 0;
    const positions: number[] = [];
    const colors: number[] = [];
    for (const p of this.partRegistry) {
      if (!p.visible) continue;
      const cx = (p.localUnionBox.min[0] + p.localUnionBox.max[0]) * 0.5;
      const cy = (p.localUnionBox.min[1] + p.localUnionBox.max[1]) * 0.5;
      const cz = (p.localUnionBox.min[2] + p.localUnionBox.max[2]) * 0.5;

      const homeX = p.basePos.x + cx;
      const homeY = p.basePos.y + cy + liftY;
      const homeZ = p.basePos.z + cz;
      const curX = p.group.position.x + cx;
      const curY = p.group.position.y + cy + liftY;
      const curZ = p.group.position.z + cz;

      if (Math.hypot(curX - homeX, curY - homeY, curZ - homeZ) > 0.02) {
        positions.push(homeX, homeY, homeZ, curX, curY, curZ);
        _guideColor.setHex(CATEGORY_GUIDE_HEX[p.category] ?? 0xf97316);
        colors.push(
          _guideColor.r,
          _guideColor.g,
          _guideColor.b,
          _guideColor.r,
          _guideColor.g,
          _guideColor.b
        );
      }
    }
    this.guideLines.geometry.dispose();
    const nextGeo = new THREE.BufferGeometry();
    nextGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    nextGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    this.guideLines.geometry = nextGeo;
    this.guideLines.computeLineDistances();
  }

  private emitParts(): void {
    this.callbacks.onPartsChanged(
      this.partRegistry.map(
        ({ id, name, category, desc, priceUsd, subcomponents, visible, isMoved, collidingWith, seatedWith }) => ({
          id,
          name,
          category,
          desc,
          priceUsd,
          subcomponents,
          visible,
          isMoved,
          collidingWith,
          seatedWith,
          compartments: this.compartmentTargets
            .filter((c) => c.spec.partId === id)
            .map((c) => ({
              id: c.spec.id,
              partId: c.spec.partId,
              label: c.spec.label,
              openRatio: c.goalRatio,
              maxAngleDeg: Math.round((c.spec.maxAngleRad * 180) / Math.PI),
              motionType: c.spec.motionType,
            })),
        })
      )
    );
  }

  private emitCompartments(): void {
    this.callbacks.onCompartmentsChanged?.(
      this.compartmentTargets.map((c) => ({
        id: c.spec.id,
        partId: c.spec.partId,
        label: c.spec.label,
        openRatio: c.goalRatio,
        maxAngleDeg: Math.round((c.spec.maxAngleRad * 180) / Math.PI),
        motionType: c.spec.motionType,
      }))
    );
  }

  public setAllCompartmentsOpen(ratio: number): void {
    const clamped = Math.max(0, Math.min(1, ratio));
    this.compartmentGlobalGoal = clamped;
    for (const c of this.compartmentTargets) {
      c.goalRatio = clamped;
    }
    this.emitCompartments();
    this.emitParts();
    this.requestRender();
  }

  public toggleCompartment(compartmentId: string): void {
    const target = this.compartmentTargets.find((c) => c.spec.id === compartmentId);
    if (!target) return;
    target.goalRatio = target.goalRatio > 0.5 ? 0 : 1;
    this.emitCompartments();
    this.emitParts();
    this.requestRender();
  }

  private applyCompartmentPoses(): void {
    for (const c of this.compartmentTargets) {
      const r = c.currentRatio;
      const { spec } = c;
      if (spec.motionType === 'slide' && spec.slideVec) {
        spec.group.position.set(
          spec.restPos[0] + spec.slideVec[0] * r,
          spec.restPos[1] + spec.slideVec[1] * r,
          spec.restPos[2] + spec.slideVec[2] * r
        );
      } else {
        const angle = r * spec.maxAngleRad;
        _steerAxis.set(spec.axisLocal[0], spec.axisLocal[1], spec.axisLocal[2]);
        _steerQuat.setFromAxisAngle(_steerAxis, angle);
        spec.group.quaternion.copy(_steerQuat);

        _steerPivot.set(spec.pivotLocal[0], spec.pivotLocal[1], spec.pivotLocal[2]);
        spec.group.position
          .copy(_steerPivot)
          .applyQuaternion(_steerQuat)
          .negate()
          .add(_steerPivot)
          .add(_vA.set(spec.restPos[0], spec.restPos[1], spec.restPos[2]));
      }
    }
    this.emitViewState();
    this.labelsDirty = true;
  }

  private emitMetrics(): void {
    let meshCount = 0;
    let triangleCount = 0;
    this.partRegistry.forEach((p) => {
      p.meshes.forEach((m) => {
        meshCount += 1;
        const idx = m.geometry.index;
        const baseTris = idx
          ? Math.floor(idx.count / 3)
          : m.geometry.attributes.position
            ? Math.floor(m.geometry.attributes.position.count / 3)
            : 0;
        const mult = (m as THREE.InstancedMesh).isInstancedMesh
          ? Math.max(0, (m as THREE.InstancedMesh).count)
          : 1;
        triangleCount += baseTris * mult;
      });
    });

    this.callbacks.onMetricsChanged({
      modelId: this.modelId,
      partCount: this.partRegistry.length,
      meshCount,
      triangleCount,
      drawCalls: this.renderer.info.render.calls || meshCount,
      isSoftwareGl: this.isSoftwareGl,
    });
  }

  public selectPart(partId: string | null, forceExact = false): void {
    this.selectedPartId = forceExact ? partId : this.selectedPartId === partId ? null : partId;

    this.partRegistry.forEach((p) => {
      const isSelected = !this.selectedPartId || p.id === this.selectedPartId;
      p.meshes.forEach((m) => {
        if (!m.material) return;
        if (!m.userData.origMat) m.userData.origMat = m.material;
        if (this.selectedPartId) {
          if (isSelected) {
            m.material = m.userData.origMat;
          } else {
            if (!m.userData.ghostMat) {
              const ghost = (m.userData.origMat as THREE.MeshStandardMaterial).clone();
              ghost.transparent = true;
              ghost.opacity = 0.14;
              ghost.depthWrite = false;
              m.userData.ghostMat = ghost;
            }
            m.material = m.userData.ghostMat;
          }
        } else {
          m.material = m.userData.origMat;
        }
        (m.material as THREE.MeshStandardMaterial).wireframe = this.wireframeMode;
      });
    });

    this.emitViewState();

    this.callbacks.onPartSelected(this.selectedPartId);
    this.labelsDirty = true;
    this.requestRender();
  }

  public setLabelMode(mode: LabelMode): void {
    if (this.labelMode === mode) return;
    this.labelMode = mode;
    this.labelsDirty = true;
    this.lastProjectedSignature = '';
    if (mode === 'off') {
      this.callbacks.onLabelsProjected?.([]);
    }
    this.requestRender();
  }

  public setLabelsRightInset(insetPx: number): void {
    const next = Math.max(16, Math.round(insetPx));
    if (this.labelsRightInset === next) return;
    this.labelsRightInset = next;
    this.labelsDirty = true;
    this.lastProjectedSignature = '';
    this.requestRender();
  }

  private emitProjectedLabels(): void {
    if (!this.callbacks.onLabelsProjected) return;
    if (this.labelMode === 'off') return;

    const width = this.renderer.domElement.clientWidth;
    const height = this.renderer.domElement.clientHeight;
    if (width < 120 || height < 120) return;

    const partById = new Map<string, RegisteredPart>();
    for (const p of this.partRegistry) {
      partById.set(p.id, p);
    }

    // Track which parts already registered explicit 'part' or 'subpart' anchors
    const hasExplicitPartAnchor = new Set<string>();
    const subpartsByPart = new Map<string, LabelAnchorSpec[]>();
    for (const a of this.labelAnchors) {
      if (a.tier === 'part') hasExplicitPartAnchor.add(a.partId);
      else {
        const list = subpartsByPart.get(a.partId) ?? [];
        list.push(a);
        subpartsByPart.set(a.partId, list);
      }
    }

    const candidates: Array<{
      id: string;
      partId: string;
      tier: 'part' | 'subpart';
      label: string;
      detail?: string;
      priceUsd?: number;
      category: PartCategory;
      targetObject: THREE.Object3D;
      localOffset: Vec3Tuple;
      leaderDir?: Vec3Tuple;
    }> = [];

    const selectedSubs = this.selectedPartId ? subpartsByPart.get(this.selectedPartId) : undefined;
    const focusSubpartsOnly =
      this.labelMode === 'parts' && Boolean(this.selectedPartId && selectedSubs && selectedSubs.length > 0);

    // 1. Add top-level part anchors (explicit or auto-centroid fallback)
    if (!focusSubpartsOnly) {
      for (const p of this.partRegistry) {
        if (!p.visible) continue;
        // In detailed mode, replace parent pill with its granular sub-part pills when available
        if (this.labelMode === 'detailed' && (subpartsByPart.get(p.id)?.length ?? 0) > 0) {
          continue;
        }
        if (hasExplicitPartAnchor.has(p.id)) {
          const explicit = this.labelAnchors.find((a) => a.partId === p.id && a.tier === 'part');
          if (explicit) {
            candidates.push({
              ...explicit,
              priceUsd: p.priceUsd,
              detail: explicit.detail ?? p.desc,
            });
          }
        } else {
          const cx = (p.localUnionBox.min[0] + p.localUnionBox.max[0]) * 0.5;
          const cy = (p.localUnionBox.min[1] + p.localUnionBox.max[1]) * 0.5;
          const cz = (p.localUnionBox.min[2] + p.localUnionBox.max[2]) * 0.5;
          candidates.push({
            id: `${p.id}_auto_part`,
            partId: p.id,
            tier: 'part',
            label: p.name,
            detail: p.desc,
            priceUsd: p.priceUsd,
            category: p.category,
            targetObject: p.group,
            localOffset: [cx, cy, cz],
          });
        }
      }
    }

    // 2. Add granular sub-part anchors (for selected part in 'parts' mode, or all parts in 'detailed' mode)
    if (focusSubpartsOnly && selectedSubs) {
      const selPart = partById.get(this.selectedPartId!);
      if (selPart?.visible) {
        for (const a of selectedSubs) {
          candidates.push({
            ...a,
            priceUsd: selPart.priceUsd,
          });
        }
      }
    } else if (this.labelMode === 'detailed') {
      for (const a of this.labelAnchors) {
        if (a.tier !== 'subpart') continue;
        const owner = partById.get(a.partId);
        if (!owner?.visible) continue;
        candidates.push({
          ...a,
          priceUsd: owner.priceUsd,
        });
      }
    }

    this.scene.updateMatrixWorld(true);
    const rawProjected: RawProjectedAnchor[] = [];

    for (const c of candidates) {
      if (!this.isObjectVisibleInHierarchy(c.targetObject)) continue;
      _projWorld.set(c.localOffset[0], c.localOffset[1], c.localOffset[2]);
      c.targetObject.localToWorld(_projWorld);
      _projNdc.copy(_projWorld).project(this.camera);

      // Cull points behind the camera or well outside frustum
      if (_projNdc.z < -1 || _projNdc.z > 1) continue;
      const sx = (_projNdc.x * 0.5 + 0.5) * width;
      const sy = (-_projNdc.y * 0.5 + 0.5) * height;
      if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

      let biasX: number | undefined;
      let biasY: number | undefined;
      if (c.leaderDir) {
        _projDirWorld
          .copy(_projWorld)
          .add(_vC.set(c.leaderDir[0] * 0.12, c.leaderDir[1] * 0.12, c.leaderDir[2] * 0.12));
        _projBiasNdc.copy(_projDirWorld).project(this.camera);
        biasX = (_projBiasNdc.x * 0.5 + 0.5) * width - sx;
        biasY = (-_projBiasNdc.y * 0.5 + 0.5) * height - sy;
      }

      const isSelected = Boolean(this.selectedPartId && c.partId === this.selectedPartId);
      const isDimmed = Boolean(this.selectedPartId && c.partId !== this.selectedPartId);

      rawProjected.push({
        id: c.id,
        partId: c.partId,
        tier: c.tier,
        label: c.label,
        detail: c.detail,
        priceUsd: c.priceUsd,
        category: c.category,
        anchorX: sx,
        anchorY: sy,
        biasX,
        biasY,
        depth: _projNdc.z,
        selected: isSelected,
        dimmed: isDimmed,
      });
    }

    // On narrow mobile screens in detailed mode, keep the closest/selected 20 callouts crisp
    const maxLabels = width < 640 ? 20 : 48;
    let activeRaw = rawProjected;
    if (activeRaw.length > maxLabels) {
      activeRaw = [...activeRaw]
        .sort((a, b) => Number(b.selected) - Number(a.selected) || a.depth - b.depth)
        .slice(0, maxLabels);
    }

    const laidOut = layoutCalloutLabels(activeRaw, {
      width,
      height,
      marginTop: 18,
      marginBottom: 82,
      marginLeft: 16,
      marginRight: this.labelsRightInset,
    });

    const sig = laidOut
      .map((l) => `${l.id}:${Math.round(l.anchorX)},${Math.round(l.anchorY)},${Math.round(l.labelX)},${Math.round(l.labelY)},${l.selected ? 1 : 0}`)
      .join('|');
    if (sig !== this.lastProjectedSignature) {
      this.lastProjectedSignature = sig;
      this.callbacks.onLabelsProjected(laidOut);
    }
    this.labelsDirty = false;
  }

  public togglePartVisibility(partId: string): void {
    const part = this.partRegistry.find((p) => p.id === partId);
    if (!part) return;
    part.visible = !part.visible;
    part.group.visible = part.visible;
    this.updateGuideLines();
    this.emitParts();
    this.labelsDirty = true;
    this.requestRender();
  }

  public setExplodeAmount(percent: number): void {
    const prevGoal = this.explodeGoal;
    this.explodeGoal = Math.max(0, Math.min(1, percent / 100));
    const delta = this.explodeGoal - prevGoal;
    if (Math.abs(delta) > 1e-4) {
      const zoomSpan = this.modelId === 'wheel_00' ? 0.55 : 0.92;
      this.cam.goalRadius = clampRadius(this.cam.goalRadius + delta * zoomSpan);
      if (this.modelId !== 'wheel_00') {
        this.cam.goalTarget.y += delta * 0.24;
      }
    }
    if (this.explodeGoal === 0) {
      // Assembling to 0% smoothly clears manual drag offsets back into mechanical sockets
      this.partRegistry.forEach((p) => {
        p.manualOffset.set(0, 0, 0);
        p.isMoved = false;
        p.collidingWith = [];
      });
      this.emitCollisionFeedback(null, [], [], false);
      this.checkAnyMovedChanged();
      this.emitParts();
    }
    this.labelsDirty = true;
    this.requestRender();
  }

  public setDragAxisMode(mode: DragAxisMode): void {
    this.dragAxisMode = mode;
  }

  public setCollisionEnabled(enabled: boolean): void {
    this.collisionEnabled = enabled;
  }

  /**
   * Steers front fork, handlebars, front wheel(s), fenders, and trike kingpins
   * around each model's true kinematic steering axes (positive deg = turn left).
   */
  public setSteeringAngle(deg: number): void {
    const clamped = Math.max(-32, Math.min(32, deg));
    this.steerGoalRad = (clamped * Math.PI) / 180;
    this.requestRender();
  }

  private applySteeringPose(steerRad: number): void {
    for (const target of this.steeringTargets) {
      const gain = target.gain ?? 1;
      const angle = steerRad * gain;
      _steerAxis.set(target.axisLocal[0], target.axisLocal[1], target.axisLocal[2]);
      _steerQuat.setFromAxisAngle(_steerAxis, angle);
      target.group.quaternion.copy(_steerQuat);

      _steerPivot.set(target.pivotLocal[0], target.pivotLocal[1], target.pivotLocal[2]);
      target.group.position
        .copy(_steerPivot)
        .applyQuaternion(_steerQuat)
        .negate()
        .add(_steerPivot);
    }
    this.labelsDirty = true;
  }

  public nudgePart(partId: string, dx: number, dy: number, dz: number): void {
    const part = this.partRegistry.find((p) => p.id === partId);
    if (!part) return;

    const currentOff: Vec3 = [
      part.group.position.x - part.basePos.x + dx,
      part.group.position.y - part.basePos.y + dy,
      part.group.position.z - part.basePos.z + dz,
    ];
    this.applyPhysicsMoveToPart(part, currentOff);
    this.emitParts();
    this.requestRender();
  }

  public resetMovedPart(partId: string): void {
    const part = this.partRegistry.find((p) => p.id === partId);
    if (!part) return;
    part.manualOffset.set(0, 0, 0);
    part.isMoved = false;
    part.collidingWith = [];
    this.applyExplodePose(this.explodeCurrent);
    this.updateGuideLines();
    this.emitCollisionFeedback(part.id, [], [], false);
    this.checkAnyMovedChanged();
    this.emitParts();
    this.requestRender();
  }

  public resetAllMovedParts(): void {
    this.partRegistry.forEach((p) => {
      p.manualOffset.set(0, 0, 0);
      p.isMoved = false;
      p.collidingWith = [];
    });
    this.applyExplodePose(this.explodeCurrent);
    this.updateGuideLines();
    this.emitCollisionFeedback(null, [], [], false);
    this.checkAnyMovedChanged();
    this.emitParts();
    this.requestRender();
  }

  private syncCutawayPlaneToWheel(): void {
    const nDiag = new THREE.Vector3(-0.7, -0.7, 0).normalize();
    const nX = new THREE.Vector3(-1, 0, 0);
    const nY = new THREE.Vector3(0, -1, 0);
    const liftY = this.bikeRoot ? this.bikeRoot.position.y : 0;

    let cx = 0;
    let cy = 0.34;
    if (this.modelId !== 'wheel_00') {
      const rw = this.partRegistry.find((p) => p.id.endsWith('_rear_wheel'));
      if (rw) {
        cx = rw.group.position.x;
        cy = rw.group.position.y + liftY;
      } else {
        cx = -0.62;
        cy = 0.34 + liftY;
      }
    }

    this.structuralCutawayPlane.setFromNormalAndCoplanarPoint(
      nDiag,
      new THREE.Vector3(cx + 0.015, cy + 0.015, 0)
    );
    // 90° upper-front quarter-section cutout (x > cx - 0.008 && y > cy - 0.008)
    this.structuralCutawayPlanes[0].setFromNormalAndCoplanarPoint(
      nX,
      new THREE.Vector3(cx - 0.008, cy, 0)
    );
    this.structuralCutawayPlanes[1].setFromNormalAndCoplanarPoint(
      nY,
      new THREE.Vector3(cx, cy - 0.008, 0)
    );
    // Stepped inner planes so Anode (+26mm) & Electrolyte (+52mm) step cleanly inside the cut CF casing
    this.structuralSteppedPlanesA[0].setFromNormalAndCoplanarPoint(
      nX,
      new THREE.Vector3(cx + 0.022, cy, 0)
    );
    this.structuralSteppedPlanesA[1].setFromNormalAndCoplanarPoint(
      nY,
      new THREE.Vector3(cx, cy + 0.022, 0)
    );
    this.structuralSteppedPlanesB[0].setFromNormalAndCoplanarPoint(
      nX,
      new THREE.Vector3(cx + 0.052, cy, 0)
    );
    this.structuralSteppedPlanesB[1].setFromNormalAndCoplanarPoint(
      nY,
      new THREE.Vector3(cx, cy + 0.052, 0)
    );
  }

  public setCameraPreset(presetId: CameraPreset, snapImmediate = false): void {
    const preset = CAMERA_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    this.activePreset = presetId;
    const isWheelOnly = this.modelId === 'wheel_00';
    this.cam.goalTheta = isWheelOnly && presetId === 'hero' ? 0.72 : preset.theta;
    this.cam.goalPhi = isWheelOnly && presetId === 'hero' ? 1.24 : preset.phi;
    this.cam.goalRadius = isWheelOnly ? Math.min(1.12, preset.radius * 0.38) : preset.radius;
    if (isWheelOnly) {
      this.cam.goalTarget.set(0, 0.34, 0);
    } else {
      this.cam.goalTarget.set(preset.target[0], preset.target[1], preset.target[2]);
    }
    if (snapImmediate) {
      this.cam.theta = this.cam.goalTheta;
      this.cam.phi = this.cam.goalPhi;
      this.cam.radius = this.cam.goalRadius;
      this.cam.target.copy(this.cam.goalTarget);
      this.updateCameraTransform();
    }
    this.requestRender();
  }

  public setLights(on: boolean): void {
    this.lightsOn = on;
    this.applyLightState();
    this.emitViewState();
    this.requestRender();
  }

  public setTwoSeater(on: boolean): void {
    if (this.twoSeaterMode === on) return;
    this.twoSeaterMode = on;
    this.loadModel(this.modelId);
  }

  public setStructuralHub(on: boolean): void {
    if (this.structuralHubMode === on) return;
    this.structuralHubMode = on;
    if (!on && this.structuralCutaway) {
      this.structuralCutaway = false;
      this.renderer.localClippingEnabled = false;
    }
    this.loadModel(this.modelId);
  }

  public setStructuralCutaway(on: boolean): void {
    if (this.structuralCutaway === on) return;
    this.structuralCutaway = on;
    this.renderer.localClippingEnabled = on;
    this.syncCutawayPlaneToWheel();
    this.emitViewState();
    this.labelsDirty = true;
    this.requestRender();
  }

  public setDrive(active: boolean): void {
    this.driveActive = active;
    this.requestRender();
  }

  public setAutoRotate(active: boolean): void {
    this.autoRotate = active;
    this.requestRender();
  }

  public setWireframe(on: boolean): void {
    this.wireframeMode = on;
    this.applyWireframeState();
    this.requestRender();
  }

  public setStudioBright(bright: boolean): void {
    this.studioBright = bright;
    if (bright) {
      this.scene.background = new THREE.Color(0xe2e8f0);
      this.scene.fog = new THREE.Fog(0xe2e8f0, 6.5, 16);
      (this.floorMesh.material as THREE.MeshStandardMaterial).color.setHex(0xcbd5e1);
      this.contactShadowMat.opacity = 0.35;
    } else {
      this.scene.background = new THREE.Color(0x0e1015);
      this.scene.fog = new THREE.Fog(0x0e1015, 6.5, 16);
      (this.floorMesh.material as THREE.MeshStandardMaterial).color.setHex(0x13161c);
      this.contactShadowMat.opacity = 0.55;
    }
    this.requestRender();
  }

  private applyLightState(): void {
    if (this.headlightBeam) this.headlightBeam.visible = this.lightsOn;
    if (this.headlightPointLight) this.headlightPointLight.intensity = this.lightsOn ? 2.4 : 0;
    this.headlightLensMeshes.forEach((m) => {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = this.lightsOn ? 2.2 : 0.15;
    });
    this.taillightLensMeshes.forEach((m) => {
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = this.lightsOn ? 2.0 : 0.25;
    });
  }

  private applyWireframeState(): void {
    this.partRegistry.forEach((p) => {
      p.meshes.forEach((m) => {
        if (m.material) {
          (m.material as THREE.MeshStandardMaterial).wireframe = this.wireframeMode;
        }
      });
    });
  }

  private handleRaycastPick(clientX: number, clientY: number): void {
    this.updateNdcFromClient(clientX, clientY);
    this.raycaster.setFromCamera(_mouseNdc, this.camera);

    const pickables: THREE.Mesh[] = [];
    this.partRegistry.forEach((p) => {
      if (p.visible) {
        for (const m of p.meshes) {
          if (this.isObjectVisibleInHierarchy(m)) pickables.push(m);
        }
      }
    });
    const hits = this.raycaster.intersectObjects(pickables, false);
    if (hits.length > 0 && hits[0].object.userData.partId) {
      this.selectPart(hits[0].object.userData.partId as string);
    } else if (this.selectedPartId) {
      this.selectPart(null);
    }
  }

  private updateCameraTransform(): void {
    const sinPhi = Math.sin(this.cam.phi);
    this.camera.position.set(
      this.cam.target.x + this.cam.radius * sinPhi * Math.sin(this.cam.theta),
      this.cam.target.y + this.cam.radius * Math.cos(this.cam.phi),
      this.cam.target.z + this.cam.radius * sinPhi * Math.cos(this.cam.theta)
    );
    this.camera.lookAt(this.cam.target);
  }

  private stepSimulation(dt: number): boolean {
    let needsMoreFrames = false;

    if (this.autoRotate && !this.isDraggingCamera && !this.draggingPartId) {
      this.cam.goalTheta += 0.35 * dt;
      needsMoreFrames = true;
    }

    const camLambda = this.isSoftwareGl ? 18 : 10;
    this.cam.theta = dampScalar(this.cam.theta, this.cam.goalTheta, camLambda, dt);
    this.cam.phi = dampScalar(this.cam.phi, this.cam.goalPhi, camLambda, dt);
    this.cam.radius = dampScalar(this.cam.radius, this.cam.goalRadius, camLambda, dt);
    const tAlpha = 1 - Math.exp(-camLambda * dt);
    this.cam.target.lerp(this.cam.goalTarget, tAlpha);

    if (
      Math.abs(this.cam.theta - this.cam.goalTheta) > 0.0008 ||
      Math.abs(this.cam.phi - this.cam.goalPhi) > 0.0008 ||
      Math.abs(this.cam.radius - this.cam.goalRadius) > 0.001 ||
      this.cam.target.distanceTo(this.cam.goalTarget) > 0.001
    ) {
      needsMoreFrames = true;
    }
    this.updateCameraTransform();

    // Exploded View Interpolation (2-stage macro + axial detail, smooth floor-lift)
    if (Math.abs(this.explodeGoal - this.explodeCurrent) > 0.0008) {
      this.explodeCurrent = dampScalar(this.explodeCurrent, this.explodeGoal, 11, dt);
      if (Math.abs(this.explodeGoal - this.explodeCurrent) <= 0.0015) {
        this.explodeCurrent = this.explodeGoal;
      } else {
        needsMoreFrames = true;
      }
      this.applyExplodePose(this.explodeCurrent, dt);
      this.updateGuideLines();
    }

    // Damped Mechanical Steering (applies equally cleanly in 1-seater and 2-seater modes)
    if (Math.abs(this.steerGoalRad - this.steerCurrentRad) > 0.0006) {
      this.steerCurrentRad = dampScalar(this.steerCurrentRad, this.steerGoalRad, 14, dt);
      if (Math.abs(this.steerGoalRad - this.steerCurrentRad) <= 0.0012) {
        this.steerCurrentRad = this.steerGoalRad;
      } else {
        needsMoreFrames = true;
      }
      this.applySteeringPose(this.steerCurrentRad);
    }

    // Damped Openable Compartment Articulation (hinged doors/lids & slide-out batteries)
    let anyCompartmentMoved = false;
    for (const c of this.compartmentTargets) {
      if (Math.abs(c.goalRatio - c.currentRatio) > 0.0008) {
        c.currentRatio = dampScalar(c.currentRatio, c.goalRatio, 10, dt);
        if (Math.abs(c.goalRatio - c.currentRatio) <= 0.002) {
          c.currentRatio = c.goalRatio;
        } else {
          needsMoreFrames = true;
        }
        anyCompartmentMoved = true;
      }
    }
    if (anyCompartmentMoved) {
      this.applyCompartmentPoses();
    }

    // Drive Kinematics
    this.elapsedSimSec += dt;
    const maxSpeed = MODEL_META[this.modelId].maxSpeed;
    this.currentSpeed = stepDriveSpeed(this.currentSpeed, this.driveActive, maxSpeed, dt);

    if (Math.abs(this.currentSpeed - this.lastReportedSpeed) >= 0.08) {
      this.lastReportedSpeed = this.currentSpeed;
      this.callbacks.onSpeedChanged(this.currentSpeed);
    }

    if (this.currentSpeed > 0.05 || this.driveActive) {
      needsMoreFrames = true;
      const { wheelDeltaRad, crankDeltaRad } = computeWheelSpinDelta(this.currentSpeed, dt);
      this.frontWheelSpinGroups.forEach((g) => {
        g.rotation.z += wheelDeltaRad;
      });
      this.extraFrontSpinGroups.forEach(({ group, speedScale }) => {
        group.rotation.z += wheelDeltaRad * speedScale;
      });
      if (this.rearWheelSpinGroup) this.rearWheelSpinGroup.rotation.z += wheelDeltaRad;
      this.extraRearSpinGroups.forEach(({ group, speedScale }) => {
        group.rotation.z += wheelDeltaRad * speedScale;
      });
      if (this.crankSpinGroup) {
        this.crankSpinGroup.rotation.z += crankDeltaRad;
        this.pedalCounterGroups.forEach((p) => {
          p.rotation.z = -this.crankSpinGroup!.rotation.z;
        });
      }
    }

    this.animatedCallbacks.forEach((cb) => {
      cb(dt, this.elapsedSimSec, this.currentSpeed, maxSpeed);
    });

    // Keep live ambient LED breathing & energy-flow pulses active smoothly on hardware GPU for 01 Wheel
    if (this.modelId === 'wheel_00' && !this.isSoftwareGl) {
      needsMoreFrames = true;
    }

    return needsMoreFrames;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  public requestRender(): void {
    if (this.disposed) return;
    if (this.renderBusy) {
      this.renderDirty = true;
      return;
    }
    this.renderBusy = true;
    this.frameId = requestAnimationFrame(() => {
      if (this.disposed) return;
      this.renderDirty = false;
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - this.lastTimeMs) / 1000));
      this.lastTimeMs = now;

      const keepAnimating = this.stepSimulation(dt);
      this.renderer.render(this.scene, this.camera);
      if (this.labelMode !== 'off' && (this.labelsDirty || keepAnimating || this.isDraggingCamera || Boolean(this.draggingPartId))) {
        this.emitProjectedLabels();
      }

      const done = () => {
        this.renderBusy = false;
        if (this.disposed) return;
        if (keepAnimating || this.renderDirty) {
          this.requestRender();
        }
      };

      if (this.isSoftwareGl) {
        this.afterDraw(done);
      } else {
        done();
      }
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.unbindEvents();

    if (this.bikeRoot) {
      this.scene.remove(this.bikeRoot);
      this.disposeBikeGroup(this.bikeRoot);
    }
    this.guideLines.geometry.dispose();
    this.guideLinesMat.dispose();
    disposeStudioMaterials(this.materials);
    this.contactDisc.geometry.dispose();
    this.contactShadowTex.dispose();
    this.contactShadowMat.dispose();
    this.floorMesh.geometry.dispose();
    (this.floorMesh.material as THREE.Material).dispose();
    this.pmremEnvTexture?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
