import { useCallback, useEffect, useRef, useState } from 'react';
import { CadViewportToolbar } from './components/CadViewportToolbar';
import { ControlDock } from './components/ControlDock';
import { InspectorDrawer, type InspectorTab } from './components/InspectorDrawer';
import type { BuildSubTab, RuntimeQualitySnapshot } from './components/inspector/BuildTab';
import { TelemetryHud } from './components/TelemetryHud';
import { TopBar } from './components/TopBar';
import { ViewportLabelsOverlay } from './components/ViewportLabelsOverlay';
import {
  isClassicNonElectricModel,
  resolveCollectionViewForModel,
  resolveModelId,
  STUDIO_COLLECTION_VIEWS,
} from './data/models';
import type { PartLibraryItem } from './data/partLibrary';
import { DEFAULT_VISUAL_EFFECTS } from './logic/engineeringAnalysis';
import {
  clearFitProfile,
  createDefaultFitProfile,
  getModelAdjustments,
  loadFitProfile,
  saveFitProfile,
  withModelAdjustments,
  type SavedFitProfile,
  type VehicleModelId,
} from './logic/fitProfileStorage';
import { DEFAULT_PAINT_CONFIG, type PaintShopConfig } from './logic/frameGeometry';
import {
  getRecommendedShellForModel,
  type FrameShellPresetId,
  type ShellMaterialFinishId,
} from './logic/frameShellPresets';
import {
  HANDLEBAR_CATALOG,
  type HandlebarStyleId,
} from './logic/handlebarCatalog';
import type { VehicleBuildArchitecture } from './logic/minimalistBom';
import {
  DEFAULT_FIT_ADJUSTMENTS,
  type FitAdjustments,
  type RiderMeasurements,
} from './logic/riderErgonomics';
import type { RulerMeasurement } from './three/cadDimensions';
import { EBikeSceneEngine } from './three/EBikeSceneEngine';
import type { MoldViewMode } from './three/moldTooling';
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
  ModelTTrim,
  MoldMaterialTier,
  ProjectedCadTag,
  ProjectedCallout,
  SceneMetrics,
  ShellThicknessMode,
  ShowcaseMode,
  StudioCollectionView,
  VehicleMassReport,
  VisualEffectsConfig,
} from './types/studio';

function resolveInitialModelAndView(): {
  model: BikeModelId;
  view: StudioCollectionView;
  chainless: boolean;
  showcase: ShowcaseMode;
  aeroBodyStyle: AeroBodyStyle;
} {
  if (typeof window === 'undefined') {
    return {
      model: 'road_aero_13',
      view: 'classics',
      chainless: false,
      showcase: 'none',
      aeroBodyStyle: 'panoramic',
    };
  }
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  const showcaseParam = params.get('showcase');
  const bodyParam = params.get('body');
  const aeroBodyStyle: AeroBodyStyle =
    bodyParam === 'panoramic' ||
    bodyParam === 'roadster' ||
    bodyParam === 'streamliner' ||
    bodyParam === 'touring'
      ? bodyParam
      : 'panoramic';
  const showcase: ShowcaseMode =
    showcaseParam === 'hubless_wheel'
      ? 'hubless_wheel'
      : showcaseParam === 'led_lighting'
        ? 'led_lighting'
        : 'none';
  const explicitView: StudioCollectionView | null =
    viewParam === 'classics' || viewParam === 'ebikes' || viewParam === 'emotos_velomobiles'
      ? viewParam
      : null;
  const resolved = resolveModelId(params.get('model'));
  const chainless = params.get('drivetrain') === 'direct' || params.get('chainless') === '1';

  if (showcase === 'hubless_wheel') {
    return { model: 'hubless_09', view: 'emotos_velomobiles', chainless, showcase, aeroBodyStyle };
  }
  if (showcase === 'led_lighting') {
    return { model: 'wheel_00', view: 'ebikes', chainless, showcase, aeroBodyStyle };
  }
  if (resolved) {
    const view = explicitView ?? resolveCollectionViewForModel(resolved, false);
    return { model: resolved, view, chainless, showcase: 'none', aeroBodyStyle };
  }
  if (explicitView) {
    return {
      model: STUDIO_COLLECTION_VIEWS[explicitView].items[0].modelId,
      view: explicitView,
      chainless,
      showcase: 'none',
      aeroBodyStyle,
    };
  }
  return {
    model: 'road_aero_13',
    view: 'classics',
    chainless: false,
    showcase: 'none',
    aeroBodyStyle,
  };
}

function syncUrlQuery(
  model: BikeModelId,
  view: StudioCollectionView,
  showcase: ShowcaseMode
): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (showcase === 'hubless_wheel' || showcase === 'led_lighting') {
    params.set('showcase', showcase);
    params.delete('model');
    params.delete('view');
  } else {
    params.delete('showcase');
    params.set('model', model);
    params.set('view', view);
  }
  const qs = params.toString();
  const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
  window.history.replaceState(null, '', nextUrl);
}

