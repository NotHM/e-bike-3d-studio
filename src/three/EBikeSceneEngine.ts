import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { CAMERA_PRESETS, MODEL_META } from '../data/models';
import { getPartCatalogEntry } from '../data/partCatalog';
import {
  BIKE_FRAME_SPECS,
  DEFAULT_PAINT_CONFIG,
  type PaintShopConfig,
} from '../logic/frameGeometry';
import type { VehicleBuildArchitecture } from '../logic/minimalistBom';
import { layoutCalloutLabels, type RawProjectedAnchor } from '../logic/labelLayout';
import {
  analyzeSceneGeometricCollisions,
} from '../logic/collisionAnalysis';
import {
  computeVehicleMassReport,
  DEFAULT_VISUAL_EFFECTS,
  extractStructuralStrainHotspots,
  solveVehicleFrameStructure,
  type StructuralSolveContext,
} from '../logic/engineeringAnalysis';
import {
  buildEditablePathBundle,
  exportMeshCreaseWireframeToDXF,
  exportPrintPathsToGCode,
  exportPrintPathsToJSON,
  exportSkeletonToDXF,
} from '../logic/pathAndSkeletonExporter';
import {
  computeUnionBox,
  mergeClosestColliderBoxes,
  resolvePartMovementWithWasm,
  syncCollisionWorldWasm,
  type PhysicsPartSnapshot,
  type Vec3,
} from '../logic/partPhysics';
import {
  applyFitAdjustments,
  DEFAULT_FIT_ADJUSTMENTS,
  DEFAULT_RIDER_MEASUREMENTS,
  solvePassengerPose,
  type FitAdjustments,
  type RiderMeasurements,
} from '../logic/riderErgonomics';
import type { PartLibraryItem } from '../data/partLibrary';
import {
  clampPhi,
  clampRadius,
  computeWheelSpinDelta,
  dampScalar,
  stepDriveSpeed,
} from '../logic/studioMath';
import type {
  AeroBodyStyle,
  BikeCompartmentMeta,
  BikeModelId,
  BikePartMeta,
  CameraPreset,
  CollisionFeedback,
  CruiserDrivetrainMode,
  CruiserTankMode,
  DragAxisMode,
  FrameStructuralReport,
  GeometricCollisionHotspot,
  LabelMode,
  LocalBoxBounds,
  MechanicalFitRule,
  ModelTTrim,
  MoldMaterialTier,
  PartCategory,
  ProjectedCadTag,
  ProjectedCallout,
  RegisteredPart,
  SceneMetrics,
  ShellThicknessMode,
  VehicleMassReport,
  VisualEffectsConfig,
} from '../types/studio';
import { BespokeBagRig } from './bespokeBags';
import { buildAeroRoadClassic } from './builders/buildAeroRoadClassic';
import { buildAVReverseTrike } from './builders/buildAVReverseTrike';
import { buildBigniuChopper } from './builders/buildBigniuChopper';
import { buildCargoFrontClassic } from './builders/buildCargoFrontClassic';
import { buildClassicTandem } from './builders/buildClassicTandem';
import { buildGekkoTrike } from './builders/buildGekkoTrike';
import { buildHublessVelomobile } from './builders/buildHublessVelomobile';
import { buildLedLightingShowcase } from './builders/buildLedLightingShowcase';
import { buildModelYAeromobile } from './builders/buildModelYAeromobile';
import { buildStealthTrike } from './builders/buildStealthTrike';
import { buildStructuralWheel00 } from './builders/buildStructuralWheel00';
import { buildTamobykeT73 } from './builders/buildTamobykeT73';
import { buildUtilityCargoMoped } from './builders/buildUtilityCargoMoped';
import { buildVergeTS } from './builders/buildVergeTS';
import {
  buildHublessDonutWheelAssembly,
  createHublessMaterials,
} from './modules/hublessModules';
import { CadDimensionOverlayRig, type RulerMeasurement } from './cadDimensions';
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
import {
  type FrameShellPresetId,
  type ShellMaterialFinishId,
} from '../logic/frameShellPresets';
import {
  HANDLEBAR_CATALOG,
  type HandlebarStyleId,
} from '../logic/handlebarCatalog';
import {
  EngineeringOverlayRig,
  loadEnrichedHeroGlbOverrides,
} from './engineeringOverlays';
import { FrameShellRig } from './frameShells';
import { HandlebarSwapRig } from './handlebarRig';
import {
  measureRuntimeBudget,
  SceneLodController,
  type RuntimeBudgetReport,
} from './lodAndBudget';
import { MoldToolingRig, type MoldViewMode } from './moldTooling';
import { PartPreviewRig } from './partPreviewRig';
import { upgradeMaterialsWithWasmPbr } from './pbrTexturePipeline';
import { StudioPostPipeline } from './postProcessing';
import { RiderPreviewRig } from './riderPreview';
import { createAutomotiveStudioEnvironment } from './studioEnvironment';
import { StudioReflectiveFloor } from './studioFloor';
import {
  measureTexelDensityStats,
  normalizeSceneTexelDensity,
  type TexelDensityStats,
} from './texelDensity';
import { VolumetricStudioShaft } from './volumetricLighting';
import { WorkshopFixtureRig } from './workshopFixtures';
import { ZebraCurvatureRig } from './zebraCurvatureShader';
import {
  createWasmCollisionWorld,
  initSparkyWasm,
  type WasmCollisionHandle,
} from '../wasm/wasmBridge';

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
  onCadTagsProjected?: (tags: ProjectedCadTag[]) => void;
  onRulerChanged?: (measurement: RulerMeasurement | null, hasPointA: boolean) => void;
  onCompartmentsChanged?: (compartments: BikeCompartmentMeta[]) => void;
  onCollisionChanged?: (feedback: CollisionFeedback) => void;
  onAnyPartMovedChanged?: (hasMoved: boolean) => void;
  onContextLost?: (lost: boolean) => void;
  onLightsChanged?: (lightsOn: boolean) => void;
  onWasmReadyChanged?: (ready: boolean) => void;
  onEngineeringReportsChanged?: (
    mass: VehicleMassReport | null,
    structural: FrameStructuralReport | null,
    collisionHotspots: GeometricCollisionHotspot[]
  ) => void;
}

