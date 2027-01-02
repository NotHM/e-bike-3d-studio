import type * as THREE from 'three';

export type BikeModelId =
  | 'wheel_00'
  | 'scrambler_01'
  | 'cruiser_02'
  | 'cargo_05'
  | 'rtrike_06'
  | 'rtrike_07'
  | 'rtrike_08'
  | 'hubless_09'
  | 'velomobile_10'
  | 'cargo_front_11'
  | 'tandem_12'
  | 'road_aero_13'
  | 'model_y_14';

export type ModelTTrim = 'standard' | 'mx_trail' | 'cafe_cargo';
export type AeroBodyStyle = 'panoramic' | 'roadster' | 'streamliner' | 'touring';
export type ShowcaseMode = 'none' | 'hubless_wheel' | 'led_lighting';
export type MoldMaterialTier = 'petg_t1' | 'pa12cf_t2' | 'cfrp_splash_t3' | 'billet_7075_t4';

export type StudioCollectionView = 'classics' | 'ebikes' | 'emotos_velomobiles';

export type CruiserDrivetrainMode = 'hub_chain' | 'mid_drive' | 'direct_chainless';
export type CruiserTankMode = 'storage' | 'battery';
export type ShellThicknessMode = 'slim' | 'thick';

export type CameraPreset = 'hero' | 'side' | 'seat' | 'front' | 'rear' | 'top';
export type DragAxisMode = 'free' | 'x' | 'y' | 'z';
export type LabelMode = 'off' | 'parts' | 'detailed';

export interface ProjectedCadTag {
  id: string;
  label: string;
  x: number;
  y: number;
  color: 'amber' | 'sky' | 'violet' | 'emerald';
}

export interface ProjectedCallout {
  id: string;
  partId: string;
  tier: 'part' | 'subpart';
  label: string;
  detail?: string;
  priceUsd?: number;
  category: PartCategory;
  /** Exact 2D viewport pixel on the 3D surface feature */
  anchorX: number;
  anchorY: number;
  /** Decluttered callout pill center coordinate */
  labelX: number;
  labelY: number;
  /** Clean orthogonal elbow bend point for the SVG leader line */
  elbowX: number;
  elbowY: number;
  /** Pill layout width/height in pixels */
  width: number;
  height: number;
  /** Which side of the pill the leader connects to */
  align: 'left' | 'right';
  depth: number;
  selected: boolean;
  dimmed: boolean;
}

export type PartCategory =
  | 'Chassis'
  | 'Bodywork'
  | 'Custom 2-Seater'
  | 'Powertrain'
  | 'Suspension'
  | 'Wheels'
  | 'Cockpit'
  | 'Lighting'
  | 'Drivetrain'
  | 'Accessories';

export interface LocalBoxBounds {
  min: [number, number, number];
  max: [number, number, number];
}

export interface MechanicalFitRule {
  /** Allowed overlap depth when parts are aligned in their mechanical socket (meters) */
  maxSocketOverlap: number;
  /** Maximum radial/positional tolerance from nominal relative position where mechanical fit applies (meters) */
  alignmentTolerance: number;
  /** Optional directional assembly axis along which the part slides into the socket */
  slideAxis?: [number, number, number];
}

export interface BikeCompartmentMeta {
  id: string;
  partId: string;
  label: string;
  /** 0 = closed, 1 = fully open */
  openRatio: number;
  /** Maximum articulation angle in degrees (for hinged doors/lids) */
  maxAngleDeg?: number;
  /** Whether the compartment slides (e.g., removable battery bay) vs hinges */
  motionType: 'hinge' | 'slide';
}

export interface BikeSubcomponentMeta {
  id: string;
  name: string;
  /** Concise description of what this subcomponent does */
  role: string;
  /** Estimated OEM / replacement unit cost in USD */
  priceUsd: number;
}

export interface BikePartMeta {
  id: string;
  name: string;
  category: PartCategory;
  desc: string;
  /** Estimated assembly / replacement cost in USD */
  priceUsd: number;
  /** Itemized subcomponents inside this assembly with descriptions and costs */
  subcomponents: BikeSubcomponentMeta[];
  visible: boolean;
  isMoved?: boolean;
  collidingWith?: string[];
  seatedWith?: string[];
  /** Articulated compartments owned by this part assembly */
  compartments?: BikeCompartmentMeta[];
}