function asVehicleId(modelId: BikeModelId): VehicleModelId | null {
  return modelId === 'wheel_00' ? null : modelId;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EBikeSceneEngine | null>(null);
  const initialLaunchRef = useRef(resolveInitialModelAndView());
  const initialProfileRef = useRef<SavedFitProfile>(loadFitProfile());

  const initialModel = initialLaunchRef.current.model;
  const initialVehicleId = asVehicleId(initialModel);
  const initialAdj = initialVehicleId
    ? getModelAdjustments(initialProfileRef.current, initialVehicleId)
    : { ...DEFAULT_FIT_ADJUSTMENTS };

  const [collectionView, setCollectionView] = useState<StudioCollectionView>(
    initialLaunchRef.current.view
  );
  const [activeModel, setActiveModel] = useState<BikeModelId>(initialModel);
  const [activeShowcase, setActiveShowcase] = useState<ShowcaseMode>(
    initialLaunchRef.current.showcase
  );
  const [modelTTrim, setModelTTrim] = useState<ModelTTrim>('standard');
  const [aeroBodyStyle, setAeroBodyStyle] = useState<AeroBodyStyle>(
    initialLaunchRef.current.aeroBodyStyle
  );
  const [cruiserDrivetrainMode, setCruiserDrivetrainMode] = useState<CruiserDrivetrainMode>(
    initialLaunchRef.current.chainless ? 'direct_chainless' : 'hub_chain'
  );
  const [cruiserTankMode, setCruiserTankMode] = useState<CruiserTankMode>('battery');
  const [parts, setParts] = useState<BikePartMeta[]>([]);
  const [compartments, setCompartments] = useState<BikeCompartmentMeta[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [explodePercent, setExplodePercent] = useState<number>(0);
  const [dragAxisMode, setDragAxisMode] = useState<DragAxisMode>('free');
  const [collisionEnabled, setCollisionEnabled] = useState<boolean>(true);
  const [hasAnyMovedPart, setHasAnyMovedPart] = useState<boolean>(false);
  const [collisionFeedback, setCollisionFeedback] = useState<CollisionFeedback | null>(null);
  const [activeView, setActiveView] = useState<CameraPreset>('hero');
  const [twoSeaterMode, setTwoSeaterMode] = useState<boolean>(false);
  const [steerDeg, setSteerDeg] = useState<number>(0);
  const [compartmentsOpenPct, setCompartmentsOpenPct] = useState<number>(0);
  const [lightsOn, setLightsOn] = useState<boolean>(false);
  const [turnSignalMode, setTurnSignalMode] = useState<'off' | 'left' | 'right' | 'hazard'>('off');
  const [driveActive, setDriveActive] = useState<boolean>(false);
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [wireframeMode, setWireframeMode] = useState<boolean>(false);
  const [structuralHubMode, setStructuralHubMode] = useState<boolean>(true);
  const [structuralCutaway, setStructuralCutaway] = useState<boolean>(false);
  const [studioBright, setStudioBright] = useState<boolean>(false);
  const [labelMode, setLabelMode] = useState<LabelMode>('off');
  const [projectedLabels, setProjectedLabels] = useState<ProjectedCallout[]>([]);
  const userDismissedAutoLabelsRef = useRef<boolean>(false);
  const [speedMph, setSpeedMph] = useState<number>(0);
  const [metrics, setMetrics] = useState<SceneMetrics | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Unified Inspector Drawer + minimal HUD chrome state
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('parts');
  const [buildSubTab, setBuildSubTab] = useState<BuildSubTab>('paint');
  const [activeLibraryPreviewId, setActiveLibraryPreviewId] = useState<string | null>(null);
  const [hudMinimized, setHudMinimized] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [shortcutsOpen, setShortcutsOpen] = useState<boolean>(false);

  // Bike Fit (persisted locally), Fabrication, Paint, Shells, Molds & CAD Tools
  const [fitProfile, setFitProfile] = useState<SavedFitProfile>(initialProfileRef.current);
  const [riderPreview, setRiderPreview] = useState<boolean>(false);
  const [riderMeasurements, setRiderMeasurements] = useState<RiderMeasurements>({
    ...initialProfileRef.current.riderMeasurements,
  });
  const [posture01, setPosture01] = useState<number>(initialProfileRef.current.posture01);
  const [passengerHeightCm, setPassengerHeightCm] = useState<number>(
    initialProfileRef.current.passengerHeightCm
  );
  const [fitAdjustments, setFitAdjustments] = useState<FitAdjustments>(initialAdj);

  const [showFixtures, setShowFixtures] = useState<boolean>(false);
  const [showBespokeBag, setShowBespokeBag] = useState<boolean>(false);
  const [paintConfig, setPaintConfig] = useState<PaintShopConfig>({ ...DEFAULT_PAINT_CONFIG });
  const [moldViewMode, setMoldViewMode] = useState<MoldViewMode>('off');
  const [moldMaterialTier, setMoldMaterialTier] = useState<MoldMaterialTier>('petg_t1');
  const [moldSplitPercent, setMoldSplitPercent] = useState<number>(45);
  const [moldTileSeams, setMoldTileSeams] = useState<boolean>(true);
  const [buildArchitecture, setBuildArchitecture] =
    useState<VehicleBuildArchitecture>('minimalist_direct_drive');
  const [frameShellPreset, setFrameShellPreset] = useState<FrameShellPresetId>('off');
  const [frameShellFinish, setFrameShellFinish] = useState<ShellMaterialFinishId>('carbon_3k');
  const [frameShellSplitPercent, setFrameShellSplitPercent] = useState<number>(0);
  const [frameShellShowHardware, setFrameShellShowHardware] = useState<boolean>(true);
  const [frameShellShowForks, setFrameShellShowForks] = useState<boolean>(true);
  const [frameShellThickness, setFrameShellThickness] = useState<ShellThicknessMode>('thick');
  const [handlebarStyle, setHandlebarStyle] = useState<HandlebarStyleId>('stock');
  const [handlebarWidthMm, setHandlebarWidthMm] = useState<number | null>(null);
  const [handlebarGallery, setHandlebarGallery] = useState<boolean>(false);
  const [showDimensions, setShowDimensions] = useState<boolean>(false);
  const [showAngles, setShowAngles] = useState<boolean>(false);
  const [rulerMode, setRulerMode] = useState<boolean>(false);
  const [rulerMeasurement, setRulerMeasurement] = useState<RulerMeasurement | null>(null);
  const [rulerHasPointA, setRulerHasPointA] = useState<boolean>(false);
  const [cadTags, setCadTags] = useState<ProjectedCadTag[]>([]);
  const [visualEffects, setVisualEffects] = useState<VisualEffectsConfig>({
    ...DEFAULT_VISUAL_EFFECTS,
  });
  const [wasmReady, setWasmReady] = useState<boolean>(false);
  const [massReport, setMassReport] = useState<VehicleMassReport | null>(null);
  const [structuralReport, setStructuralReport] = useState<FrameStructuralReport | null>(null);
  const [collisionHotspots, setCollisionHotspots] = useState<GeometricCollisionHotspot[]>([]);
  const [runtimeQuality, setRuntimeQuality] = useState<RuntimeQualitySnapshot | null>(null);

  // Persist Bike Fit profile whenever it updates
  useEffect(() => {
    saveFitProfile(fitProfile);
  }, [fitProfile]);

  // Keep 3D callout labels safely clear of open right-hand desktop drawer (344px + 16px)
  const syncLabelInset = useCallback(() => {
    const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 640;
    engineRef.current?.setLabelsRightInset(inspectorOpen && isDesktop ? 360 : 16);
  }, [inspectorOpen]);

  useEffect(() => {
    syncLabelInset();
  }, [syncLabelInset]);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        setHudMinimized(true);
      }
      syncLabelInset();
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [syncLabelInset]);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const engine = new EBikeSceneEngine(
      mount,
      {
        onPartsChanged: (nextParts) => setParts(nextParts),
        onCompartmentsChanged: (nextComp) => setCompartments(nextComp),
        onPartSelected: (nextId) => setSelectedPartId(nextId),
        onSpeedChanged: (nextSpeed) => setSpeedMph(nextSpeed),
        onMetricsChanged: (nextMetrics) => {
          setMetrics(nextMetrics);
          setRuntimeQuality(engineRef.current?.getRuntimeQualitySnapshot() ?? null);
        },
        onLabelsProjected: (nextLabels) => setProjectedLabels(nextLabels),
        onCadTagsProjected: (nextTags) => setCadTags(nextTags),
        onRulerChanged: (measurement, hasA) => {
          setRulerMeasurement(measurement);
          setRulerHasPointA(hasA);
        },
        onCollisionChanged: (feedback) => setCollisionFeedback(feedback),
        onAnyPartMovedChanged: (moved) => setHasAnyMovedPart(moved),
        onContextLost: (lost) => setContextLost(lost),
        onLightsChanged: (nextLightsOn) => setLightsOn(nextLightsOn),
        onWasmReadyChanged: (ready) => setWasmReady(ready),
        onEngineeringReportsChanged: (mass, structural, collisions) => {
          setMassReport(mass);
          setStructuralReport(structural);
          setCollisionHotspots(collisions);
        },
      },
      initialLaunchRef.current.model
    );
    engineRef.current = engine;
    const initReports = engine.getLatestEngineeringReports();
    setMassReport(initReports.mass);
    setStructuralReport(initReports.structural);
    setRuntimeQuality(engine.getRuntimeQualitySnapshot());

    const isClassic = STUDIO_COLLECTION_VIEWS[initialLaunchRef.current.view].isNonElectric;
    const initMode: CruiserDrivetrainMode = initialLaunchRef.current.chainless
      ? 'direct_chainless'
      : 'hub_chain';
    engine.setDrivetrainOptions({
      classicNonElectric: isClassic,
      cruiserDrivetrainMode: initMode,
      cruiserTankMode: 'battery',
      modelId: initialLaunchRef.current.model,
    });
    engine.setRiderMeasurements(initialProfileRef.current.riderMeasurements);
    engine.setPassengerHeightCm(initialProfileRef.current.passengerHeightCm);
    engine.setFitAdjustments(initialAdj);
    engine.setMoldMaterialTier('petg_t1');
    if (initialLaunchRef.current.aeroBodyStyle !== 'panoramic') {
      engine.setAeroBodyStyle(initialLaunchRef.current.aeroBodyStyle);
    }
    if (initialLaunchRef.current.showcase === 'hubless_wheel') {
      engine.setHublessWheelShowcase(true);
    } else if (initialLaunchRef.current.showcase === 'led_lighting') {
      engine.setLedLightingShowcase(true);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync Tailwind dark class with studio theme
  useEffect(() => {
    const root = document.documentElement;
    if (studioBright) {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
  }, [studioBright]);

  const applySavedModelFit = useCallback(
    (modelId: BikeModelId, profile: SavedFitProfile) => {
      const vid = asVehicleId(modelId);
      const nextAdj = vid ? getModelAdjustments(profile, vid) : { ...DEFAULT_FIT_ADJUSTMENTS };
      setFitAdjustments(nextAdj);
      engineRef.current?.setFitAdjustments(nextAdj);
    },
    []
  );

  const handleExitLibraryPreview = useCallback(() => {
    engineRef.current?.exitPartPreview();
    setActiveLibraryPreviewId(null);
  }, []);

  const handleSelectModel = useCallback(
    (modelId: BikeModelId, targetView?: StudioCollectionView) => {
      const nextView =
        targetView ?? resolveCollectionViewForModel(modelId, collectionView === 'classics');
      const isClassic = STUDIO_COLLECTION_VIEWS[nextView].isNonElectric;

      handleExitLibraryPreview();
      setActiveShowcase('none');
      setTurnSignalMode('off');
      engineRef.current?.setTurnSignalMode('off');
      engineRef.current?.setHublessWheelShowcase(false);
      engineRef.current?.setLedLightingShowcase(false);
      setCollectionView(nextView);
      setActiveModel(modelId);
      setSelectedPartId(null);
      applySavedModelFit(modelId, fitProfile);
      syncUrlQuery(modelId, nextView, 'none');

      engineRef.current?.setDrivetrainOptions({
        classicNonElectric: isClassic,
        cruiserDrivetrainMode,
        cruiserTankMode,
        modelId,
      });
    },
    [
      collectionView,
      cruiserDrivetrainMode,
      cruiserTankMode,
      fitProfile,
      applySavedModelFit,
      handleExitLibraryPreview,
    ]
  );

  const handleSelectCollectionView = useCallback(
    (view: StudioCollectionView) => {
      const cfg = STUDIO_COLLECTION_VIEWS[view];
      const allViewModels = [...cfg.items, ...(cfg.extraItems ?? [])].map((i) => i.modelId);
      const nextModel = allViewModels.includes(activeModel) ? activeModel : cfg.items[0].modelId;
      const isClassic = cfg.isNonElectric;

      handleExitLibraryPreview();
      setActiveShowcase('none');
      setTurnSignalMode('off');
      engineRef.current?.setTurnSignalMode('off');
      engineRef.current?.setHublessWheelShowcase(false);
      engineRef.current?.setLedLightingShowcase(false);
      setCollectionView(view);
      setActiveModel(nextModel);
      setSelectedPartId(null);
      applySavedModelFit(nextModel, fitProfile);
      syncUrlQuery(nextModel, view, 'none');

      engineRef.current?.setDrivetrainOptions({
        classicNonElectric: isClassic,
        cruiserDrivetrainMode,
        cruiserTankMode,
        modelId: nextModel,
      });
    },
    [
      activeModel,
      cruiserDrivetrainMode,
      cruiserTankMode,
      fitProfile,
      applySavedModelFit,
      handleExitLibraryPreview,
    ]
  );

  const handleSelectShowcase = useCallback(
    (showcase: ShowcaseMode) => {
      handleExitLibraryPreview();
      setActiveShowcase(showcase);
      setTurnSignalMode('off');
      engineRef.current?.setTurnSignalMode('off');
      setSelectedPartId(null);
      if (showcase === 'hubless_wheel') {
        setCollectionView('emotos_velomobiles');
        setActiveModel('hubless_09');
        engineRef.current?.setHublessWheelShowcase(true);
        syncUrlQuery('hubless_09', 'emotos_velomobiles', 'hubless_wheel');
      } else if (showcase === 'led_lighting') {
        setCollectionView('ebikes');
        setActiveModel('wheel_00');
        engineRef.current?.setLedLightingShowcase(true);
        syncUrlQuery('wheel_00', 'ebikes', 'led_lighting');
      } else {
        engineRef.current?.setHublessWheelShowcase(false);
        engineRef.current?.setLedLightingShowcase(false);
        syncUrlQuery(activeModel, collectionView, 'none');
      }
    },
    [activeModel, collectionView, handleExitLibraryPreview]
  );

  const handleSelectModelTTrim = useCallback((trim: ModelTTrim) => {
    setModelTTrim(trim);
    engineRef.current?.setModelTTrim(trim);
  }, []);

  const handleSelectAeroBodyStyle = useCallback((style: AeroBodyStyle) => {
    setAeroBodyStyle(style);
    engineRef.current?.setAeroBodyStyle(style);
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (style === 'panoramic') {
        params.delete('body');
      } else {
        params.set('body', style);
      }
      const qs = params.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
      );
    }
  }, []);

  const handleChangeMoldMaterialTier = useCallback((tier: MoldMaterialTier) => {
    setMoldMaterialTier(tier);
    engineRef.current?.setMoldMaterialTier(tier);
  }, []);

  const handleChangeVisualEffects = useCallback((next: VisualEffectsConfig) => {
    setVisualEffects(next);
    engineRef.current?.setVisualEffectsConfig(next);
  }, []);

  const handleSelectCruiserDrivetrain = useCallback(
    (mode: CruiserDrivetrainMode) => {
      setCruiserDrivetrainMode(mode);
      engineRef.current?.setDrivetrainOptions({
        classicNonElectric: false,
        cruiserDrivetrainMode: mode,
        cruiserTankMode,
        modelId: 'cruiser_02',
      });
    },
    [cruiserTankMode]
  );

  const handleSelectCruiserTankMode = useCallback(
    (mode: CruiserTankMode) => {
      setCruiserTankMode(mode);
      engineRef.current?.setDrivetrainOptions({
        classicNonElectric: false,
        cruiserDrivetrainMode,
        cruiserTankMode: mode,
        modelId: 'cruiser_02',
      });
    },
    [cruiserDrivetrainMode]
  );

  const handleSelectPart = useCallback((partId: string | null) => {
    engineRef.current?.selectPart(partId);
  }, []);

  const handleToggleVisibility = useCallback((partId: string) => {
    engineRef.current?.togglePartVisibility(partId);
  }, []);

  const handleExplodeChange = useCallback((percent: number) => {
    setExplodePercent(percent);
    engineRef.current?.setExplodeAmount(percent);
    if (percent > 15 && !userDismissedAutoLabelsRef.current) {
      setLabelMode((prev) => {
        if (prev === 'off') {
          engineRef.current?.setLabelMode('parts');
          return 'parts';
        }
        return prev;
      });
    } else if (percent === 0) {
      userDismissedAutoLabelsRef.current = false;
      setLabelMode((prev) => {
        if (prev === 'parts') {
          engineRef.current?.setLabelMode('off');
          setProjectedLabels([]);
          return 'off';
        }
        return prev;
      });
    }
  }, []);

  const handleCycleLabelMode = useCallback(() => {
    setLabelMode((prev) => {
      const next: LabelMode = prev === 'off' ? 'parts' : prev === 'parts' ? 'detailed' : 'off';
      userDismissedAutoLabelsRef.current = next === 'off';
      engineRef.current?.setLabelMode(next);
      if (next === 'off') setProjectedLabels([]);
      return next;
    });
  }, []);

  const handleDragAxisChange = useCallback((mode: DragAxisMode) => {
    setDragAxisMode(mode);
    engineRef.current?.setDragAxisMode(mode);
  }, []);

  const handleToggleCollision = useCallback(() => {
    setCollisionEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setCollisionEnabled(next);
      return next;
    });
  }, []);

  const handleResetAllMoved = useCallback(() => {
    engineRef.current?.resetAllMovedParts();
  }, []);

  const handleResetPartMove = useCallback((partId: string) => {
    engineRef.current?.resetMovedPart(partId);
  }, []);

  const handleNudgePart = useCallback((partId: string, dx: number, dy: number, dz: number) => {
    engineRef.current?.nudgePart(partId, dx, dy, dz);
  }, []);

  const handleSelectView = useCallback((view: CameraPreset) => {
    setActiveView(view);
    engineRef.current?.setCameraPreset(view);
  }, []);

  const handleToggleRiderPreview = useCallback(() => {
    setRiderPreview((prev) => {
      const next = !prev;
      engineRef.current?.setRiderPreview(next);
      return next;
    });
  }, []);

  const handleChangeRiderMeasurements = useCallback((next: RiderMeasurements) => {
    setRiderMeasurements(next);
    setFitProfile((prev) => ({ ...prev, riderMeasurements: next }));
    engineRef.current?.setRiderMeasurements(next);
  }, []);

  const handleChangePosture01 = useCallback((next: number) => {
    setPosture01(next);
    setFitProfile((prev) => ({ ...prev, posture01: next }));
  }, []);

  const handleChangePassengerHeightCm = useCallback((cm: number) => {
    setPassengerHeightCm(cm);
    setFitProfile((prev) => ({ ...prev, passengerHeightCm: cm }));
    engineRef.current?.setPassengerHeightCm(cm);
  }, []);

  const handleChangeFitAdjustments = useCallback(
    (next: FitAdjustments) => {
      setFitAdjustments(next);
      const vid = asVehicleId(activeModel);
      if (vid) {
        setFitProfile((prev) => withModelAdjustments(prev, vid, next));
      }
      engineRef.current?.setFitAdjustments(next);
    },
    [activeModel]
  );

  const handleResetSavedFitProfile = useCallback(() => {
    clearFitProfile();
    const fresh = createDefaultFitProfile();
    setFitProfile(fresh);
    setRiderMeasurements({ ...fresh.riderMeasurements });
    setPosture01(fresh.posture01);
    setPassengerHeightCm(fresh.passengerHeightCm);
    setFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS });
    engineRef.current?.setRiderMeasurements(fresh.riderMeasurements);
    engineRef.current?.setPassengerHeightCm(fresh.passengerHeightCm);
    engineRef.current?.setFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS });
  }, []);

  const handleToggleFixtures = useCallback(() => {
    setShowFixtures((prev) => {
      const next = !prev;
      engineRef.current?.setShowFixtures(next);
      return next;
    });
  }, []);

  const handleToggleBespokeBag = useCallback(() => {
    setShowBespokeBag((prev) => {
      const next = !prev;
      engineRef.current?.setShowBespokeBag(next);
      return next;
    });
  }, []);

  const handleChangePaintConfig = useCallback((next: PaintShopConfig) => {
    setPaintConfig(next);
    engineRef.current?.setPaintShopConfig(next);
  }, []);

  const handleToggleDimensions = useCallback(() => {
    setShowDimensions((prev) => {
      const next = !prev;
      engineRef.current?.setShowDimensions(next);
      return next;
    });
  }, []);

  const handleToggleAngles = useCallback(() => {
    setShowAngles((prev) => {
      const next = !prev;
      engineRef.current?.setShowAngles(next);
      return next;
    });
  }, []);

  const handleToggleRulerMode = useCallback(() => {
    setRulerMode((prev) => {
      const next = !prev;
      engineRef.current?.setRulerMode(next);
      return next;
    });
  }, []);

  const handleClearRuler = useCallback(() => {
    engineRef.current?.clearRuler();
  }, []);

  const handleChangeMoldViewMode = useCallback((mode: MoldViewMode) => {
    setMoldViewMode(mode);
    engineRef.current?.setMoldViewMode(mode);
  }, []);

  const handleChangeMoldSplitPercent = useCallback((pct: number) => {
    setMoldSplitPercent(pct);
    engineRef.current?.setMoldSplitPercent(pct);
  }, []);

  const handleToggleMoldTileSeams = useCallback(() => {
    setMoldTileSeams((prev) => {
      const next = !prev;
      engineRef.current?.setMoldTileSeams(next);
      return next;
    });
  }, []);

  const handleChangeBuildArchitecture = useCallback((arch: VehicleBuildArchitecture) => {
    setBuildArchitecture(arch);
    engineRef.current?.setBuildArchitecture(arch);
  }, []);

  const handleChangeFrameShellPreset = useCallback((preset: FrameShellPresetId) => {
    setFrameShellPreset(preset);
    engineRef.current?.setFrameShellPreset(preset);
  }, []);

  const handleChangeFrameShellFinish = useCallback((finish: ShellMaterialFinishId) => {
    setFrameShellFinish(finish);
    engineRef.current?.setFrameShellFinish(finish);
  }, []);

  const handleChangeFrameShellSplitPercent = useCallback((pct: number) => {
    setFrameShellSplitPercent(pct);
    engineRef.current?.setFrameShellSplitPercent(pct);
  }, []);

  const handleToggleFrameShellShowHardware = useCallback(() => {
    setFrameShellShowHardware((prev) => {
      const next = !prev;
      engineRef.current?.setFrameShellShowHardware(next);
      return next;
    });
  }, []);

  const handleToggleFrameShellShowForks = useCallback(() => {
    setFrameShellShowForks((prev) => {
      const next = !prev;
      engineRef.current?.setFrameShellShowForks(next);
      return next;
    });
  }, []);

  const handleChangeFrameShellThickness = useCallback((mode: ShellThicknessMode) => {
    setFrameShellThickness(mode);
    engineRef.current?.setFrameShellThickness(mode);
  }, []);

  const handleChangeHandlebarStyle = useCallback((style: HandlebarStyleId) => {
    setHandlebarStyle(style);
    const defaultW = style === 'stock' ? null : HANDLEBAR_CATALOG[style].defaultWidthMm;
    setHandlebarWidthMm(defaultW);
    engineRef.current?.setHandlebarStyle(style);
  }, []);

  const handleChangeHandlebarWidthMm = useCallback((widthMm: number) => {
    setHandlebarWidthMm(widthMm);
    engineRef.current?.setHandlebarWidthMm(widthMm);
  }, []);

  const handleToggleHandlebarGallery = useCallback(() => {
    setHandlebarGallery((prev) => {
      const next = !prev;
      engineRef.current?.setHandlebarGallery(next);
      return next;
    });
  }, []);

  const handlePreviewLibraryPart = useCallback(
    (item: PartLibraryItem, mode: 'pedestal' | 'mount') => {
      void engineRef.current?.previewLibraryPart(item, mode);
      if (mode === 'pedestal') {
        setActiveLibraryPreviewId(item.id);
        return;
      }
      setActiveLibraryPreviewId(null);
      if (item.preview.rigId === 'handlebar' && item.specs.handlebarStyleId) {
        const sid = item.specs.handlebarStyleId as HandlebarStyleId;
        setHandlebarStyle(sid);
        setHandlebarWidthMm(
          sid === 'stock' ? null : HANDLEBAR_CATALOG[sid].defaultWidthMm
        );
      } else if (item.preview.rigId === 'frame_shell' && item.specs.frameShellPresetId) {
        setFrameShellPreset(item.specs.frameShellPresetId as FrameShellPresetId);
      } else if (item.preview.rigId === 'fixture') {
        setShowFixtures(true);
      } else if (item.preview.rigId === 'mold' && item.specs.moldMode) {
        setMoldViewMode(item.specs.moldMode as MoldViewMode);
      } else if (item.preview.rigId === 'bag') {
        setShowBespokeBag(true);
      }
    },
    []
  );

  const handleResetAllBuild = useCallback(() => {
    setPaintConfig({ ...DEFAULT_PAINT_CONFIG });
    engineRef.current?.setPaintShopConfig({ ...DEFAULT_PAINT_CONFIG });
    setShowBespokeBag(false);
    engineRef.current?.setShowBespokeBag(false);
    setShowFixtures(false);
    engineRef.current?.setShowFixtures(false);
    setMoldViewMode('off');
    engineRef.current?.setMoldViewMode('off');
    setFrameShellPreset('off');
    engineRef.current?.setFrameShellPreset('off');
    setHandlebarStyle('stock');
    setHandlebarWidthMm(null);
    engineRef.current?.setHandlebarStyle('stock');
    setHandlebarGallery(false);
    engineRef.current?.setHandlebarGallery(false);
    handleExitLibraryPreview();
  }, [handleExitLibraryPreview]);

  const handleSetTwoSeater = useCallback(
    (next: boolean) => {
      setTwoSeaterMode(next);
      engineRef.current?.setTwoSeater(next);
      if (
        next &&
        activeModel !== 'velomobile_10' &&
        activeModel !== 'model_y_14' &&
        activeModel !== 'rtrike_08'
      ) {
        setActiveView('seat');
        engineRef.current?.setCameraPreset('seat');
      }
    },
    [activeModel]
  );

  const handleSteerChange = useCallback((deg: number) => {
    setSteerDeg(deg);
    engineRef.current?.setSteeringAngle(deg);
  }, []);

  const handleCompartmentsOpenChange = useCallback((pct: number) => {
    const clamped = Math.max(0, Math.min(100, pct));
    setCompartmentsOpenPct(clamped);
    engineRef.current?.setAllCompartmentsOpen(clamped / 100);
  }, []);

  const handleToggleCompartment = useCallback((compartmentId: string) => {
    engineRef.current?.toggleCompartment(compartmentId);
  }, []);

  const handleToggleLights = useCallback(() => {
    setLightsOn((prev) => {
      const next = !prev;
      engineRef.current?.setLights(next);
      return next;
    });
  }, []);

  const handleChangeTurnSignalMode = useCallback(
    (mode: 'off' | 'left' | 'right' | 'hazard') => {
      setTurnSignalMode(mode);
      engineRef.current?.setTurnSignalMode(mode);
    },
    []
  );

  const handleToggleDrive = useCallback(() => {
    setDriveActive((prev) => {
      const next = !prev;
      engineRef.current?.setDrive(next);
      return next;
    });
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => {
      const next = !prev;
      engineRef.current?.setAutoRotate(next);
      return next;
    });
  }, []);

  const handleToggleWireframe = useCallback(() => {
    setWireframeMode((prev) => {
      const next = !prev;
      engineRef.current?.setWireframe(next);
      return next;
    });
  }, []);

  const handleToggleStructuralHub = useCallback(() => {
    setStructuralHubMode((prev) => {
      const next = !prev;
      engineRef.current?.setStructuralHub(next);
      if (!next) setStructuralCutaway(false);
      return next;
    });
  }, []);

  const handleToggleStructuralCutaway = useCallback(() => {
    setStructuralCutaway((prev) => {
      const next = !prev;
      engineRef.current?.setStructuralCutaway(next);
      return next;
    });
  }, []);

  const handleToggleStudioTheme = useCallback(() => {
    setStudioBright((prev) => {
      const next = !prev;
      engineRef.current?.setStudioBright(next);
      return next;
    });
  }, []);

  // Read-only / deterministic automated QA inspection bridge (mounted ONLY when `?qa=1` is set)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!new URLSearchParams(window.location.search).has('qa')) return;

    const api = {
      setModel: (id: BikeModelId) => handleSelectModel(id),
      setShowcase: (mode: ShowcaseMode) => handleSelectShowcase(mode),
      setAeroBodyStyle: (style: AeroBodyStyle) => handleSelectAeroBodyStyle(style),
      setCameraPreset: (preset: CameraPreset, snap = true) => {
        setActiveView(preset);
        engineRef.current?.setCameraPreset(preset, snap);
      },
      setCustomCamera: (
        theta: number,
        phi: number,
        radius: number,
        target: [number, number, number],
        snap = true
      ) => {
        engineRef.current?.setCustomCamera(theta, phi, radius, target, snap);
      },
      setSteerDeg: (deg: number, snap = false) => {
        setSteerDeg(deg);
        engineRef.current?.setSteeringAngle(deg, snap);
      },
      setExplode: (pct: number) => handleExplodeChange(pct),
      setLights: (on: boolean) => {
        setLightsOn(on);
        engineRef.current?.setLights(on);
      },
      setTurnSignal: (mode: 'off' | 'left' | 'right' | 'hazard') =>
        handleChangeTurnSignalMode(mode),
      setTwoSeater: (on: boolean) => handleSetTwoSeater(on),
      setStudioTheme: (bright: boolean) => {
        setStudioBright(bright);
        engineRef.current?.setStudioBright(bright);
      },
      setVisualEffects: (patch: Partial<VisualEffectsConfig>) => {
        setVisualEffects((prev) => {
          const next = { ...prev, ...patch };
          engineRef.current?.setVisualEffectsConfig(next);
          return next;
        });
      },
      setDockCollapsed: (collapsed: boolean) => setDockCollapsed(collapsed),
      setInspectorOpen: (open: boolean) => setInspectorOpen(open),
      waitForFrame: (frames = 3) =>
        new Promise<void>((resolve) => {
          let rem = Math.max(1, frames);
          const step = () => {
            rem -= 1;
            if (rem <= 0) resolve();
            else requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        }),
      getState: () => ({
        wasmReady,
        metrics,
        activeModel,
        activeShowcase,
        visualEffects,
        ...(engineRef.current?.getQaSnapshot() ?? {}),
      }),
    };
    (window as unknown as { __SPARKY_QA__?: typeof api }).__SPARKY_QA__ = api;
    return () => {
      delete (window as unknown as { __SPARKY_QA__?: typeof api }).__SPARKY_QA__;
    };
  }, [
    activeModel,
    activeShowcase,
    handleChangeTurnSignalMode,
    handleExplodeChange,
    handleSelectAeroBodyStyle,
    handleSelectModel,
    handleSelectShowcase,
    handleSetTwoSeater,
    handleSteerChange,
    metrics,
    visualEffects,
    wasmReady,
  ]);

  // Guarded keyboard shortcuts (never hijack Cmd/Ctrl/Alt or form fields!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return;
      }

      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      if (e.key === 'Escape') {
        if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (rulerMode) {
          setRulerMode(false);
          engineRef.current?.setRulerMode(false);
        } else if (activeLibraryPreviewId) {
          handleExitLibraryPreview();
        } else if (inspectorOpen) {
          setInspectorOpen(false);
        } else if (selectedPartId) {
          handleSelectPart(null);
        }
        return;
      }

      const k = e.key.toLowerCase();
      if (k === 'h') {
        setDockCollapsed((prev) => !prev);
      } else if (k === 'l') {
        setLabelMode((prev) => {
          const next: LabelMode = prev === 'off' ? 'parts' : prev === 'parts' ? 'detailed' : 'off';
          userDismissedAutoLabelsRef.current = next === 'off';
          engineRef.current?.setLabelMode(next);
          if (next === 'off') setProjectedLabels([]);
          return next;
        });
      } else if (k === 'r') {
        setRiderPreview((prev) => {
          const next = !prev;
          engineRef.current?.setRiderPreview(next);
          return next;
        });
      } else if (k === 'f') {
        setShowFixtures((prev) => {
          const next = !prev;
          engineRef.current?.setShowFixtures(next);
          return next;
        });
      } else if (k === 'd') {
        setShowDimensions((prev) => {
          const next = !prev;
          engineRef.current?.setShowDimensions(next);
          return next;
        });
      } else if (k === 'b') {
        setShowBespokeBag((prev) => {
          const next = !prev;
          engineRef.current?.setShowBespokeBag(next);
          return next;
        });
      } else if (k === 'm') {
        setMoldViewMode((prev) => {
          const next: MoldViewMode = prev === 'off' ? 'both' : 'off';
          engineRef.current?.setMoldViewMode(next);
          return next;
        });
      } else if (k === 's') {
        setFrameShellPreset((prev) => {
          const next: FrameShellPresetId =
            prev === 'off' ? getRecommendedShellForModel(activeModel) : 'off';
          engineRef.current?.setFrameShellPreset(next);
          return next;
        });
      } else if (k === 'g') {
        setHandlebarGallery((prev) => {
          const next = !prev;
          engineRef.current?.setHandlebarGallery(next);
          return next;
        });
      } else if (k === '1') {
        setInspectorTab('fit');
        setInspectorOpen(true);
      } else if (k === '2') {
        setInspectorTab('parts');
        setInspectorOpen(true);
      } else if (k === '3') {
        setInspectorTab('library');
        setInspectorOpen(true);
      } else if (k === '4') {
        setInspectorTab('build');
        setInspectorOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeModel,
    shortcutsOpen,
    rulerMode,
    activeLibraryPreviewId,
    inspectorOpen,
    selectedPartId,
    handleExitLibraryPreview,
    handleSelectPart,
  ]);

  const isWheelOnly =
    activeModel === 'wheel_00' ||
    activeShowcase === 'hubless_wheel' ||
    activeShowcase === 'led_lighting';
  const isNonElectric =
    activeShowcase === 'none' && isClassicNonElectricModel(activeModel, collectionView);
  const supportsTwoSeater =
    !isWheelOnly &&
    activeModel !== 'cargo_front_11' &&
    activeModel !== 'tandem_12' &&
    activeModel !== 'road_aero_13';
  const supportsRimBattery =
    !isNonElectric &&
    !isWheelOnly &&
    activeModel !== 'hubless_09' &&
    activeModel !== 'velomobile_10';

  const showCruiserPill =
    activeShowcase === 'none' && collectionView === 'ebikes' && activeModel === 'cruiser_02';
  const showModelTPill =
    activeShowcase === 'none' && activeModel === 'scrambler_01';
  const showModelYPill =
    activeShowcase === 'none' && activeModel === 'model_y_14';
  const showRecumbentPill =
    activeShowcase === 'none' && activeModel === 'rtrike_08';
  const showHublessPill =
    activeShowcase === 'none' && collectionView === 'emotos_velomobiles' && activeModel === 'hubless_09';
  const showVeloPill =
    activeShowcase === 'none' && collectionView === 'emotos_velomobiles' && activeModel === 'velomobile_10';
  const hasContextualPill =
    showCruiserPill ||
    showModelTPill ||
    showModelYPill ||
    showRecumbentPill ||
    showHublessPill ||
    showVeloPill;

  return (
    <div
      data-testid="app-shell"
      data-model={activeShowcase === 'hubless_wheel' ? 'hubless_wheel' : activeModel}
      className="relative w-full h-full overflow-hidden bg-slate-100 dark:bg-[#0e1015]"
    >
      <TopBar
        activeView={collectionView}
        activeModel={activeModel}
        activeShowcase={activeShowcase}
        onSelectView={handleSelectCollectionView}
        onSelectModel={handleSelectModel}
        onSelectShowcase={handleSelectShowcase}
      />

      {/* Contextual Active Vehicle Pill — rendered ONLY when active vehicle has quick modes */}
      {!dockCollapsed && hasContextualPill && (
        <div className="fixed top-[106px] sm:top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-auto max-w-[92vw] sm:max-w-[68vw]">
          {showCruiserPill && (
            <div className="p-1 rounded-full border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex items-center gap-1 overflow-x-auto custom-scroll">
              {(
                [
                  { id: 'hub_chain', label: 'Hub Chain' },
                  { id: 'mid_drive', label: 'Mid-Drive' },
                  { id: 'direct_chainless', label: 'Direct (No Chain)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectCruiserDrivetrain(opt.id)}
                  aria-pressed={cruiserDrivetrainMode === opt.id}
                  className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    cruiserDrivetrainMode === opt.id
                      ? opt.id === 'mid_drive'
                        ? 'bg-emerald-500 text-slate-950 shadow-sm'
                        : opt.id === 'direct_chainless'
                          ? 'bg-orange-500 text-white shadow-sm'
                          : 'bg-sky-500 text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}

              <div className="w-px h-4 bg-slate-200 dark:bg-white/15 mx-0.5 shrink-0" />

              <button
                type="button"
                onClick={() =>
                  handleSelectCruiserTankMode(cruiserTankMode === 'battery' ? 'storage' : 'battery')
                }
                title="Toggle Candy-Red Teardrop Tank interior between 48V Battery Pack and Lockable Storage"
                className="px-2 py-1 rounded-full text-[11px] font-semibold bg-red-500/15 text-red-700 dark:text-red-300 hover:bg-red-500/25 transition-colors whitespace-nowrap shrink-0"
              >
                Tank: {cruiserTankMode === 'battery' ? 'Battery' : 'Storage'}
              </button>
            </div>
          )}

          {showModelTPill && (
            <div className="p-1 rounded-full border border-orange-500/35 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex items-center gap-1">
              {(
                [
                  { id: 'standard', label: 'Standard' },
                  { id: 'mx_trail', label: 'MX Trail' },
                  { id: 'cafe_cargo', label: 'Cafe Cargo' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectModelTTrim(opt.id)}
                  aria-pressed={modelTTrim === opt.id}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    modelTTrim === opt.id
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {showModelYPill && (() => {
            const isOpenBaysMode = aeroBodyStyle === 'roadster' || aeroBodyStyle === 'touring';
            const anyOpen = compartments.some((c) => c.openRatio > 0.5);
            const canopyOpen = compartments.some(
              (c) => c.id === 'my14_canopy_front' && c.openRatio > 0.5
            );
            return (
              <div className="p-1 rounded-2xl sm:rounded-full border border-emerald-500/35 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex flex-wrap justify-center items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSetTwoSeater(false)}
                  aria-pressed={!twoSeaterMode}
                  className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    !twoSeaterMode
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  1P
                </button>
                <button
                  type="button"
                  onClick={() => handleSetTwoSeater(true)}
                  aria-pressed={twoSeaterMode}
                  className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    twoSeaterMode
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  2P
                </button>
                <div className="w-px h-4 bg-slate-200 dark:bg-white/15 mx-0.5 hidden sm:block" />
                {(
                  [
                    { id: 'panoramic', label: 'Panoramic' },
                    { id: 'roadster', label: 'Roadster' },
                    { id: 'streamliner', label: 'Streamliner' },
                    { id: 'touring', label: 'Touring' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectAeroBodyStyle(opt.id)}
                    aria-pressed={aeroBodyStyle === opt.id}
                    className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      aeroBodyStyle === opt.id
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <div className="w-px h-4 bg-slate-200 dark:bg-white/15 mx-0.5 hidden sm:block" />
                <button
                  type="button"
                  onClick={() => {
                    if (isOpenBaysMode) {
                      handleCompartmentsOpenChange(anyOpen ? 0 : 100);
                    } else {
                      handleToggleCompartment('my14_canopy_front');
                      if (twoSeaterMode) handleToggleCompartment('my14_canopy_rear');
                    }
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/30 transition-colors whitespace-nowrap"
                >
                  {isOpenBaysMode
                    ? anyOpen
                      ? 'Close Bays'
                      : 'Open Bays'
                    : canopyOpen
                      ? 'Close Canopy'
                      : 'Open Canopy'}
                </button>
              </div>
            );
          })()}

          {showRecumbentPill && (
            <div className="p-1 rounded-full border border-emerald-500/35 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleSetTwoSeater(false)}
                aria-pressed={!twoSeaterMode}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  !twoSeaterMode
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                1P Solo
              </button>
              <button
                type="button"
                onClick={() => handleSetTwoSeater(true)}
                aria-pressed={twoSeaterMode}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  twoSeaterMode
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                2P Tandem
              </button>
            </div>
          )}

          {showHublessPill && (
            <div className="p-1 pl-2.5 rounded-full border border-orange-500/35 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex items-center gap-1.5">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                Hollow Cargo Core
              </span>
              <button
                type="button"
                onClick={() => {
                  ['m09_panel_left', 'm09_panel_right', 'm09_cargo_lid'].forEach((id) =>
                    handleToggleCompartment(id)
                  );
                }}
                className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-orange-500 text-white hover:bg-orange-600 transition-colors whitespace-nowrap"
              >
                {compartments.some((c) => c.id === 'm09_cargo_lid' && c.openRatio > 0.5)
                  ? 'Close Core'
                  : 'Open Core'}
              </button>
            </div>
          )}

          {showVeloPill && (() => {
            const isOpenBaysMode = aeroBodyStyle === 'roadster' || aeroBodyStyle === 'touring';
            const anyOpen = compartments.some((c) => c.openRatio > 0.5);
            const canopyOpen = compartments.some(
              (c) => c.id === 'v10_canopy_lid' && c.openRatio > 0.5
            );
            return (
              <div className="p-1 rounded-2xl sm:rounded-full border border-orange-500/35 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex flex-wrap justify-center items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleSetTwoSeater(false)}
                  aria-pressed={!twoSeaterMode}
                  className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    !twoSeaterMode
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  1P
                </button>
                <button
                  type="button"
                  onClick={() => handleSetTwoSeater(true)}
                  aria-pressed={twoSeaterMode}
                  className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                    twoSeaterMode
                      ? 'bg-orange-500 text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  2P
                </button>
                <div className="w-px h-4 bg-slate-200 dark:bg-white/15 mx-0.5 hidden sm:block" />
                {(
                  [
                    { id: 'panoramic', label: 'Panoramic' },
                    { id: 'roadster', label: 'Roadster' },
                    { id: 'streamliner', label: 'Streamliner' },
                    { id: 'touring', label: 'Touring' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleSelectAeroBodyStyle(opt.id)}
                    aria-pressed={aeroBodyStyle === opt.id}
                    className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      aeroBodyStyle === opt.id
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
                <div className="w-px h-4 bg-slate-200 dark:bg-white/15 mx-0.5 hidden sm:block" />
                <button
                  type="button"
                  onClick={() => {
                    if (isOpenBaysMode) {
                      handleCompartmentsOpenChange(anyOpen ? 0 : 100);
                    } else {
                      handleToggleCompartment('v10_canopy_lid');
                      if (twoSeaterMode) handleToggleCompartment('v10_canopy_rear');
                    }
                  }}
                  className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/30 transition-colors whitespace-nowrap"
                >
                  {isOpenBaysMode
                    ? anyOpen
                      ? 'Close Bays'
                      : 'Open Bays'
                    : canopyOpen
                      ? 'Close Canopy'
                      : 'Open Canopy'}
                </button>
              </div>
            );
          })()}
        </div>
      )}

      <div className="fixed inset-0 pt-14">
        <div
          ref={canvasMountRef}
          data-testid="ebike-3d-canvas-mount"
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        />

        {contextLost && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 text-white p-6">
            <div className="max-w-sm text-center space-y-2">
              <h2 className="font-display text-lg font-bold">WebGL Context Paused</h2>
              <p className="text-xs text-slate-300">
                Graphics context was suspended by the browser. Restoring 3D viewport automatically.
              </p>
            </div>
          </div>
        )}
      </div>

      <ViewportLabelsOverlay
        callouts={projectedLabels}
        labelMode={labelMode}
        selectedPartName={parts.find((p) => p.id === selectedPartId)?.name ?? null}
        studioBright={studioBright}
        onSelectPart={(id) => handleSelectPart(id)}
        onClearSelection={() => handleSelectPart(null)}
      />

      {!dockCollapsed && (
        <>
          <CadViewportToolbar
            isWheelOnly={isWheelOnly}
            showDimensions={showDimensions}
            onToggleDimensions={handleToggleDimensions}
            showAngles={showAngles}
            onToggleAngles={handleToggleAngles}
            rulerMode={rulerMode}
            onToggleRulerMode={handleToggleRulerMode}
            rulerMeasurement={rulerMeasurement}
            rulerHasPointA={rulerHasPointA}
            onClearRuler={handleClearRuler}
            onZoomIn={() => engineRef.current?.zoomBy(-0.45)}
            onZoomOut={() => engineRef.current?.zoomBy(0.45)}
            cadTags={cadTags}
          />

          <TelemetryHud
            modelId={activeModel}
            collectionView={collectionView}
            activeShowcase={activeShowcase}
            speedMph={speedMph}
            minimized={hudMinimized}
            onToggleMinimized={() => setHudMinimized((v) => !v)}
            metrics={metrics}
            totalPriceUsd={parts.reduce((sum, p) => sum + p.priceUsd, 0)}
            massKg={massReport?.totalMassKg}
            wasmReady={wasmReady}
            cogActive={visualEffects.showCogOverlay}
            stressActive={visualEffects.showStressHeatmap}
            isNonElectric={isNonElectric}
            displayName={
              [
                ...STUDIO_COLLECTION_VIEWS[collectionView].items,
                ...(STUDIO_COLLECTION_VIEWS[collectionView].extraItems ?? []),
              ].find((item) => item.modelId === activeModel)?.label
            }
            drivetrainBadge={
              isNonElectric
                ? 'Classic Human-Powered · Non-Electric'
                : collectionView === 'ebikes' && activeModel === 'cruiser_02'
                  ? cruiserDrivetrainMode === 'mid_drive'
                    ? 'Cruiser E-Bike · 1000W BB Mid-Drive'
                    : cruiserDrivetrainMode === 'direct_chainless'
                      ? 'Cruiser E-Bike · Direct-Drive (No Chain)'
                      : 'Cruiser E-Bike · Hub Motor + 7-Speed'
                  : collectionView === 'ebikes' && activeModel === 'rtrike_06'
                    ? 'Electric Only · Direct-Drive 1500W Hub'
                    : undefined
            }
          />

          <InspectorDrawer
            modelId={activeModel}
            collectionView={collectionView}
            activeShowcase={activeShowcase}
            isOpen={inspectorOpen}
            onToggleOpen={() =>
              setInspectorOpen((v) => {
                const next = !v;
                if (next && typeof window !== 'undefined' && window.innerWidth < 640) {
                  setHudMinimized(true);
                }
                return next;
              })
            }
            activeTab={inspectorTab}
            onChangeTab={setInspectorTab}
            buildSubTab={buildSubTab}
            onChangeBuildSubTab={setBuildSubTab}
            parts={parts}
            selectedPartId={selectedPartId}
            onSelectPart={handleSelectPart}
            onToggleVisibility={handleToggleVisibility}
            explodePercent={explodePercent}
            dragAxisMode={dragAxisMode}
            onResetPartMove={handleResetPartMove}
            onNudgePart={handleNudgePart}
            collisionFeedback={collisionFeedback}
            onExportPartSTL={(partId) => engineRef.current?.exportSelectedPartSTL(partId)}
            twoSeaterMode={twoSeaterMode}
            riderPreview={riderPreview}
            onToggleRiderPreview={handleToggleRiderPreview}
            riderMeasurements={riderMeasurements}
            onChangeRiderMeasurements={handleChangeRiderMeasurements}
            posture01={posture01}
            onChangePosture01={handleChangePosture01}
            passengerHeightCm={passengerHeightCm}
            onChangePassengerHeightCm={handleChangePassengerHeightCm}
            fitAdjustments={fitAdjustments}
            onChangeFitAdjustments={handleChangeFitAdjustments}
            onResetSavedFitProfile={handleResetSavedFitProfile}
            activeLibraryPreviewId={activeLibraryPreviewId}
            onPreviewLibraryPart={handlePreviewLibraryPart}
            onExitLibraryPreview={handleExitLibraryPreview}
            handlebarStyle={handlebarStyle}
            onChangeHandlebarStyle={handleChangeHandlebarStyle}
            handlebarWidthMm={handlebarWidthMm}
            onChangeHandlebarWidthMm={handleChangeHandlebarWidthMm}
            handlebarGallery={handlebarGallery}
            onToggleHandlebarGallery={handleToggleHandlebarGallery}
            onExportHandlebarSTL={() => engineRef.current?.exportHandlebarSTL()}
            frameShellPreset={frameShellPreset}
            onChangeFrameShellPreset={handleChangeFrameShellPreset}
            frameShellFinish={frameShellFinish}
            onChangeFrameShellFinish={handleChangeFrameShellFinish}
            frameShellSplitPercent={frameShellSplitPercent}
            onChangeFrameShellSplitPercent={handleChangeFrameShellSplitPercent}
            frameShellShowHardware={frameShellShowHardware}
            onToggleFrameShellShowHardware={handleToggleFrameShellShowHardware}
            frameShellShowForks={frameShellShowForks}
            onToggleFrameShellShowForks={handleToggleFrameShellShowForks}
            frameShellThickness={frameShellThickness}
            onChangeFrameShellThickness={handleChangeFrameShellThickness}
            onExportFrameShellSTL={(part) => engineRef.current?.exportFrameShellSTL(part)}
            showFixtures={showFixtures}
            onToggleFixtures={handleToggleFixtures}
            paintConfig={paintConfig}
            onChangePaintConfig={handleChangePaintConfig}
            showBespokeBag={showBespokeBag}
            onToggleBespokeBag={handleToggleBespokeBag}
            moldViewMode={moldViewMode}
            onChangeMoldViewMode={handleChangeMoldViewMode}
            moldMaterialTier={moldMaterialTier}
            onChangeMoldMaterialTier={handleChangeMoldMaterialTier}
            moldSplitPercent={moldSplitPercent}
            onChangeMoldSplitPercent={handleChangeMoldSplitPercent}
            moldTileSeams={moldTileSeams}
            onToggleMoldTileSeams={handleToggleMoldTileSeams}
            buildArchitecture={buildArchitecture}
            onChangeBuildArchitecture={handleChangeBuildArchitecture}
            visualEffects={visualEffects}
            onChangeVisualEffects={handleChangeVisualEffects}
            wasmReady={wasmReady}
            massReport={massReport}
            structuralReport={structuralReport}
            collisionHotspots={collisionHotspots}
            runtimeQuality={runtimeQuality}
            onExportGLB={() => void engineRef.current?.exportActiveModelGLB()}
            onExportMoldHalfSTL={(half) => engineRef.current?.exportMoldHalfSTL(half)}
            onExportEditablePaths={(fmt) => engineRef.current?.exportEditablePaths(fmt)}
            onExportMaker2d={(fmt, kerfMm, cncBitDiaMm) =>
              void engineRef.current?.exportMaker2dFlatPack(fmt, { kerfMm, cncBitDiaMm })
            }
            onResetAllBuild={handleResetAllBuild}
          />
        </>
      )}

      <ControlDock
        activeView={activeView}
        onSelectView={handleSelectView}
        isWheelOnly={isWheelOnly}
        isNonElectric={isNonElectric}
        supportsTwoSeater={supportsTwoSeater}
        supportsRimBattery={supportsRimBattery}
        explodePercent={explodePercent}
        onExplodeChange={handleExplodeChange}
        dragAxisMode={dragAxisMode}
        onDragAxisChange={handleDragAxisChange}
        collisionEnabled={collisionEnabled}
        onToggleCollision={handleToggleCollision}
        hasAnyMovedPart={hasAnyMovedPart}
        onResetAllMoved={handleResetAllMoved}
        twoSeaterMode={twoSeaterMode}
        onSetTwoSeater={handleSetTwoSeater}
        steerDeg={steerDeg}
        onSteerChange={handleSteerChange}
        compartments={compartments}
        compartmentsOpenPct={compartmentsOpenPct}
        onCompartmentsOpenChange={handleCompartmentsOpenChange}
        onToggleCompartment={handleToggleCompartment}
        lightsOn={lightsOn}
        onToggleLights={handleToggleLights}
        isRoadLaserDemo={activeModel === 'road_aero_13' && activeShowcase === 'none'}
        turnSignalMode={turnSignalMode}
        onChangeTurnSignalMode={handleChangeTurnSignalMode}
        driveActive={driveActive}
        onToggleDrive={handleToggleDrive}
        autoRotate={autoRotate}
        onToggleAutoRotate={handleToggleAutoRotate}
        wireframeMode={wireframeMode}
        onToggleWireframe={handleToggleWireframe}
        structuralHubMode={structuralHubMode}
        onToggleStructuralHub={handleToggleStructuralHub}
        structuralCutaway={structuralCutaway}
        onToggleStructuralCutaway={handleToggleStructuralCutaway}
        labelMode={labelMode}
        onCycleLabelMode={handleCycleLabelMode}
        studioBright={studioBright}
        onToggleStudioTheme={handleToggleStudioTheme}
        riderPreview={riderPreview}
        onToggleRiderPreview={handleToggleRiderPreview}
        showFixtures={showFixtures}
        onToggleFixtures={handleToggleFixtures}
        showBespokeBag={showBespokeBag}
        onToggleBespokeBag={handleToggleBespokeBag}
        handlebarGallery={handlebarGallery}
        onToggleHandlebarGallery={handleToggleHandlebarGallery}
        shortcutsOpen={shortcutsOpen}
        onToggleShortcuts={() => setShortcutsOpen((v) => !v)}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        onExportGLB={() => void engineRef.current?.exportActiveModelGLB()}
      />
    </div>
  );
}