export class EBikeSceneEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private pmremEnvTexture: THREE.Texture | null = null;
  private materials: StudioMaterialLibrary;
  private studioFloor: StudioReflectiveFloor;
  private postPipeline: StudioPostPipeline;
  private volumetricShaft: VolumetricStudioShaft;
  private engineeringRig: EngineeringOverlayRig;
  private lodController = new SceneLodController({ nearDistanceM: 5.0, farDistanceM: 12.0 });
  private zebraRig = new ZebraCurvatureRig();
  private latestRuntimeQuality: {
    budget: RuntimeBudgetReport;
    texel: TexelDensityStats;
  } | null = null;
  private wasmCollisionWorld: WasmCollisionHandle | null = null;
  private visualEffects: VisualEffectsConfig = { ...DEFAULT_VISUAL_EFFECTS };
  private latestMassReport: VehicleMassReport | null = null;
  private latestStructuralReport: FrameStructuralReport | null = null;
  private latestCollisionHotspots: GeometricCollisionHotspot[] = [];
  private contactShadowScale: [number, number] = [1, 0.86];
  private enrichedLoadedForModel: BikeModelId | null = null;
  private guideLines: THREE.LineSegments;
  private guideLinesMat: THREE.LineDashedMaterial;
  private riderRig: RiderPreviewRig;
  private passengerRig: RiderPreviewRig;
  private fitHardwareGroup = new THREE.Group();
  private fitHardwareMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.28,
  });
  private fitCollarMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.85,
    roughness: 0.22,
  });
  private partPreviewRig: PartPreviewRig | null = null;
  private partPreviewActive = false;
  private previewSeqToken = 0;
  private savedCamBeforePreview: {
    theta: number;
    phi: number;
    radius: number;
    target: THREE.Vector3;
  } | null = null;
  private fixtureRig: WorkshopFixtureRig;
  private bagRig: BespokeBagRig;
  private cadDimRig: CadDimensionOverlayRig;
  private moldRig: MoldToolingRig;
  private shellRig: FrameShellRig;
  private handlebarRig: HandlebarSwapRig;
  private oemMaterialSnapshots = new Map<
    keyof StudioMaterialLibrary,
    { color: number; metalness: number; roughness: number }
  >();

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
  private linkageCallbacks: Array<(steerRad: number) => void> = [];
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
  private lightsUserTouched = false;
  private turnSignalMode: 'off' | 'left' | 'right' | 'hazard' = 'off';
  private driveActive = false;
  private autoRotate = false;
  private wireframeMode = false;
  private twoSeaterMode = false;
  private classicNonElectric = false;
  private chainlessDirectDrive = false;
  private cruiserDrivetrainMode: CruiserDrivetrainMode = 'hub_chain';
  private cruiserTankMode: CruiserTankMode = 'battery';
  private modelTTrim: ModelTTrim = 'standard';
  private aeroBodyStyle: AeroBodyStyle = 'panoramic';
  private moldMaterialTier: MoldMaterialTier = 'pa12cf_t2';
  private hublessWheelShowcase = false;
  private ledLightingShowcase = false;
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
  private riderPreviewOn = false;
  private showFixturesOn = false;
  private showBespokeBagOn = false;
  private showDimensionsOn = false;
  private showAnglesOn = false;
  private blueprintOrthoOn = false;
  private rulerModeOn = false;
  private rulerPointA: Vec3 | null = null;
  private rulerPointB: Vec3 | null = null;
  private lastCadTagsSignature = '';
  private riderMeasurements: RiderMeasurements = { ...DEFAULT_RIDER_MEASUREMENTS };
  private fitAdjustments: FitAdjustments = { ...DEFAULT_FIT_ADJUSTMENTS };
  private passengerHeightCm = 170;
  private paintShopConfig: PaintShopConfig = { ...DEFAULT_PAINT_CONFIG };
  private moldViewMode: MoldViewMode = 'off';
  private moldSplitPercent = 45;
  private moldTileSeamsOn = true;
  private buildArchitecture: VehicleBuildArchitecture = 'minimalist_direct_drive';
  private frameShellPreset: FrameShellPresetId = 'off';
  private frameShellFinish: ShellMaterialFinishId = 'carbon_3k';
  private frameShellSplitPercent = 0;
  private frameShellShowHardware = true;
  private frameShellShowForks = true;
  private frameShellThickness: ShellThicknessMode = 'thick';
  private handlebarStyle: HandlebarStyleId = 'stock';
  private handlebarWidthMm: number | null = null;
  private handlebarGalleryOn = false;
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

    // Automotive Photography Studio IBL Environment reflections
    this.pmremEnvTexture = createAutomotiveStudioEnvironment(this.renderer, this.studioBright);
    this.scene.environment = this.pmremEnvTexture;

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

    // Reflective Epoxy Showroom Floor, PCF shadow receiver, CAD grid & contact shadow disc
    const initialQuality = this.isSoftwareGl ? 'performance' : this.visualEffects.quality;
    this.studioFloor = new StudioReflectiveFloor({
      radius: 10,
      quality: initialQuality,
      isSoftwareGl: this.isSoftwareGl,
    });
    this.studioFloor.setSize(width, height);
    this.scene.add(this.studioFloor.group);

    // Volumetric Studio Overhead Shafts (shown strictly in ultra hardware WebGL mode)
    this.volumetricShaft = new VolumetricStudioShaft();
    this.volumetricShaft.setVisible(
      this.visualEffects.volumetricLight &&
        this.visualEffects.quality === 'ultra' &&
        !this.isSoftwareGl
    );
    this.scene.add(this.volumetricShaft.group);

    // Engineering Telemetry Overlays (CoG reticle, DSM stress heatmap, collision flash)
    this.engineeringRig = new EngineeringOverlayRig();
    this.scene.add(this.engineeringRig.group);

    // Selective HDR Post-Processing Stack (MSAA HalfFloat -> optional GTAO -> Bloom 1.08 -> Output)
    this.postPipeline = new StudioPostPipeline(
      this.renderer,
      this.scene,
      this.camera,
      width,
      height,
      this.isSoftwareGl
    );
    this.postPipeline.setQuality(initialQuality, !this.isSoftwareGl && this.visualEffects.bloom);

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

    // Snapshot factory OEM material colors/finish for reversible Paint Shop customization
    (
      [
        'frameBlack',
        'tankBlack',
        'candyRed',
        'limeAnodized',
        'satinFairingWhite',
        'pearlShellWhite',
        'orangeAccent',
        'redAnodized',
        'yellowMotor',
        'coralTray',
        'seatLeather',
        'stitchLeather',
        'lightSeatGray',
      ] as const
    ).forEach((k) => {
      const mat = this.materials[k];
      this.oemMaterialSnapshots.set(k, {
        color: mat.color.getHex(),
        metalness: mat.metalness,
        roughness: mat.roughness,
      });
    });

    this.riderRig = new RiderPreviewRig(false);
    this.passengerRig = new RiderPreviewRig(true);
    this.fitHardwareGroup.name = 'bike_fit_hardware';
    this.fitHardwareGroup.userData.isNonSolidHelper = true;
    this.fixtureRig = new WorkshopFixtureRig();
    this.bagRig = new BespokeBagRig();
    this.cadDimRig = new CadDimensionOverlayRig();
    this.moldRig = new MoldToolingRig();
    this.shellRig = new FrameShellRig();
    this.handlebarRig = new HandlebarSwapRig();
    this.scene.add(
      this.riderRig.group,
      this.passengerRig.group,
      this.fitHardwareGroup,
      this.fixtureRig.group,
      this.bagRig.group,
      this.cadDimRig.dimGroup,
      this.cadDimRig.angleGroup,
      this.cadDimRig.rulerGroup,
      this.moldRig.group,
      this.shellRig.group,
      this.handlebarRig.group
    );

    this.bindEvents();
    this.loadModel(this.modelId);
    this.setCameraPreset('hero', true);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.updateCameraTransform();
    this.requestRender();

    // Non-blocking Rust/WASM kernel boot -> hot-swap 512px PBR textures, BVH collider & reports
    void initSparkyWasm().then((ok) => {
      if (this.disposed) return;
      if (ok) {
        const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
        upgradeMaterialsWithWasmPbr(this.materials, maxAniso);
        this.refreshRuntimeQualityAfterMaterialOrMeshUpdate();
        this.rebuildWasmCollisionWorld();
        this.refreshEngineeringReports();
      }
      this.callbacks.onWasmReadyChanged?.(ok);
      this.requestRender();
    });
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

  private rebuildWasmCollisionWorld(): void {
    this.wasmCollisionWorld?.dispose();
    this.wasmCollisionWorld = createWasmCollisionWorld();
    syncCollisionWorldWasm(this.wasmCollisionWorld, this.buildPhysicsSnapshots());
  }

  private buildStructuralContext(): StructuralSolveContext {
    return {
      fitAdjustments: this.fitAdjustments,
      twoSeaterMode: this.twoSeaterMode,
      passengerHeightCm: this.passengerHeightCm,
      frameShellPreset: this.frameShellPreset,
      frameShellThickness: this.frameShellThickness,
      tubeWallScale: this.visualEffects.tubeWallScale ?? 1.0,
      tubeOdScale: this.visualEffects.tubeOdScale ?? 1.0,
      frameMaterialOverride: this.visualEffects.frameMaterialOverride ?? 'auto',
    };
  }

  private refreshEngineeringReports(triggerStrainPop = false): void {
    const ctx = this.buildStructuralContext();
    this.latestMassReport = computeVehicleMassReport(this.modelId, this.twoSeaterMode, ctx);
    this.latestStructuralReport =
      this.modelId === 'wheel_00'
        ? null
        : solveVehicleFrameStructure(
            this.modelId,
            this.visualEffects.loadCase,
            this.visualEffects.riderMassKg,
            ctx
          );
    this.engineeringRig.setCogReport(
      this.latestMassReport,
      this.visualEffects.showCogOverlay && !this.partPreviewActive
    );
    this.engineeringRig.setStructuralReport(
      this.latestStructuralReport,
      this.visualEffects.showStressHeatmap && !this.partPreviewActive && this.modelId !== 'wheel_00'
    );
    const hotspots = extractStructuralStrainHotspots(this.latestStructuralReport, 2);
    this.engineeringRig.setStrainHotspots(
      hotspots,
      (this.visualEffects.showStrainPop ?? true) &&
        !this.partPreviewActive &&
        this.modelId !== 'wheel_00',
      triggerStrainPop
    );
    this.latestCollisionHotspots =
      this.bikeRoot && this.modelId !== 'wheel_00' && !this.partPreviewActive
        ? analyzeSceneGeometricCollisions(this.modelId, this.bikeRoot, {
            steerRad: this.steerCurrentRad,
            maxHotspots: 6,
          })
        : [];
    this.engineeringRig.setCollisionHotspots(
      this.latestCollisionHotspots,
      (this.visualEffects.showCollisionPop ?? true) &&
        !this.partPreviewActive &&
        this.modelId !== 'wheel_00',
      triggerStrainPop
    );
    this.callbacks.onEngineeringReportsChanged?.(
      this.latestMassReport,
      this.latestStructuralReport,
      this.latestCollisionHotspots
    );
  }

  private applyPhysicsMoveToPart(part: RegisteredPart, desiredTotalOffset: Vec3): void {
    const snapshots = this.buildPhysicsSnapshots();
    const res = resolvePartMovementWithWasm(
      this.wasmCollisionWorld,
      part.id,
      desiredTotalOffset,
      snapshots,
      {
        collisionEnabled: this.collisionEnabled,
        floorY: 0,
        magneticSnap: true,
      }
    );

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

    if (res.blockedByIds.length > 0 || res.hitFloor) {
      this.engineeringRig.flashCollisionPoint(res.contactPoint);
    } else {
      this.engineeringRig.flashCollisionPoint(null);
    }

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
    this.studioFloor.setSize(w, h);
    this.postPipeline.setSize(w, h);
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

  public loadModel(modelId: BikeModelId, preserveCamera = false): void {
    this.modelId = modelId;
    if (this.bikeRoot) {
      this.lodController.reset();
      if (this.zebraRig.isEnabled()) {
        this.zebraRig.setEnabled(this.bikeRoot, false);
      }
      this.scene.remove(this.bikeRoot);
      this.disposeBikeGroup(this.bikeRoot);
    }

    // Scale contact shadow disc dynamically for wheel showcase vs bikes vs reverse trikes
    const isWheelOnly = modelId === 'wheel_00';
    const isTrike =
      modelId === 'rtrike_06' ||
      modelId === 'rtrike_07' ||
      modelId === 'rtrike_08' ||
      modelId === 'velomobile_10' ||
      modelId === 'model_y_14';
    const isLongClassic = modelId === 'cargo_front_11' || modelId === 'tandem_12';
    this.contactShadowScale = [
      isWheelOnly ? 0.52 : isLongClassic ? 1.26 : isTrike ? 1.12 : 1.0,
      isWheelOnly ? 0.42 : isTrike ? 1.48 : 0.86,
    ];
    this.studioFloor.setContactShadowPosition(0, 0, this.contactShadowScale[0], this.contactShadowScale[1]);
    this.engineeringRig.flashCollisionPoint(null);
    this.enrichedLoadedForModel = null;

    this.bikeRoot = new THREE.Group();
    this.bikeRoot.userData.turnSignalMode = this.turnSignalMode;
    this.scene.add(this.bikeRoot);

    // Road Bike (road_aero_13) carries an independent USB-C 21700 LED & 3-ft laser pack:
    // default lights ON on initial road_aero_13 entry (even in Classics 0W mode) until user toggles.
    if (!this.lightsUserTouched) {
      const nextDefaultLights = modelId === 'road_aero_13';
      if (this.lightsOn !== nextDefaultLights) {
        this.lightsOn = nextDefaultLights;
        this.callbacks.onLightsChanged?.(this.lightsOn);
      }
    }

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
    this.linkageCallbacks = [];
    this.compartmentTargets = [];

    const ctx: BuildContext = {
      mat: this.materials,
      lightsOn: this.lightsOn,
      twoSeaterMode: this.twoSeaterMode,
      classicNonElectric: this.classicNonElectric,
      chainlessDirectDrive: this.chainlessDirectDrive,
      cruiserDrivetrainMode: this.cruiserDrivetrainMode,
      cruiserTankMode: this.cruiserTankMode,
      modelTTrim: this.modelTTrim,
      aeroBodyStyle: this.aeroBodyStyle,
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
        group.userData.partId = id;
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
      addLinkageCallback: (fn) => {
        this.linkageCallbacks.push(fn);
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
    };

    if (modelId === 'wheel_00' && this.ledLightingShowcase) {
      buildLedLightingShowcase(ctx);
    } else if (modelId === 'wheel_00' && this.hublessWheelShowcase) {
      const hm = createHublessMaterials();
      buildHublessDonutWheelAssembly(ctx, hm, {
        prefix: 'm09',
        rearCenter: [0, 0.34, 0],
        cableTerminalWorld: [0.3, 0.42, 0.1],
        curveSegments: 64,
        showRimHalos: true,
        enableStructuralRimBattery: true,
      });
    } else if (modelId === 'wheel_00') buildStructuralWheel00(ctx);
    else if (modelId === 'scrambler_01') buildTamobykeT73(ctx);
    else if (modelId === 'cruiser_02') buildBigniuChopper(ctx);
    else if (modelId === 'cargo_05') buildUtilityCargoMoped(ctx);
    else if (modelId === 'rtrike_06') buildAVReverseTrike(ctx);
    else if (modelId === 'rtrike_07') buildStealthTrike(ctx);
    else if (modelId === 'hubless_09') buildVergeTS(ctx);
    else if (modelId === 'velomobile_10') buildHublessVelomobile(ctx);
    else if (modelId === 'cargo_front_11') buildCargoFrontClassic(ctx);
    else if (modelId === 'tandem_12') buildClassicTandem(ctx);
    else if (modelId === 'road_aero_13') buildAeroRoadClassic(ctx);
    else if (modelId === 'model_y_14') buildModelYAeromobile(ctx);
    else buildGekkoTrike(ctx);

    // Preserve active explode offset, steering angle & compartment state immediately on rebuild
    const crankSpin = this.crankSpinGroup as THREE.Group | null;
    if (crankSpin && this.currentSpeed <= 0.05) {
      // Natural horizontal 3/9 o'clock resting power stance (synced with rider IK)
      crankSpin.rotation.z = -Math.PI * 0.5;
      this.pedalCounterGroups.forEach((p) => {
        p.rotation.z = Math.PI * 0.5;
      });
    }
    this.applyExplodePose(this.explodeCurrent);
    this.applySteeringPose(this.steerCurrentRad);
    this.applyCompartmentPoses();

    this.applyLightState();
    this.applyWireframeState();
    this.applyPaintShopMaterials();
    this.syncCutawayPlaneToWheel();
    this.rebuildWorkshopAccessories();
    this.clearRuler();
    this.emitViewState();
    if (!preserveCamera) {
      this.setCameraPreset(this.activePreset, false);
    }
    this.updateGuideLines();
    this.emitParts();
    this.emitCompartments();
    this.callbacks.onPartSelected(null);
    this.emitCollisionFeedback(null, [], [], false);
    this.checkAnyMovedChanged();
    this.emitMetrics();
    this.rebuildWasmCollisionWorld();
    this.refreshEngineeringReports();
    this.refreshRuntimeQualityAfterMaterialOrMeshUpdate();
    if (this.visualEffects.enrichedMeshes && this.bikeRoot) {
      this.enrichedLoadedForModel = this.modelId;
      void loadEnrichedHeroGlbOverrides(
        this.modelId,
        this.bikeRoot,
        this.partRegistry,
        this.structuralCutaway ? this.structuralCutawayPlanes : undefined
      ).then((count) => {
        if (count > 0 && !this.disposed) {
          this.refreshRuntimeQualityAfterMaterialOrMeshUpdate();
          this.requestRender();
        }
      });
    }
    this.requestRender();
  }

  private refreshRuntimeQualityAfterMaterialOrMeshUpdate(): void {
    if (!this.bikeRoot) return;
    const shouldZebra = this.visualEffects.zebraCurvature;
    if (this.zebraRig.isEnabled()) {
      this.zebraRig.setEnabled(this.bikeRoot, false);
    }
    const texel = normalizeSceneTexelDensity(this.bikeRoot);
    this.lodController.attach(this.bikeRoot);
    const activeTier = this.lodController.update(this.cam.radius);
    const budget = measureRuntimeBudget(this.bikeRoot, activeTier);
    this.latestRuntimeQuality = { budget, texel };
    if (shouldZebra) {
      this.zebraRig.setEnabled(this.bikeRoot, true);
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
    } catch (err) {
      console.error('[Export] failed:', err);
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
    } catch (err) {
      console.error('[Export] failed:', err);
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
    const shadowFade = 1 - 0.55 * macroRatio;
    this.studioFloor.setContactShadowPosition(
      0,
      0,
      this.contactShadowScale[0] * shadowFade,
      this.contactShadowScale[1] * shadowFade
    );

    this.partRegistry.forEach((p) => {
      if (this.explodeGoal === 0 && dampManualDt > 0) {
        p.manualOffset.lerp(_zeroVec, Math.min(1, dampManualDt * 12));
      }
      let fitDx = 0;
      let fitDy = 0;
      if (this.modelId !== 'wheel_00') {
        if (p.id.endsWith('_seat')) {
          fitDx = (this.fitAdjustments.saddleForeAftMm ?? 0) / 1000;
          fitDy = this.fitAdjustments.seatHeightMm / 1000;
        } else if (p.id.endsWith('_bars')) {
          fitDx = this.fitAdjustments.barReachMm / 1000;
          fitDy = this.fitAdjustments.barRiseMm / 1000;
        }
      }
      p.group.position
        .copy(p.basePos)
        .addScaledVector(p.explodeVec, macroRatio)
        .add(p.manualOffset);
      p.group.position.x += fitDx;
      p.group.position.y += fitDy;
    });

    // Slide recumbent telescoping crank boom subgroup along boomSlope when present (rtrike_08 & model_y_14)
    if (this.bikeRoot && this.modelId !== 'wheel_00') {
      const boomObj =
        this.bikeRoot.getObjectByName('m08_crank_boom') ??
        this.bikeRoot.getObjectByName('my14_crank_boom');
      if (boomObj) {
        const rest = (boomObj.userData.fitRestPos as Vec3Tuple | undefined) ?? [
          boomObj.position.x,
          boomObj.position.y,
          boomObj.position.z,
        ];
        boomObj.userData.fitRestPos = rest;
        const spec = BIKE_FRAME_SPECS[this.modelId];
        const dBoom = (this.fitAdjustments.boomLengthMm ?? 0) / 1000;
        const slope = spec.ergo.boomSlope ?? 0.375;
        boomObj.position.set(rest[0] + dBoom, rest[1] + dBoom * slope, rest[2]);
      }
    }

    for (const sub of this.subgroupExplodes) {
      const f = sub.stage === 'macro' ? macroRatio : detailRatio;
      sub.group.position.set(
        sub.restPos[0] + sub.offset[0] * f,
        sub.restPos[1] + sub.offset[1] * f,
        sub.restPos[2] + sub.offset[2] * f
      );
    }

    this.explodeCallbacks.forEach((cb) => cb(ratio));
    this.handlebarRig.setExplodeLiftY(this.bikeRoot ? this.bikeRoot.position.y : 0);
    this.syncFitHardware();
    this.syncCutawayPlaneToWheel();
    this.emitViewState();
    this.labelsDirty = true;
  }

  private clearFitHardware(): void {
    while (this.fitHardwareGroup.children.length > 0) {
      const child = this.fitHardwareGroup.children[0];
      this.fitHardwareGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) (obj as THREE.Mesh).geometry.dispose();
      });
    }
  }

  private addFitTubeBridge(
    a: Vec3,
    b: Vec3,
    radius: number,
    mat: THREE.Material
  ): void {
    _vA.set(a[0], a[1], a[2]);
    _vB.set(b[0], b[1], b[2]);
    const len = _vA.distanceTo(_vB);
    if (len < 0.004) return;
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 14), mat);
    cyl.position.addVectors(_vA, _vB).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(_vC.set(0, 1, 0), _vB.clone().sub(_vA).normalize());
    cyl.userData.isNonSolidHelper = true;
    this.fitHardwareGroup.add(cyl);
  }

  private syncFitHardware(): void {
    this.clearFitHardware();
    if (this.modelId === 'wheel_00' || this.partPreviewActive || this.explodeCurrent > 0.05) {
      this.fitHardwareGroup.visible = false;
      return;
    }
    const spec = BIKE_FRAME_SPECS[this.modelId];
    if (spec.ergo.postureStyle === 'recumbent') {
      this.fitHardwareGroup.visible = false;
      return;
    }
    const dySeat = this.fitAdjustments.seatHeightMm / 1000;
    const dxSeat = (this.fitAdjustments.saddleForeAftMm ?? 0) / 1000;
    const dxBar = this.fitAdjustments.barReachMm / 1000;
    const dyBar = this.fitAdjustments.barRiseMm / 1000;

    // Telescopic seatpost extension sleeve bridging frame seatTop -> raised saddle clamp
    if (dySeat > 0.004 || Math.abs(dxSeat) > 0.004) {
      const topTarget: Vec3 = [
        spec.seatTop[0] + dxSeat,
        spec.seatTop[1] + Math.max(0.012, dySeat + 0.014),
        spec.seatTop[2],
      ];
      this.addFitTubeBridge(spec.seatTop, topTarget, 0.0155, this.fitHardwareMat);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.018, 16), this.fitCollarMat);
      collar.position.set(spec.seatTop[0], spec.seatTop[1] + 0.004, spec.seatTop[2]);
      collar.userData.isNonSolidHelper = true;
      this.fitHardwareGroup.add(collar);
    }

    // Dynamic stem spacer stack / riser bridge connecting headTop -> adjusted bar clamp
    if (dyBar > 0.004 || Math.abs(dxBar) > 0.004) {
      const clampTarget: Vec3 = [
        spec.headTop[0] + dxBar,
        spec.headTop[1] + Math.max(0.012, dyBar + 0.01),
        spec.headTop[2],
      ];
      this.addFitTubeBridge(spec.headTop, clampTarget, 0.0145, this.fitHardwareMat);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.014, 16), this.fitCollarMat);
      cap.position.set(spec.headTop[0], spec.headTop[1] + 0.005, spec.headTop[2]);
      cap.userData.isNonSolidHelper = true;
      this.fitHardwareGroup.add(cap);
    }

    this.fitHardwareGroup.position.y = this.bikeRoot ? this.bikeRoot.position.y : 0;
    this.fitHardwareGroup.visible = this.fitHardwareGroup.children.length > 0;
  }

  private resolvePrimaryBarTarget(): SteeringTargetSpec | undefined {
    return (
      this.steeringTargets.find((t) => t.role === 'bars') ??
      this.steeringTargets.find((t) => t.group.parent?.userData?.partId?.endsWith?.('_bars')) ??
      this.steeringTargets.find((t) => t.role === 'fork') ??
      this.steeringTargets[0]
    );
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
  public setSteeringAngle(deg: number, snapImmediate = false): void {
    const clamped = Math.max(-32, Math.min(32, deg));
    this.steerGoalRad = (clamped * Math.PI) / 180;
    if (snapImmediate) {
      this.steerCurrentRad = this.steerGoalRad;
      this.applySteeringPose(this.steerCurrentRad);
      this.refreshEngineeringReports(false);
    }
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
    const primaryBarTarget = this.resolvePrimaryBarTarget();
    if (primaryBarTarget) {
      this.handlebarRig.setSteeringPose(
        steerRad * (primaryBarTarget.gain ?? 1),
        primaryBarTarget.axisLocal,
        primaryBarTarget.pivotLocal
      );
      this.shellRig.setSteeringPose(
        steerRad * (primaryBarTarget.gain ?? 1),
        primaryBarTarget.axisLocal,
        primaryBarTarget.pivotLocal
      );
    } else {
      this.handlebarRig.setSteeringPose(steerRad);
      this.shellRig.setSteeringPose(steerRad);
    }
    this.linkageCallbacks.forEach((fn) => fn(steerRad));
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
    if (this.blueprintOrthoOn) {
      this.blueprintOrthoOn = false;
      this.camera.fov = 42;
      this.camera.updateProjectionMatrix();
    }
    this.activePreset = presetId;
    const isWheelOnly = this.modelId === 'wheel_00';
    const isLongClassic = this.modelId === 'cargo_front_11' || this.modelId === 'tandem_12';
    const padForRider =
      this.riderPreviewOn &&
      !isWheelOnly &&
      this.modelId !== 'velomobile_10' &&
      this.modelId !== 'model_y_14';
    this.cam.goalTheta = isWheelOnly && presetId === 'hero' ? 0.72 : preset.theta;
    this.cam.goalPhi = isWheelOnly && presetId === 'hero' ? 1.24 : preset.phi;
    const baseRadius = isWheelOnly
      ? Math.min(1.12, preset.radius * 0.38)
      : isLongClassic
        ? preset.radius * 1.16
        : preset.radius;
    this.cam.goalRadius = padForRider ? clampRadius(baseRadius * 1.18) : baseRadius;
    const yLift = padForRider ? 0.16 : 0;
    if (isWheelOnly) {
      this.cam.goalTarget.set(0, 0.34, 0);
    } else if (this.modelId === 'cargo_front_11') {
      this.cam.goalTarget.set(preset.target[0] - 0.1, preset.target[1] - 0.04 + yLift, preset.target[2]);
    } else {
      this.cam.goalTarget.set(preset.target[0], preset.target[1] + yLift, preset.target[2]);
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

  /**
   * Direct deterministic camera placement for automated multi-angle & close-up visual QA
   * (used only by `?qa=1` inspection scripts — snaps immediately without damping lag).
   */
  public setCustomCamera(
    theta: number,
    phi: number,
    radius: number,
    target: [number, number, number],
    snapImmediate = true
  ): void {
    this.cam.goalTheta = theta;
    this.cam.goalPhi = clampPhi(phi);
    this.cam.goalRadius = clampRadius(radius);
    this.cam.goalTarget.set(target[0], target[1], target[2]);
    if (snapImmediate) {
      this.cam.theta = this.cam.goalTheta;
      this.cam.phi = this.cam.goalPhi;
      this.cam.radius = this.cam.goalRadius;
      this.cam.target.copy(this.cam.goalTarget);
      this.updateCameraTransform();
    }
    this.requestRender();
  }

  /**
   * Returns a read-only telemetry & Red/Yellow mathematical cue snapshot for automated QA.
   */
  public getQaSnapshot(): {
    modelId: BikeModelId;
    twoSeaterMode: boolean;
    aeroBodyStyle: AeroBodyStyle;
    steerDeg: number;
    explodePct: number;
    lightsOn: boolean;
    turnSignalMode: 'off' | 'left' | 'right' | 'hazard';
    structuralMinFos: number | null;
    iso4210Pass: boolean | null;
    strainHotspots: ReturnType<typeof extractStructuralStrainHotspots>;
    collisionHotspots: GeometricCollisionHotspot[];
    activeStrainPop: boolean;
    activeCollisionPop: boolean;
  } {
    return {
      modelId: this.modelId,
      twoSeaterMode: this.twoSeaterMode,
      aeroBodyStyle: this.aeroBodyStyle,
      steerDeg: Math.round(((this.steerCurrentRad * 180) / Math.PI) * 10) / 10,
      explodePct: Math.round(this.explodeCurrent * 100),
      lightsOn: this.lightsOn,
      turnSignalMode: this.turnSignalMode,
      structuralMinFos: this.latestStructuralReport?.minFos ?? null,
      iso4210Pass: this.latestStructuralReport?.iso4210Pass ?? null,
      strainHotspots: extractStructuralStrainHotspots(this.latestStructuralReport, 3),
      collisionHotspots: [...this.latestCollisionHotspots],
      activeStrainPop: this.engineeringRig.hasActiveStrainPop(),
      activeCollisionPop: this.engineeringRig.hasActiveCollisionPop(),
    };
  }

  /** Lazy-loaded Maker.js 2D Laser/Waterjet/CNC flat-pack DXF or SVG export (0 KB initial bundle cost). */
  public async exportMaker2dFlatPack(
    format: 'dxf' | 'svg',
    opts: { kerfMm?: number; cncBitDiaMm?: number } = {}
  ): Promise<boolean> {
    if (this.modelId === 'wheel_00') return false;
    try {
      const { generateMaker2dFabPack } = await import('../logic/maker2dFab');
      const res = await generateMaker2dFabPack(this.modelId, {
        part: 'sheet',
        kerfMm: opts.kerfMm ?? 0.15,
        cncBitDiaMm: opts.cncBitDiaMm ?? 3.175,
        structuralReport: this.latestStructuralReport,
      });
      if (format === 'dxf') {
        this.triggerBlobDownload(
          new Blob([res.dxf], { type: 'application/dxf' }),
          `sparky_${this.modelId}_maker2d_flat_pack.dxf`
        );
      } else {
        this.triggerBlobDownload(
          new Blob([res.svg], { type: 'image/svg+xml' }),
          `sparky_${this.modelId}_maker2d_cut_sheet.svg`
        );
      }
      return true;
    } catch (err) {
      console.error('[Export] failed:', err);
      return false;
    }
  }

  public getLights(): boolean {
    return this.lightsOn;
  }

  public setLights(on: boolean): void {
    this.lightsUserTouched = true;
    this.lightsOn = on;
    this.applyLightState();
    this.emitViewState();
    this.callbacks.onLightsChanged?.(this.lightsOn);
    this.requestRender();
  }

  public getTurnSignalMode(): 'off' | 'left' | 'right' | 'hazard' {
    return this.turnSignalMode;
  }

  public setTurnSignalMode(mode: 'off' | 'left' | 'right' | 'hazard'): void {
    if (this.turnSignalMode === mode) return;
    this.turnSignalMode = mode;
    if (this.bikeRoot) {
      this.bikeRoot.userData.turnSignalMode = mode;
    }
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

  public setDrivetrainOptions(opts: {
    classicNonElectric?: boolean;
    chainlessDirectDrive?: boolean;
    cruiserDrivetrainMode?: CruiserDrivetrainMode;
    cruiserTankMode?: CruiserTankMode;
    modelId?: BikeModelId;
  }): void {
    const nextClassic = opts.classicNonElectric ?? this.classicNonElectric;
    const nextMode =
      opts.cruiserDrivetrainMode ??
      (opts.chainlessDirectDrive !== undefined
        ? opts.chainlessDirectDrive
          ? 'direct_chainless'
          : 'hub_chain'
        : this.cruiserDrivetrainMode);
    const nextChainless =
      opts.chainlessDirectDrive ?? (nextMode === 'direct_chainless');
    const nextTankMode = opts.cruiserTankMode ?? this.cruiserTankMode;
    const nextModel = opts.modelId ?? this.modelId;
    const changed =
      nextClassic !== this.classicNonElectric ||
      nextChainless !== this.chainlessDirectDrive ||
      nextMode !== this.cruiserDrivetrainMode ||
      nextTankMode !== this.cruiserTankMode ||
      nextModel !== this.modelId;
    this.classicNonElectric = nextClassic;
    this.chainlessDirectDrive = nextChainless;
    this.cruiserDrivetrainMode = nextMode;
    this.cruiserTankMode = nextTankMode;
    if (nextClassic && this.structuralCutaway) {
      this.structuralCutaway = false;
      this.renderer.localClippingEnabled = false;
    }
    if (changed) {
      this.loadModel(nextModel);
    }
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
    const prevEnv = this.pmremEnvTexture;
    this.pmremEnvTexture = createAutomotiveStudioEnvironment(this.renderer, bright);
    this.scene.environment = this.pmremEnvTexture;
    prevEnv?.dispose();
    if (bright) {
      this.scene.background = new THREE.Color(0xe2e8f0);
      this.scene.fog = new THREE.Fog(0xe2e8f0, 6.5, 16);
    } else {
      this.scene.background = new THREE.Color(0x0e1015);
      this.scene.fog = new THREE.Fog(0x0e1015, 6.5, 16);
    }
    this.studioFloor.setBrightMode(bright);
    this.volumetricShaft.setBrightMode(bright);
    this.requestRender();
  }

  public getVisualEffectsConfig(): VisualEffectsConfig {
    return { ...this.visualEffects };
  }

  public getLatestEngineeringReports(): {
    mass: VehicleMassReport | null;
    structural: FrameStructuralReport | null;
  } {
    return {
      mass: this.latestMassReport,
      structural: this.latestStructuralReport,
    };
  }

  public getRuntimeQualitySnapshot(): {
    budget: RuntimeBudgetReport;
    texel: TexelDensityStats;
  } | null {
    return this.latestRuntimeQuality;
  }

  public setVisualEffectsConfig(next: VisualEffectsConfig): void {
    const prevEnriched = this.visualEffects.enrichedMeshes;
    const prevZebra = this.visualEffects.zebraCurvature;
    this.visualEffects = { ...next };
    const effectiveQuality = this.isSoftwareGl ? 'performance' : this.visualEffects.quality;
    this.studioFloor.setQuality(effectiveQuality, this.visualEffects.reflections);
    this.postPipeline.setQuality(
      effectiveQuality,
      !this.isSoftwareGl && this.visualEffects.bloom
    );
    this.volumetricShaft.setVisible(
      this.visualEffects.volumetricLight &&
        this.visualEffects.quality === 'ultra' &&
        !this.isSoftwareGl &&
        !this.partPreviewActive
    );
    this.refreshEngineeringReports(true);

    if (this.bikeRoot && next.zebraCurvature !== prevZebra) {
      this.zebraRig.setEnabled(this.bikeRoot, next.zebraCurvature);
    }

    if (
      this.visualEffects.enrichedMeshes &&
      (!prevEnriched || this.enrichedLoadedForModel !== this.modelId) &&
      this.bikeRoot
    ) {
      this.enrichedLoadedForModel = this.modelId;
      void loadEnrichedHeroGlbOverrides(
        this.modelId,
        this.bikeRoot,
        this.partRegistry,
        this.structuralCutaway ? this.structuralCutawayPlanes : undefined
      ).then((count) => {
        if (count > 0 && !this.disposed) {
          this.refreshRuntimeQualityAfterMaterialOrMeshUpdate();
          this.requestRender();
        }
      });
    } else if (!this.visualEffects.enrichedMeshes && prevEnriched) {
      this.enrichedLoadedForModel = null;
      this.loadModel(this.modelId);
    }

    this.requestRender();
  }

  public setRiderPreview(on: boolean): void {
    const changed = this.riderPreviewOn !== on;
    this.riderPreviewOn = on;
    this.syncWorkshopVisibility();
    this.updateRiderPoseLive();
    if (changed && this.modelId !== 'wheel_00' && this.modelId !== 'velomobile_10' && !this.partPreviewActive) {
      this.setCameraPreset(this.activePreset);
    }
    this.requestRender();
  }

  public setRiderMeasurements(m: RiderMeasurements): void {
    this.riderMeasurements = { ...m };
    this.updateRiderPoseLive();
    this.refreshEngineeringReports(true);
    this.requestRender();
  }

  public setPassengerHeightCm(cm: number): void {
    this.passengerHeightCm = Math.max(140, Math.min(205, cm));
    this.updateRiderPoseLive();
    this.refreshEngineeringReports(true);
    this.requestRender();
  }

  public setFitAdjustments(adj: FitAdjustments): void {
    this.fitAdjustments = { ...adj };
    if (typeof adj.passengerHeightCm === 'number' && Number.isFinite(adj.passengerHeightCm)) {
      this.passengerHeightCm = Math.max(140, Math.min(205, adj.passengerHeightCm));
    }
    this.applyExplodePose(this.explodeCurrent);
    this.rebuildWorkshopAccessories();
    this.updateRiderPoseLive();
    this.refreshEngineeringReports(true);
    this.requestRender();
  }

  public async previewLibraryPart(
    item: PartLibraryItem | null,
    mode: 'pedestal' | 'mount'
  ): Promise<void> {
    if (!item) {
      this.exitPartPreview();
      return;
    }

    if (mode === 'mount') {
      if (this.partPreviewActive) this.exitPartPreview();
      const pv = item.preview;
      if (pv.rigId === 'handlebar' && item.specs.handlebarStyleId) {
        this.setHandlebarStyle(item.specs.handlebarStyleId as HandlebarStyleId);
      } else if (pv.rigId === 'frame_shell' && item.specs.frameShellPresetId) {
        this.setFrameShellPreset(item.specs.frameShellPresetId as FrameShellPresetId);
      } else if (pv.rigId === 'fixture') {
        this.setShowFixtures(true);
      } else if (pv.rigId === 'mold' && item.specs.moldMode) {
        this.setMoldViewMode(item.specs.moldMode as MoldViewMode);
      } else if (pv.rigId === 'bag') {
        this.setShowBespokeBag(true);
      }
      return;
    }

    const token = ++this.previewSeqToken;
    if (!this.savedCamBeforePreview) {
      this.savedCamBeforePreview = {
        theta: this.cam.theta,
        phi: this.cam.phi,
        radius: this.cam.radius,
        target: this.cam.target.clone(),
      };
    }
    this.partPreviewActive = true;
    if (this.bikeRoot) this.bikeRoot.visible = false;
    this.guideLines.visible = false;
    this.fitHardwareGroup.visible = false;
    this.syncWorkshopVisibility();

    if (!this.partPreviewRig) {
      this.partPreviewRig = new PartPreviewRig();
      this.scene.add(this.partPreviewRig.group);
    }

    const { buildPartPreviewObject } = await import('./partPreviewFactory');
    if (token !== this.previewSeqToken || this.disposed) return;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const built = buildPartPreviewObject(item, maxAniso);
    const fit = this.partPreviewRig.mountObject(built.group, built.dispose);
    this.partPreviewRig.group.visible = true;

    this.cam.goalTheta = fit.theta;
    this.cam.goalPhi = fit.phi;
    this.cam.goalRadius = fit.radius;
    this.cam.goalTarget.set(fit.target[0], fit.target[1], fit.target[2]);
    this.requestRender();
  }

  public exitPartPreview(): void {
    this.previewSeqToken += 1;
    if (!this.partPreviewActive && !this.savedCamBeforePreview) return;
    this.partPreviewActive = false;
    if (this.partPreviewRig) {
      this.partPreviewRig.clear();
      this.partPreviewRig.group.visible = false;
    }
    if (this.bikeRoot) this.bikeRoot.visible = true;
    this.guideLines.visible = this.explodeCurrent > 0.02;
    if (this.savedCamBeforePreview) {
      const c = this.savedCamBeforePreview;
      this.cam.goalTheta = c.theta;
      this.cam.goalPhi = c.phi;
      this.cam.goalRadius = c.radius;
      this.cam.goalTarget.copy(c.target);
      this.savedCamBeforePreview = null;
    }
    this.syncWorkshopVisibility();
    this.syncFitHardware();
    this.updateRiderPoseLive();
    this.requestRender();
  }

  public setShowFixtures(on: boolean): void {
    this.showFixturesOn = on;
    this.syncWorkshopVisibility();
    this.requestRender();
  }

  public setShowBespokeBag(on: boolean): void {
    this.showBespokeBagOn = on;
    this.syncWorkshopVisibility();
    this.requestRender();
  }

  public setShowDimensions(on: boolean): void {
    this.showDimensionsOn = on;
    this.syncWorkshopVisibility();
    this.lastCadTagsSignature = '';
    this.emitProjectedCadTags();
    this.requestRender();
  }

  public setShowAngles(on: boolean): void {
    this.showAnglesOn = on;
    this.syncWorkshopVisibility();
    this.lastCadTagsSignature = '';
    this.emitProjectedCadTags();
    this.requestRender();
  }

  public setRulerMode(on: boolean): void {
    this.rulerModeOn = on;
    if (!on) {
      this.clearRuler();
    }
    this.renderer.domElement.style.cursor = on ? 'crosshair' : '';
    this.requestRender();
  }

  public clearRuler(): void {
    this.rulerPointA = null;
    this.rulerPointB = null;
    this.cadDimRig.updateRuler(null, null);
    this.callbacks.onRulerChanged?.(null, false);
    this.requestRender();
  }

  public zoomBy(deltaRadius: number): void {
    const scale = this.blueprintOrthoOn ? 3.0 : 1.0;
    this.cam.goalRadius = clampRadius(this.cam.goalRadius + deltaRadius * scale);
    this.labelsDirty = true;
    this.requestRender();
  }

  public setBlueprintSideView(enabled: boolean): void {
    this.blueprintOrthoOn = enabled;
    if (enabled) {
      // Narrow telephoto FOV emulates crisp orthographic side elevation cleanly
      this.camera.fov = 14;
      this.camera.updateProjectionMatrix();
      this.cam.goalTheta = 0.0;
      this.cam.goalPhi = Math.PI / 2;
      this.cam.goalRadius = this.modelId === 'wheel_00' ? 3.2 : 8.2;
      this.cam.goalTarget.set(0, this.modelId === 'wheel_00' ? 0.34 : 0.62, 0);
    } else {
      this.camera.fov = 42;
      this.camera.updateProjectionMatrix();
      this.setCameraPreset(this.activePreset, false);
    }
    this.labelsDirty = true;
    this.requestRender();
  }

  public setPaintShopConfig(cfg: PaintShopConfig): void {
    this.paintShopConfig = { ...cfg };
    this.applyPaintShopMaterials();
    this.requestRender();
  }

  public setMoldViewMode(mode: MoldViewMode): void {
    this.moldViewMode = mode;
    if (this.modelId === 'wheel_00' && mode !== 'off') {
      this.moldRig.rebuildForWheelShowcase(
        this.hublessWheelShowcase ? 'hubless_wheel' : 'wheel_00',
        { materialTier: this.moldMaterialTier }
      );
      this.moldRig.setSplitPercent(this.moldSplitPercent);
      this.moldRig.setShowTileSeams(this.moldTileSeamsOn);
    }
    this.moldRig.setMode(mode);
    this.requestRender();
  }

  public setMoldMaterialTier(tier: MoldMaterialTier): void {
    this.moldMaterialTier = tier;
    this.moldRig.setMaterialTier(tier);
    this.requestRender();
  }

  public setModelTTrim(trim: ModelTTrim): void {
    if (this.modelTTrim === trim) return;
    this.modelTTrim = trim;
    if (this.modelId === 'scrambler_01') {
      this.loadModel(this.modelId);
    }
    this.requestRender();
  }

  public getAeroBodyStyle(): AeroBodyStyle {
    return this.aeroBodyStyle;
  }

  public setAeroBodyStyle(style: AeroBodyStyle): void {
    if (this.aeroBodyStyle === style) return;
    this.aeroBodyStyle = style;
    if (this.modelId === 'model_y_14' || this.modelId === 'velomobile_10') {
      this.loadModel(this.modelId, true);
    }
    this.requestRender();
  }

  public getHublessWheelShowcase(): boolean {
    return this.hublessWheelShowcase;
  }

  public getLedLightingShowcase(): boolean {
    return this.ledLightingShowcase;
  }

  public setHublessWheelShowcase(on: boolean): void {
    if (this.hublessWheelShowcase === on && !this.ledLightingShowcase && this.modelId === 'wheel_00') return;
    this.hublessWheelShowcase = on;
    if (on) this.ledLightingShowcase = false;
    if (on) {
      this.loadModel('wheel_00');
      this.explodeGoal = 0.45;
      this.explodeCurrent = 0.45;
      this.applyExplodePose(0.45);
      this.updateGuideLines();
      this.cam.goalTheta = 0.72;
      this.cam.goalPhi = 1.32;
      this.cam.goalRadius = 1.65;
      this.cam.goalTarget.set(0, 0.34, 0);
    } else if (this.modelId === 'wheel_00' && !this.ledLightingShowcase) {
      this.loadModel('wheel_00');
    }
    this.requestRender();
  }

  public setLedLightingShowcase(on: boolean): void {
    if (this.ledLightingShowcase === on && !this.hublessWheelShowcase && this.modelId === 'wheel_00') return;
    this.ledLightingShowcase = on;
    if (on) this.hublessWheelShowcase = false;
    if (on) {
      this.loadModel('wheel_00');
      this.explodeGoal = 0.42;
      this.explodeCurrent = 0.42;
      this.applyExplodePose(0.42);
      this.updateGuideLines();
      this.cam.goalTheta = 0.65;
      this.cam.goalPhi = 1.28;
      this.cam.goalRadius = 1.35;
      this.cam.goalTarget.set(0.02, 0.38, 0);
    } else if (this.modelId === 'wheel_00' && !this.hublessWheelShowcase) {
      this.loadModel('wheel_00');
    }
    this.requestRender();
  }

  public setMoldSplitPercent(pct: number): void {
    this.moldSplitPercent = Math.max(0, Math.min(100, pct));
    this.moldRig.setSplitPercent(this.moldSplitPercent);
    this.requestRender();
  }

  public setMoldTileSeams(show: boolean): void {
    this.moldTileSeamsOn = show;
    this.moldRig.setShowTileSeams(show);
    this.requestRender();
  }

  public setBuildArchitecture(arch: VehicleBuildArchitecture): void {
    this.buildArchitecture = arch;
    if (this.modelId !== 'wheel_00') {
      this.moldRig.rebuildForSpec(BIKE_FRAME_SPECS[this.modelId], arch);
      this.moldRig.setMode(this.moldViewMode);
      this.moldRig.setSplitPercent(this.moldSplitPercent);
      this.moldRig.setShowTileSeams(this.moldTileSeamsOn);
    }
    this.requestRender();
  }

  public exportMoldHalfSTL(half: 'left' | 'right'): boolean {
    if (this.modelId === 'wheel_00') return false;
    const target =
      this.moldViewMode === 'fork'
        ? half === 'left'
          ? this.moldRig.forkFrontGroup
          : this.moldRig.forkRearGroup
        : half === 'left'
          ? this.moldRig.frameLeftGroup
          : this.moldRig.frameRightGroup;
    try {
      const exporter = new STLExporter();
      const buffer = exporter.parse(target, { binary: true });
      const blob = new Blob([buffer as unknown as BlobPart], { type: 'application/sla' });
      const prefix = this.moldViewMode === 'fork' ? 'fork' : 'frame';
      this.triggerBlobDownload(blob, `${this.modelId}_${prefix}_mold_${half}.stl`);
      return true;
    } catch (err) {
      console.error('[Export] failed:', err);
      return false;
    }
  }

  public setFrameShellPreset(preset: FrameShellPresetId): void {
    this.frameShellPreset = preset;
    if (this.modelId === 'wheel_00') {
      this.shellRig.setPreset('off');
    } else {
      this.shellRig.rebuildForSpec(BIKE_FRAME_SPECS[this.modelId], preset);
      this.shellRig.setFinish(this.frameShellFinish);
      this.shellRig.setSplitPercent(this.frameShellSplitPercent);
      this.shellRig.setShowHardware(this.frameShellShowHardware);
    }
    this.refreshEngineeringReports(true);
    this.requestRender();
  }

  public setFrameShellFinish(finish: ShellMaterialFinishId): void {
    this.frameShellFinish = finish;
    this.shellRig.setFinish(finish);
    this.requestRender();
  }

  public setFrameShellSplitPercent(pct: number): void {
    this.frameShellSplitPercent = Math.max(0, Math.min(100, pct));
    this.shellRig.setSplitPercent(this.frameShellSplitPercent);
    this.requestRender();
  }

  public setFrameShellShowHardware(show: boolean): void {
    this.frameShellShowHardware = show;
    this.shellRig.setShowHardware(show);
    this.requestRender();
  }

  public setFrameShellShowForks(show: boolean): void {
    this.frameShellShowForks = show;
    this.shellRig.setShowForks(show);
    this.requestRender();
  }

  public setFrameShellThickness(mode: ShellThicknessMode): void {
    this.frameShellThickness = mode;
    this.shellRig.setThicknessMode(mode);
    this.refreshEngineeringReports(true);
    this.requestRender();
  }

  public exportFrameShellSTL(part: 'left' | 'right' | 'fork' | 'hardware'): boolean {
    if (this.modelId === 'wheel_00' || this.frameShellPreset === 'off') return false;
    const target =
      part === 'hardware'
        ? this.shellRig.hardwareGroup
        : part === 'fork'
          ? this.shellRig.forkShellGroup
          : part === 'left'
            ? this.shellRig.leftShellGroup
            : this.shellRig.rightShellGroup;
    try {
      const exporter = new STLExporter();
      const buffer = exporter.parse(target, { binary: true });
      const blob = new Blob([buffer as unknown as BlobPart], { type: 'application/sla' });
      this.triggerBlobDownload(
        blob,
        `sparky_${this.modelId}_${this.frameShellPreset}_shell_${part}.stl`
      );
      return true;
    } catch (err) {
      console.error('[Export] failed:', err);
      return false;
    }
  }

  private syncStockHandlebarsVisibility(): void {
    const useCustom = this.modelId !== 'wheel_00' && this.handlebarStyle !== 'stock';
    for (const part of this.partRegistry) {
      if (part.id.endsWith('_bars')) {
        part.group.visible = useCustom ? false : part.visible;
      }
    }
  }

  public setHandlebarStyle(style: HandlebarStyleId): void {
    this.handlebarStyle = style;
    this.handlebarWidthMm = style === 'stock' ? null : HANDLEBAR_CATALOG[style].defaultWidthMm;
    this.handlebarRig.setStyle(
      this.modelId === 'wheel_00' ? 'stock' : style,
      this.handlebarWidthMm
    );
    this.syncStockHandlebarsVisibility();
    this.updateRiderPoseLive();
    this.requestRender();
  }

  public setHandlebarWidthMm(widthMm: number | null): void {
    this.handlebarWidthMm = widthMm;
    this.handlebarRig.setWidthMm(widthMm);
    this.updateRiderPoseLive();
    this.requestRender();
  }

  public setHandlebarGallery(show: boolean): void {
    this.handlebarGalleryOn = show;
    this.handlebarRig.setGalleryVisible(show);
    this.requestRender();
  }

  public exportHandlebarSTL(): boolean {
    const target =
      this.handlebarStyle !== 'stock' && this.modelId !== 'wheel_00'
        ? this.handlebarRig.mountedGroup
        : this.handlebarGalleryOn
          ? this.handlebarRig.galleryGroup
          : null;
    if (!target) return false;
    try {
      const exporter = new STLExporter();
      const buffer = exporter.parse(target, { binary: true });
      const blob = new Blob([buffer as unknown as BlobPart], { type: 'application/sla' });
      const tag = this.handlebarStyle !== 'stock' ? this.handlebarStyle : 'all_9_gallery';
      this.triggerBlobDownload(blob, `sparky_handlebar_${tag}.stl`);
      return true;
    } catch (err) {
      console.error('[Export] failed:', err);
      return false;
    }
  }

  /**
   * Exports clean editable 3D vector lines or print-path starter files:
   * - `skeleton_dxf`: parametric frame centerlines, cable paths, jig datums & red DSM hotspots (R12 DXF, mm)
   * - `crease_dxf`: sharp >=28 deg feature-edge wireframe (no diagonal triangle soup) by part layer (R12 DXF, mm)
   * - `paths_json`: structured editable JSON centerlines + stress-reinforced rib passes
   * - `rib_gcode`: bed-safe editable Marlin/Klipper structural rib & reinforcement G-code
   */
  public exportEditablePaths(
    format: 'skeleton_dxf' | 'crease_dxf' | 'paths_json' | 'rib_gcode'
  ): boolean {
    if (format === 'crease_dxf') {
      if (!this.bikeRoot) return false;
      const res = exportMeshCreaseWireframeToDXF(this.bikeRoot, {
        thresholdDeg: 28,
        selectedPartId: null,
      });
      const blob = new Blob([res.dxf], { type: 'application/dxf' });
      this.triggerBlobDownload(blob, `sparky_${this.modelId}_crease_wireframe.dxf`);
      return true;
    }

    if (this.modelId === 'wheel_00') return false;
    const bundle = buildEditablePathBundle(this.modelId, {
      loadCase: this.visualEffects.loadCase,
      riderMassKg: this.visualEffects.riderMassKg,
      solveContext: this.buildStructuralContext(),
      existingReport: this.latestStructuralReport,
    });

    if (format === 'skeleton_dxf') {
      const dxf = exportSkeletonToDXF(bundle);
      this.triggerBlobDownload(
        new Blob([dxf], { type: 'application/dxf' }),
        `sparky_${this.modelId}_centerlines.dxf`
      );
      return true;
    }
    if (format === 'paths_json') {
      const json = exportPrintPathsToJSON(bundle);
      this.triggerBlobDownload(
        new Blob([json], { type: 'application/json' }),
        `sparky_${this.modelId}_print_paths.json`
      );
      return true;
    }
    const gcode = exportPrintPathsToGCode(bundle);
    this.triggerBlobDownload(
      new Blob([gcode], { type: 'text/plain' }),
      `sparky_${this.modelId}_rib_toolpath.gcode`
    );
    return true;
  }

  /** Disabled — 2D SVG blueprint export has been retired in favor of interactive 3D CAD & STL exports. */
  public exportWorkshopBlueprintSVG(): boolean {
    return false;
  }

  private applyPaintShopMaterials(): void {
    const cfg = this.paintShopConfig;
    const finishParams: Record<PaintShopConfig['finish'], { roughness: number; metalness: number }> = {
      matte: { roughness: 0.78, metalness: 0.14 },
      satin: { roughness: 0.42, metalness: 0.48 },
      gloss: { roughness: 0.16, metalness: 0.62 },
      metallic: { roughness: 0.22, metalness: 0.88 },
    };

    if (cfg.presetId === 'default') {
      this.oemMaterialSnapshots.forEach((snap, key) => {
        const mat = this.materials[key];
        mat.color.setHex(snap.color);
        mat.metalness = snap.metalness;
        mat.roughness = snap.roughness;
      });
      this.bagRig.setAccentHex('#f97316');
      return;
    }

    const fp = finishParams[cfg.finish];
    const frameTargets: Array<keyof StudioMaterialLibrary> = [
      'frameBlack',
      'tankBlack',
      'candyRed',
      'limeAnodized',
      'satinFairingWhite',
      'pearlShellWhite',
    ];
    for (const k of frameTargets) {
      const mat = this.materials[k];
      mat.color.set(cfg.frameHex);
      mat.roughness = fp.roughness;
      mat.metalness = fp.metalness;
    }

    const accentTargets: Array<keyof StudioMaterialLibrary> = [
      'orangeAccent',
      'redAnodized',
      'yellowMotor',
      'coralTray',
    ];
    for (const k of accentTargets) {
      this.materials[k].color.set(cfg.accentHex);
    }

    const saddleTargets: Array<keyof StudioMaterialLibrary> = [
      'seatLeather',
      'stitchLeather',
      'lightSeatGray',
    ];
    for (const k of saddleTargets) {
      this.materials[k].color.set(cfg.saddleHex);
    }
    this.bagRig.setAccentHex(cfg.accentHex);
  }

  private syncWorkshopVisibility(): void {
    const showBikes = this.modelId !== 'wheel_00' && !this.partPreviewActive;
    const hasPax =
      showBikes &&
      this.riderPreviewOn &&
      this.twoSeaterMode &&
      Boolean(BIKE_FRAME_SPECS[this.modelId as Exclude<BikeModelId, 'wheel_00'>]?.ergo.passengerSeatAnchor);
    this.riderRig.group.visible = showBikes && this.riderPreviewOn;
    this.passengerRig.group.visible = hasPax;
    this.engineeringRig.group.visible = !this.partPreviewActive;
    this.volumetricShaft.setVisible(
      !this.partPreviewActive &&
        this.visualEffects.volumetricLight &&
        this.visualEffects.quality === 'ultra' &&
        !this.isSoftwareGl
    );
    this.fixtureRig.group.visible = showBikes && this.showFixturesOn;
    this.bagRig.group.visible = showBikes && this.showBespokeBagOn;
    this.cadDimRig.dimGroup.visible = showBikes && this.showDimensionsOn;
    this.cadDimRig.angleGroup.visible = showBikes && this.showAnglesOn;
    this.moldRig.setMode(this.partPreviewActive ? 'off' : this.moldViewMode);
    this.shellRig.setPreset(showBikes ? this.frameShellPreset : 'off');
    this.handlebarRig.setStyle(showBikes ? this.handlebarStyle : 'stock', this.handlebarWidthMm);
    this.handlebarRig.setGalleryVisible(!this.partPreviewActive && this.handlebarGalleryOn);
    this.syncStockHandlebarsVisibility();
  }

  private rebuildWorkshopAccessories(): void {
    this.syncWorkshopVisibility();
    if (this.modelId === 'wheel_00') {
      this.moldRig.rebuildForWheelShowcase(
        this.hublessWheelShowcase ? 'hubless_wheel' : 'wheel_00',
        { materialTier: this.moldMaterialTier }
      );
      this.moldRig.setMode(this.moldViewMode);
      this.moldRig.setSplitPercent(this.moldSplitPercent);
      this.moldRig.setShowTileSeams(this.moldTileSeamsOn);
      this.callbacks.onCadTagsProjected?.([]);
      return;
    }
    const spec = BIKE_FRAME_SPECS[this.modelId];
    this.fixtureRig.rebuildForSpec(spec, this.fitAdjustments);
    this.bagRig.rebuildForBag(spec.bespokeBag);
    this.cadDimRig.rebuildForSpec(spec, this.fitAdjustments);
    this.moldRig.rebuildForSpec(spec, this.buildArchitecture);
    this.moldRig.setMaterialTier(this.moldMaterialTier);
    this.moldRig.setMode(this.moldViewMode);
    this.moldRig.setSplitPercent(this.moldSplitPercent);
    this.moldRig.setShowTileSeams(this.moldTileSeamsOn);
    const barTarget = this.resolvePrimaryBarTarget();
    this.shellRig.setThicknessMode(this.frameShellThickness);
    this.shellRig.rebuildForSpec(
      spec,
      this.frameShellPreset,
      barTarget?.axisLocal,
      barTarget?.pivotLocal
    );
    this.shellRig.setFinish(this.frameShellFinish);
    this.shellRig.setSplitPercent(this.frameShellSplitPercent);
    this.shellRig.setShowHardware(this.frameShellShowHardware);
    this.shellRig.setShowForks(this.frameShellShowForks);
    this.shellRig.setSteeringPose(
      this.steerCurrentRad * (barTarget?.gain ?? 1),
      barTarget?.axisLocal,
      barTarget?.pivotLocal
    );
    this.handlebarRig.setTwistThrottle(!this.classicNonElectric);
    this.handlebarRig.rebuildForSpec(
      spec,
      this.fitAdjustments,
      barTarget?.axisLocal,
      barTarget?.pivotLocal
    );
    this.handlebarRig.setStyle(this.handlebarStyle, this.handlebarWidthMm);
    this.handlebarRig.setSteeringPose(
      this.steerCurrentRad * (barTarget?.gain ?? 1),
      barTarget?.axisLocal,
      barTarget?.pivotLocal
    );
    this.syncStockHandlebarsVisibility();
    this.updateRiderPoseLive();
    this.lastCadTagsSignature = '';
    this.emitProjectedCadTags();
  }

  private updateRiderPoseLive(): void {
    if (this.modelId === 'wheel_00' || !this.riderPreviewOn || this.partPreviewActive) return;
    const spec = BIKE_FRAME_SPECS[this.modelId];
    const adjusted = applyFitAdjustments(spec.ergo, this.fitAdjustments);
    const crankAngle = this.crankSpinGroup ? -this.crankSpinGroup.rotation.z : Math.PI * 0.5;
    const liftY = this.bikeRoot ? this.bikeRoot.position.y : 0;

    // Account for 2P Velomobile shifted front pilot bucket (panX = +0.02 vs 1P -0.04)
    const pilotErgo =
      this.modelId === 'velomobile_10' && this.twoSeaterMode
        ? {
            ...spec.ergo,
            seatAnchor: [spec.ergo.seatAnchor[0] + 0.06, spec.ergo.seatAnchor[1], spec.ergo.seatAnchor[2]] as Vec3,
            backrestTop: spec.ergo.backrestTop
              ? ([spec.ergo.backrestTop[0] + 0.06, spec.ergo.backrestTop[1], spec.ergo.backrestTop[2]] as Vec3)
              : undefined,
          }
        : spec.ergo;

    const rotAround = (p: Vec3, piv: Vec3Tuple, axis: Vec3Tuple, ang: number): Vec3 => {
      _steerAxis.set(axis[0], axis[1], axis[2]).normalize();
      _steerQuat.setFromAxisAngle(_steerAxis, ang);
      _steerPivot.set(piv[0], piv[1], piv[2]);
      _vA.set(p[0], p[1], p[2]).sub(_steerPivot).applyQuaternion(_steerQuat).add(_steerPivot);
      return [_vA.x, _vA.y, _vA.z];
    };

    // Rotate nominal handlebar grips live around the true steering bar axis (single bar OR dual side-sticks),
    // or track live 3D swapped handlebar grip positions directly when a custom bar is mounted.
    let steerOverride: { leftGrip: Vec3; rightGrip: Vec3 } | undefined;
    const customBarGrips = this.handlebarRig.getWorldGripAnchors();
    if (customBarGrips) {
      steerOverride = {
        leftGrip: [
          customBarGrips.leftGrip[0],
          customBarGrips.leftGrip[1] - liftY,
          customBarGrips.leftGrip[2],
        ],
        rightGrip: [
          customBarGrips.rightGrip[0],
          customBarGrips.rightGrip[1] - liftY,
          customBarGrips.rightGrip[2],
        ],
      };
    } else if (Math.abs(this.steerCurrentRad) > 0.002 && this.steeringTargets.length > 0) {
      const stickL = this.steeringTargets.find((t) => t.role === 'bar_left');
      const stickR = this.steeringTargets.find((t) => t.role === 'bar_right');
      if (stickL && stickR) {
        steerOverride = {
          leftGrip: rotAround(
            adjusted.barGripLeft,
            stickL.pivotLocal,
            stickL.axisLocal,
            this.steerCurrentRad * (stickL.gain ?? 1)
          ),
          rightGrip: rotAround(
            adjusted.barGripRight,
            stickR.pivotLocal,
            stickR.axisLocal,
            this.steerCurrentRad * (stickR.gain ?? 1)
          ),
        };
      } else {
        const barTarget = this.resolvePrimaryBarTarget();
        if (barTarget) {
          const ang = this.steerCurrentRad * (barTarget.gain ?? 1);
          const adjustedPivot: Vec3Tuple = [
            barTarget.pivotLocal[0] + this.fitAdjustments.barReachMm / 1000,
            barTarget.pivotLocal[1] + this.fitAdjustments.barRiseMm / 1000,
            barTarget.pivotLocal[2],
          ];
          steerOverride = {
            leftGrip: rotAround(adjusted.barGripLeft, adjustedPivot, barTarget.axisLocal, ang),
            rightGrip: rotAround(adjusted.barGripRight, adjustedPivot, barTarget.axisLocal, ang),
          };
        }
      }
    }

    this.riderRig.updatePose(
      pilotErgo,
      this.riderMeasurements,
      this.fitAdjustments,
      crankAngle,
      steerOverride
    );
    this.riderRig.group.position.y = liftY;

    // Update 2P passenger / stoker mannequin cleanly when active
    if (this.twoSeaterMode && pilotErgo.passengerSeatAnchor) {
      const paxPose = solvePassengerPose(pilotErgo, this.passengerHeightCm, crankAngle);
      if (paxPose) {
        this.passengerRig.applySolvedPose(
          paxPose,
          {
            heightCm: this.passengerHeightCm,
            inseamCm: Math.round(this.passengerHeightCm * 0.468),
            torsoRatio: 1.0,
            armRatio: 1.0,
          },
          pilotErgo.postureStyle
        );
        this.passengerRig.group.position.y = liftY;
        this.passengerRig.group.visible = true;
      }
    } else {
      this.passengerRig.group.visible = false;
    }
  }

  private emitProjectedCadTags(): void {
    if (!this.callbacks.onCadTagsProjected) return;
    if (this.modelId === 'wheel_00' || (!this.showDimensionsOn && !this.showAnglesOn)) {
      if (this.lastCadTagsSignature !== '') {
        this.lastCadTagsSignature = '';
        this.callbacks.onCadTagsProjected([]);
      }
      return;
    }

    const width = this.renderer.domElement.clientWidth;
    const height = this.renderer.domElement.clientHeight;
    if (width < 120 || height < 120) return;

    const rawTags = [
      ...(this.showDimensionsOn ? this.cadDimRig.dimTags : []),
      ...(this.showAnglesOn ? this.cadDimRig.angleTags : []),
    ];
    const projected: ProjectedCadTag[] = [];
    for (const tag of rawTags) {
      _projWorld.set(tag.worldPos[0], tag.worldPos[1], tag.worldPos[2]);
      _projNdc.copy(_projWorld).project(this.camera);
      if (_projNdc.z < -1 || _projNdc.z > 1) continue;
      const sx = (_projNdc.x * 0.5 + 0.5) * width;
      const sy = (-_projNdc.y * 0.5 + 0.5) * height;
      if (sx < 10 || sx > width - 10 || sy < 10 || sy > height - 10) continue;
      projected.push({
        id: tag.id,
        label: tag.label,
        x: Math.round(sx),
        y: Math.round(sy),
        color: tag.color,
      });
    }
    const sig = projected.map((p) => `${p.id}:${p.x},${p.y}:${p.label}`).join('|');
    if (sig !== this.lastCadTagsSignature) {
      this.lastCadTagsSignature = sig;
      this.callbacks.onCadTagsProjected(projected);
    }
  }

  private applyLightState(): void {
    if (this.headlightBeam) this.headlightBeam.visible = this.lightsOn;
    if (this.headlightPointLight) this.headlightPointLight.intensity = this.lightsOn ? 1.1 : 0;
    this.headlightLensMeshes.forEach((m) => {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = this.lightsOn ? 1.75 : 0.15;
      mat.toneMapped = !this.lightsOn;
      mat.needsUpdate = true;
    });
    this.taillightLensMeshes.forEach((m) => {
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = this.lightsOn ? 1.65 : 0.25;
      mat.toneMapped = !this.lightsOn;
      mat.needsUpdate = true;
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

    if (this.rulerModeOn) {
      if (hits.length > 0) {
        const pt: Vec3 = [hits[0].point.x, hits[0].point.y, hits[0].point.z];
        if (!this.rulerPointA || (this.rulerPointA && this.rulerPointB)) {
          this.rulerPointA = pt;
          this.rulerPointB = null;
          this.cadDimRig.updateRuler(this.rulerPointA, null);
          this.callbacks.onRulerChanged?.(null, true);
        } else {
          this.rulerPointB = pt;
          const m = this.cadDimRig.updateRuler(this.rulerPointA, this.rulerPointB);
          this.callbacks.onRulerChanged?.(m, true);
        }
        this.requestRender();
      }
      return;
    }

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
        this.applySteeringPose(this.steerCurrentRad);
        this.refreshEngineeringReports(true);
      } else {
        needsMoreFrames = true;
        this.applySteeringPose(this.steerCurrentRad);
      }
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

    this.volumetricShaft.update(this.elapsedSimSec);
    this.engineeringRig.update(this.elapsedSimSec);

    // Distance-based LOD controller (zero per-frame allocations in steady state; ±0.35m hysteresis)
    if (this.bikeRoot && !this.partPreviewActive) {
      const prevTier = this.lodController.getActiveTier();
      const nextTier = this.lodController.update(this.cam.radius);
      if (nextTier !== prevTier && this.latestRuntimeQuality) {
        const wasZebra = this.zebraRig.isEnabled();
        this.latestRuntimeQuality = {
          budget: measureRuntimeBudget(this.bikeRoot, nextTier),
          texel: wasZebra
            ? this.latestRuntimeQuality.texel
            : measureTexelDensityStats(this.bikeRoot),
        };
      }
    }

    // Keep live 3D Rider Mannequin synchronized with pedaling cranks & steering bars
    if (this.riderPreviewOn && this.modelId !== 'wheel_00') {
      this.updateRiderPoseLive();
    }

    // Keep live ambient LED breathing, Road Bike turn/laser demo & subtle structural strain-pop pulse active on hardware GPU
    if (
      !this.isSoftwareGl &&
      (this.modelId === 'wheel_00' ||
        this.engineeringRig.hasActiveStrainPop() ||
        (this.modelId === 'road_aero_13' && (this.lightsOn || this.turnSignalMode !== 'off')))
    ) {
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
      this.postPipeline.render();
      if (this.labelMode !== 'off' && (this.labelsDirty || keepAnimating || this.isDraggingCamera || Boolean(this.draggingPartId))) {
        this.emitProjectedLabels();
      }
      if (this.showDimensionsOn || this.showAnglesOn) {
        this.emitProjectedCadTags();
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

    this.lodController.dispose();
    this.zebraRig.dispose();
    if (this.bikeRoot) {
      this.scene.remove(this.bikeRoot);
      this.disposeBikeGroup(this.bikeRoot);
    }
    this.guideLines.geometry.dispose();
    this.guideLinesMat.dispose();
    this.riderRig.dispose();
    this.passengerRig.dispose();
    this.clearFitHardware();
    this.fitHardwareMat.dispose();
    this.fitCollarMat.dispose();
    this.partPreviewRig?.dispose();
    this.fixtureRig.dispose();
    this.bagRig.dispose();
    this.cadDimRig.dispose();
    this.moldRig.dispose();
    this.shellRig.dispose();
    this.handlebarRig.dispose();
    disposeStudioMaterials(this.materials);
    this.wasmCollisionWorld?.dispose();
    this.wasmCollisionWorld = null;
    this.engineeringRig.dispose();
    this.volumetricShaft.dispose();
    this.postPipeline.dispose();
    this.studioFloor.dispose();
    this.pmremEnvTexture?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