export interface RegisteredPart extends BikePartMeta {
  group: THREE.Group;
  basePos: THREE.Vector3;
  explodeVec: THREE.Vector3;
  /** Additional user-dragged offset in world space applied on top of exploded position */
  manualOffset: THREE.Vector3;
  /** Tight local-space bounding boxes of solid sub-meshes (excludes beams/lights/virtual helpers) */
  localColliders: LocalBoxBounds[];
  /** Nominal local union AABB for fast broadphase */
  localUnionBox: LocalBoxBounds;
  /** Mechanical fit tolerances keyed by partner partId */
  mechanicalFits: Record<string, MechanicalFitRule>;
  meshes: THREE.Mesh[];
}

export interface CollisionFeedback {
  movingPartId: string | null;
  blockedByIds: string[];
  blockedByNames: string[];
  seatedWithIds: string[];
  hitFloor: boolean;
}

export interface BikeModelMeta {
  id: BikeModelId;
  shortName: string;
  tabLabel: string;
  mobileLabel: string;
  accentHex: string;
  subtitle: string;
  hudLabel: string;
  batPct: number;
  mode: string;
  maxSpeed: number;
  fullTitle: string;
  specs: {
    motorWatts: number;
    batteryWh: number;
    tireSpec: string;
    frameType: string;
  };
}

export interface SceneMetrics {
  modelId: BikeModelId;
  partCount: number;
  meshCount: number;
  triangleCount: number;
  drawCalls: number;
  isSoftwareGl: boolean;
}

export type HardwareProfileId = 'phone-edge' | 'macbook-pro' | 'hybrid-cluster';

export type QuantizationTier = 'Q4_K_M' | 'Q8_0' | 'FP16';

export interface HardwareProfile {
  id: HardwareProfileId;
  name: string;
  deviceClass: string;
  arch: string;
  totalMemoryGb: number;
  agentMemoryBudgetGb: number;
  cpuCores: number;
  maxConcurrentAgents: number;
  gpuBackend: string;
  quantization: QuantizationTier;
  thermalCapWatts: number;
  webglPixelRatioCap: number;
  maxTrianglesBudget: number;
}

export interface SwarmAgentSpec {
  id: string;
  name: string;
  role: string;
  memoryFootprintGb: number;
  estimatedMs: Record<HardwareProfileId, number>;
  dependsOn: string[];
  modelTier: string;
  critical: boolean;
}

export interface ScheduledAgentRun {
  agent: SwarmAgentSpec;
  status: 'queued' | 'running' | 'completed' | 'throttled';
  assignedWorker: number;
  allocatedMemoryGb: number;
  quantization: QuantizationTier;
  estimatedMs: number;
  wave: number;
}

export interface SwarmAllocationPlan {
  profile: HardwareProfile;
  effectiveConcurrency: number;
  totalPeakMemoryGb: number;
  memoryUtilizationPct: number;
  waves: ScheduledAgentRun[][];
  totalEstimatedMs: number;
  thermalWarning: boolean;
}

export type PipelineStageStatus = 'pending' | 'running' | 'passed' | 'failed';

export interface PipelineStage {
  id: string;
  name: string;
  command: string;
  dependsOn: string[];
  agentId: string;
  durationMs: Record<HardwareProfileId, number>;
  artifactLabel: string;
  status: PipelineStageStatus;
  outputSummary: string;
}

export interface BudgetEvaluation {
  withinTriangleBudget: boolean;
  triangleUsagePct: number;
  withinMemoryBudget: boolean;
  recommendedPixelRatio: number;
  notes: string[];
}

export type RenderQualityTier = 'performance' | 'balanced' | 'ultra';
export type StructuralLoadCase = 'iso_vertical' | 'bump_25g' | 'brake_10g' | 'motor_torque';
export type FrameMaterialOverride = 'auto' | 'steel_4130_crmo' | 'al_6061_t6' | 'cfrp_ud_t800';

export interface StructuralStrainHotspot {
  tubeId: string;
  label: string;
  position: [number, number, number];
  fos: number;
  vonMisesMpa: number;
  severity: 'critical' | 'warn';
  advice: string;
}

export interface GeometricCollisionHotspot {
  id: string;
  severity: 'critical' | 'warn';
  category:
    | 'tire_circumference'
    | 'spoke_envelope'
    | 'fork_crown_clearance'
    | 'steering_sweep'
    | 'tube_interference';
  partA: string;
  partB: string;
  position: [number, number, number];
  penetrationMm: number;
  clearanceMm: number;
  measurement: string;
  advice: string;
}

export interface VisualEffectsConfig {
  quality: RenderQualityTier;
  reflections: boolean;
  bloom: boolean;
  volumetricLight: boolean;
  enrichedMeshes: boolean;
  showCogOverlay: boolean;
  showStressHeatmap: boolean;
  /** Subtle red 4-arc stress-vein indicator for DSM structural overload */
  showStrainPop?: boolean;
  /** Subtle yellow 4-arc collision/clearance indicator for tire/spoke/tube interference */
  showCollisionPop?: boolean;
  zebraCurvature: boolean;
  loadCase: StructuralLoadCase;
  riderMassKg: number;
  /** Live tube wall thickness multiplier (0.55x..2.0x) for structural safety iteration */
  tubeWallScale?: number;
  /** Live tube outer diameter multiplier (0.75x..1.45x) for structural safety iteration */
  tubeOdScale?: number;
  /** Live frame alloy/composite override */
  frameMaterialOverride?: FrameMaterialOverride;
}

export interface PartMassEntry {
  partId: string;
  label: string;
  materialId: string;
  massKg: number;
  cog: [number, number, number];
}

export interface VehicleMassReport {
  modelId: BikeModelId;
  totalMassKg: number;
  cogWorld: [number, number, number];
  frontWeightPct: number;
  rearWeightPct: number;
  inertiaDiagKgM2: [number, number, number];
  parts: PartMassEntry[];
  solver: 'rust_wasm' | 'ts_fallback';
}

export interface TubeStressResult {
  id: string;
  label: string;
  a: [number, number, number];
  b: [number, number, number];
  axialForceN: number;
  bendingMomentNm: number;
  vonMisesMpa: number;
  yieldMpa: number;
  fos: number;
  /** 0..1 normalized stress intensity for heatmap coloring */
  stressRatio: number;
}

export interface FrameStructuralReport {
  modelId: Exclude<BikeModelId, 'wheel_00'>;
  loadCase: StructuralLoadCase;
  riderMassKg: number;
  peakVonMisesMpa: number;
  maxDeflectionMm: number;
  minFos: number;
  iso4210Pass: boolean;
  criticalTubeId: string;
  tubes: TubeStressResult[];
  solver: 'rust_wasm_dsm_3d' | 'ts_fallback_dsm_3d';
  bbLateralStiffnessNPerMm?: number;
  htTorsionalStiffnessNmPerDeg?: number;
  frameTubesMassKg?: number;
  stwRatioNMmPerKg?: number;
  verticalComplianceMmPerKn?: number;
  estimatedFatigueCycles?: number;
  fatiguePassIso4210?: boolean;
  hazKnockdownFactor?: number;
  hydroformThinningPass?: boolean;
}

export interface CrossDisciplineQaSummary {
  modelId: string;
  bomRev: string;
  specShaShort: string;
  overallScore: number;
  overallGrade: 'A+' | 'A' | 'B' | 'C';
  cad: {
    score: number;
    watertightParts: number;
    auditedParts: number;
    minDraftDeg: number;
    wallCvPct: number;
    g2SmoothPct: number;
    chordalDevMm: number;
    flatnessRmsMm: number;
    targetRaUm: number;
  };
  runtime: {
    score: number;
    lodNearM: number;
    lodFarM: number;
    targetHeroPxPerM: number;
    overdrawBudget: number;
  };
  bikeEng: {
    score: number;
    stwRatioNMmPerKg: number;
    bbLateralNMm: number;
    htTorsionalNmDeg: number;
    verticalComplianceMmKn: number;
    fatigueCycles: number;
    fatiguePassIso4210: boolean;
    hazKnockdown: number;
    spokeLengthDsMm: number;
    spokeLengthNdsMm: number;
    wheelDishRatio: number;
    iso286BearingFit: string;
    rimErdMm: number;
    serviceabilityScore: number;
  };
  hardDefectCount: number;
  advisoryCount: number;
  advisories: string[];
  exportPayload: Record<string, unknown>;
}
