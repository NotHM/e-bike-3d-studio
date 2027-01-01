import { SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CadViewportToolbar } from './components/CadViewportToolbar';
import { ControlDock } from './components/ControlDock';
import { FrameStudioDrawer, type FrameStudioTab } from './components/FrameStudioDrawer';
import { PartsExplorerDrawer } from './components/PartsExplorerDrawer';
import { TelemetryHud } from './components/TelemetryHud';
import { TopBar } from './components/TopBar';
import { ViewportLabelsOverlay } from './components/ViewportLabelsOverlay';
import {
  resolveCollectionViewForModel,
  resolveModelId,
  STUDIO_COLLECTION_VIEWS,
} from './data/models';
import { DEFAULT_PAINT_CONFIG, type PaintShopConfig } from './logic/frameGeometry';
import {
  getRecommendedShellForModel,
  type FrameShellPresetId,
  type ShellMaterialFinishId,
} from './logic/frameShellPresets';
import {
  HANDLEBAR_CATALOG,
  HANDLEBAR_TYPE_ORDER,
  type HandlebarStyleId,
} from './logic/handlebarCatalog';
import type { VehicleBuildArchitecture } from './logic/minimalistBom';
import {
  DEFAULT_FIT_ADJUSTMENTS,
  DEFAULT_RIDER_MEASUREMENTS,
  type FitAdjustments,
  type RiderMeasurements,
} from './logic/riderErgonomics';
import type { RulerMeasurement } from './three/cadDimensions';
import { EBikeSceneEngine } from './three/EBikeSceneEngine';
import type { MoldViewMode } from './three/moldTooling';
import type {
  BikeCompartmentMeta,
  BikeModelId,
  BikePartMeta,
  CameraPreset,
  CollisionFeedback,
  CruiserDrivetrainMode,
  CruiserTankMode,
  DragAxisMode,
  LabelMode,
  ProjectedCadTag,
  ProjectedCallout,
  SceneMetrics,
  ShellThicknessMode,
  StudioCollectionView,
} from './types/studio';

function resolveInitialModelAndView(): {
  model: BikeModelId;
  view: StudioCollectionView;
  chainless: boolean;
} {
  if (typeof window === 'undefined') {
    return { model: 'cruiser_02', view: 'classics', chainless: false };
  }
  const params = new URLSearchParams(window.location.search);
  const viewParam = params.get('view');
  const explicitView: StudioCollectionView | null =
    viewParam === 'classics' || viewParam === 'ebikes' || viewParam === 'emotos_velomobiles'
      ? viewParam
      : null;
  const resolved = resolveModelId(params.get('model'));
  const chainless = params.get('drivetrain') === 'direct' || params.get('chainless') === '1';

  if (resolved) {
    const view = explicitView ?? resolveCollectionViewForModel(resolved, false);
    return { model: resolved, view, chainless };
  }
  if (explicitView) {
    return {
      model: STUDIO_COLLECTION_VIEWS[explicitView].items[0].modelId,
      view: explicitView,
      chainless,
    };
  }
  return { model: 'cruiser_02', view: 'classics', chainless: false };
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EBikeSceneEngine | null>(null);
  const initialLaunchRef = useRef(resolveInitialModelAndView());

  const [collectionView, setCollectionView] = useState<StudioCollectionView>(
    initialLaunchRef.current.view
  );
  const [activeModel, setActiveModel] = useState<BikeModelId>(initialLaunchRef.current.model);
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

  // Collapsible HUD state: start collapsed to compact corner pills for maximum 3D viewport clarity
  const [partsDrawerOpen, setPartsDrawerOpen] = useState<boolean>(false);
  const [frameStudioOpen, setFrameStudioOpen] = useState<boolean>(false);
  const [frameStudioTab, setFrameStudioTab] = useState<FrameStudioTab>('geometry');
  const [hudMinimized, setHudMinimized] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  // Frame Studio, Rider Fit, Fixtures, Paint Shop, Bespoke Bags & CAD Tools state
  const [riderPreview, setRiderPreview] = useState<boolean>(false);
  const [riderMeasurements, setRiderMeasurements] = useState<RiderMeasurements>({
    ...DEFAULT_RIDER_MEASUREMENTS,
  });
  const [fitAdjustments, setFitAdjustments] = useState<FitAdjustments>({
    ...DEFAULT_FIT_ADJUSTMENTS,
  });
  const [showFixtures, setShowFixtures] = useState<boolean>(false);
  const [showBespokeBag, setShowBespokeBag] = useState<boolean>(false);
  const [paintConfig, setPaintConfig] = useState<PaintShopConfig>({ ...DEFAULT_PAINT_CONFIG });
  const [moldViewMode, setMoldViewMode] = useState<MoldViewMode>('off');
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

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 768) {
        setPartsDrawerOpen(false);
        setHudMinimized(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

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
        onMetricsChanged: (nextMetrics) => setMetrics(nextMetrics),
        onLabelsProjected: (nextLabels) => setProjectedLabels(nextLabels),
        onCadTagsProjected: (nextTags) => setCadTags(nextTags),
        onRulerChanged: (measurement, hasA) => {
          setRulerMeasurement(measurement);
          setRulerHasPointA(hasA);
        },
        onCollisionChanged: (feedback) => setCollisionFeedback(feedback),
        onAnyPartMovedChanged: (moved) => setHasAnyMovedPart(moved),
        onContextLost: (lost) => setContextLost(lost),
      },
      initialLaunchRef.current.model
    );
    engineRef.current = engine;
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

  // Keyboard shortcuts: 'H' toggles UI chrome, 'L' cycles 3D part & wheel labels
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModel]);

  // Keep 3D callout labels safely clear of whichever right-hand drawer is open
  useEffect(() => {
    engineRef.current?.setLabelsRightInset(partsDrawerOpen || frameStudioOpen ? 348 : 16);
  }, [partsDrawerOpen, frameStudioOpen]);

  const handleSelectModel = useCallback(
    (modelId: BikeModelId, targetView?: StudioCollectionView) => {
      const nextView = targetView ?? resolveCollectionViewForModel(modelId, collectionView === 'classics');
      const isClassic = STUDIO_COLLECTION_VIEWS[nextView].isNonElectric;

      setCollectionView(nextView);
      setActiveModel(modelId);
      setSelectedPartId(null);
      setFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS });
      engineRef.current?.setFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS });
      if (modelId === 'wheel_00') {
        setFrameStudioOpen(false);
      }
      engineRef.current?.setDrivetrainOptions({
        classicNonElectric: isClassic,
        cruiserDrivetrainMode,
        cruiserTankMode,
        modelId,
      });
    },
    [collectionView, cruiserDrivetrainMode, cruiserTankMode]
  );

  const handleSelectCollectionView = useCallback(
    (view: StudioCollectionView) => {
      const cfg = STUDIO_COLLECTION_VIEWS[view];
      const allViewModels = [...cfg.items, ...(cfg.extraItems ?? [])].map((i) => i.modelId);
      const nextModel = allViewModels.includes(activeModel) ? activeModel : cfg.items[0].modelId;
      const isClassic = cfg.isNonElectric;

      setCollectionView(view);
      setActiveModel(nextModel);
      setSelectedPartId(null);
      setFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS });
      engineRef.current?.setFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS });
      if (nextModel === 'wheel_00') {
        setFrameStudioOpen(false);
      }
      engineRef.current?.setDrivetrainOptions({
        classicNonElectric: isClassic,
        cruiserDrivetrainMode,
        cruiserTankMode,
        modelId: nextModel,
      });
    },
    [activeModel, cruiserDrivetrainMode, cruiserTankMode]
  );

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
    // Smart Auto-Labels: turn on crisp part callouts automatically when exploding > 15%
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
    engineRef.current?.setRiderMeasurements(next);
  }, []);

  const handleChangeFitAdjustments = useCallback((next: FitAdjustments) => {
    setFitAdjustments(next);
    engineRef.current?.setFitAdjustments(next);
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

  const handleOpenPaintShop = useCallback(() => {
    setPartsDrawerOpen(false);
    setFrameStudioTab('paint');
    setFrameStudioOpen((prev) => (frameStudioTab === 'paint' ? !prev : true));
  }, [frameStudioTab]);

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

  const handleOpenMolds = useCallback(() => {
    setPartsDrawerOpen(false);
    setFrameStudioTab('molds');
    setFrameStudioOpen(true);
    setMoldViewMode((prev) => {
      const next: MoldViewMode = prev === 'off' ? 'both' : prev;
      engineRef.current?.setMoldViewMode(next);
      return next;
    });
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

  const handleOpenShells = useCallback(() => {
    setPartsDrawerOpen(false);
    setFrameStudioTab('shells');
    setFrameStudioOpen(true);
    setFrameShellPreset((prev) => {
      const next: FrameShellPresetId =
        prev === 'off' ? getRecommendedShellForModel(activeModel) : prev;
      engineRef.current?.setFrameShellPreset(next);
      return next;
    });
  }, [activeModel]);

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

  const handleOpenBars = useCallback(() => {
    setPartsDrawerOpen(false);
    setFrameStudioTab('geometry');
    setFrameStudioOpen(true);
    setHandlebarStyle((prev) => {
      const next: HandlebarStyleId = prev === 'stock' ? 'bmx_high_rise' : prev;
      if (next !== prev) {
        setHandlebarWidthMm(HANDLEBAR_CATALOG[next].defaultWidthMm);
        engineRef.current?.setHandlebarStyle(next);
      }
      return next;
    });
  }, []);

  const handleSetTwoSeater = useCallback((next: boolean) => {
    setTwoSeaterMode(next);
    engineRef.current?.setTwoSeater(next);
    if (next && activeModel !== 'velomobile_10') {
      setActiveView('seat');
      engineRef.current?.setCameraPreset('seat');
    }
  }, [activeModel]);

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

  return (
    <div
      data-testid="app-shell"
      data-model={activeModel}
      className="relative w-full h-full overflow-hidden bg-[#0e1015] dark:bg-[#0e1015]"
    >
      <TopBar
        activeView={collectionView}
        activeModel={activeModel}
        onSelectView={handleSelectCollectionView}
        onSelectModel={handleSelectModel}
      />

      {/* Top-Center Contextual Active Vehicle Control Pill (cleanly hidden when static) */}
      <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 pointer-events-auto flex items-center gap-1.5 max-w-[60vw]">
        {collectionView === 'ebikes' && activeModel === 'cruiser_02' && (
          <div className="p-1 rounded-full border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex items-center gap-1 flex-wrap justify-center">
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
                className={`px-2 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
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

            <div className="w-px h-4 bg-slate-200 dark:bg-white/15 mx-0.5" />

            <button
              type="button"
              onClick={() =>
                handleSelectCruiserTankMode(cruiserTankMode === 'battery' ? 'storage' : 'battery')
              }
              title="Toggle Candy-Red Teardrop Tank interior between External 48V Battery Pack and Lockable Storage"
              className="px-2 py-1 rounded-full text-[11px] font-semibold bg-red-500/15 text-red-700 dark:text-red-300 hover:bg-red-500/25 transition-colors whitespace-nowrap"
            >
              Tank: {cruiserTankMode === 'battery' ? 'Battery' : 'Storage'}
            </button>

            <select
              aria-label="Cruiser Handlebar Style"
              value={handlebarStyle}
              onChange={(e) => handleChangeHandlebarStyle(e.target.value as HandlebarStyleId)}
              className="px-2 py-1 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-white/10 outline-none cursor-pointer"
            >
              <option value="stock">Bar: Ape-Hanger</option>
              {HANDLEBAR_TYPE_ORDER.map((id) => (
                <option key={id} value={id}>
                  Bar: {HANDLEBAR_CATALOG[id].shortLabel}
                </option>
              ))}
            </select>
          </div>
        )}

        {collectionView === 'ebikes' && activeModel === 'rtrike_06' && (
          <div className="px-3 py-1 rounded-full border border-amber-500/35 bg-amber-500/15 backdrop-blur-md text-amber-800 dark:text-amber-300 text-[11px] font-semibold shadow-md whitespace-nowrap">
            Electric Only · 1500W Direct-Drive Hub
          </div>
        )}

        {collectionView === 'emotos_velomobiles' && activeModel === 'hubless_09' && (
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

        {collectionView === 'emotos_velomobiles' && activeModel === 'velomobile_10' && (
          <div className="p-1 rounded-full border border-orange-500/35 bg-white/95 dark:bg-[#11141b]/92 backdrop-blur-md shadow-lg flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleSetTwoSeater(false)}
              aria-pressed={!twoSeaterMode}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors whitespace-nowrap ${
                !twoSeaterMode
                  ? 'bg-orange-500 text-white shadow-sm'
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
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              2P Double
            </button>
            <div className="w-px h-4 bg-slate-200 dark:bg-white/15 mx-0.5" />
            <button
              type="button"
              onClick={() => {
                handleToggleCompartment('v10_canopy_lid');
                if (twoSeaterMode) handleToggleCompartment('v10_canopy_rear');
              }}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/30 transition-colors whitespace-nowrap"
            >
              {compartments.some((c) => c.id === 'v10_canopy_lid' && c.openRatio > 0.5)
                ? 'Close Canopy'
                : 'Open Canopy'}
            </button>
          </div>
        )}
      </div>

      {/* Unified Top-Right Inspector Switcher Pill (replaces two competing corner pills!) */}
      <div className="fixed top-16 right-3 sm:right-4 z-20 pointer-events-auto flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 shadow-lg">
        {activeModel !== 'wheel_00' && (
          <button
            type="button"
            onClick={() =>
              setFrameStudioOpen((v) => {
                const next = !v;
                if (next) setPartsDrawerOpen(false);
                return next;
              })
            }
            aria-expanded={frameStudioOpen}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              frameStudioOpen
                ? 'bg-violet-500 text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Studio</span>
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            setPartsDrawerOpen((v) => {
              const next = !v;
              if (next) {
                setFrameStudioOpen(false);
                if (window.innerWidth < 640) setHudMinimized(true);
              }
              return next;
            })
          }
          aria-expanded={partsDrawerOpen}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            partsDrawerOpen
              ? 'bg-orange-500 text-white shadow-sm'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
          }`}
        >
          <span>Parts</span>
          <span
            className={`font-mono text-[10px] px-1 rounded ${
              partsDrawerOpen
                ? 'bg-white/20 text-white'
                : 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
            }`}
          >
            {parts.length}
          </span>
        </button>
      </div>

      <div className="fixed inset-0 pt-14">
        <div
          ref={canvasMountRef}
          data-testid="ebike-3d-canvas-mount"
          className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
        />

        {contextLost && (
          <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/90 text-white p-6">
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

      <CadViewportToolbar
        isWheelOnly={activeModel === 'wheel_00'}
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

      <FrameStudioDrawer
        modelId={activeModel}
        isOpen={frameStudioOpen}
        hideTrigger
        onToggleOpen={() =>
          setFrameStudioOpen((v) => {
            const next = !v;
            if (next) setPartsDrawerOpen(false);
            return next;
          })
        }
        activeTab={frameStudioTab}
        onChangeTab={setFrameStudioTab}
        riderPreview={riderPreview}
        onToggleRiderPreview={handleToggleRiderPreview}
        riderMeasurements={riderMeasurements}
        onChangeRiderMeasurements={handleChangeRiderMeasurements}
        fitAdjustments={fitAdjustments}
        onChangeFitAdjustments={handleChangeFitAdjustments}
        showFixtures={showFixtures}
        onToggleFixtures={handleToggleFixtures}
        showBespokeBag={showBespokeBag}
        onToggleBespokeBag={handleToggleBespokeBag}
        paintConfig={paintConfig}
        onChangePaintConfig={handleChangePaintConfig}
        moldViewMode={moldViewMode}
        onChangeMoldViewMode={handleChangeMoldViewMode}
        moldSplitPercent={moldSplitPercent}
        onChangeMoldSplitPercent={handleChangeMoldSplitPercent}
        moldTileSeams={moldTileSeams}
        onToggleMoldTileSeams={handleToggleMoldTileSeams}
        buildArchitecture={buildArchitecture}
        onChangeBuildArchitecture={handleChangeBuildArchitecture}
        onExportMoldHalfSTL={(half) => engineRef.current?.exportMoldHalfSTL(half)}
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
        handlebarStyle={handlebarStyle}
        onChangeHandlebarStyle={handleChangeHandlebarStyle}
        handlebarWidthMm={handlebarWidthMm}
        onChangeHandlebarWidthMm={handleChangeHandlebarWidthMm}
        handlebarGallery={handlebarGallery}
        onToggleHandlebarGallery={handleToggleHandlebarGallery}
        onExportHandlebarSTL={() => engineRef.current?.exportHandlebarSTL()}
      />

      <TelemetryHud
        modelId={activeModel}
        onSelectModel={handleSelectModel}
        speedMph={speedMph}
        driveActive={driveActive}
        onToggleDrive={handleToggleDrive}
        lightsOn={lightsOn}
        onToggleLights={handleToggleLights}
        minimized={hudMinimized}
        onToggleMinimized={() => setHudMinimized((v) => !v)}
        metrics={metrics}
        totalPriceUsd={parts.reduce((sum, p) => sum + p.priceUsd, 0)}
        isNonElectric={STUDIO_COLLECTION_VIEWS[collectionView].isNonElectric}
        displayName={
          [
            ...STUDIO_COLLECTION_VIEWS[collectionView].items,
            ...(STUDIO_COLLECTION_VIEWS[collectionView].extraItems ?? []),
          ].find((item) => item.modelId === activeModel)?.label
        }
        drivetrainBadge={
          STUDIO_COLLECTION_VIEWS[collectionView].isNonElectric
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

      <PartsExplorerDrawer
        modelId={activeModel}
        parts={parts}
        selectedPartId={selectedPartId}
        onSelectPart={handleSelectPart}
        onToggleVisibility={handleToggleVisibility}
        explodePercent={explodePercent}
        onExplodeChange={handleExplodeChange}
        dragAxisMode={dragAxisMode}
        onDragAxisChange={handleDragAxisChange}
        collisionEnabled={collisionEnabled}
        onToggleCollision={handleToggleCollision}
        hasAnyMovedPart={hasAnyMovedPart}
        onResetAllMoved={handleResetAllMoved}
        onResetPartMove={handleResetPartMove}
        onNudgePart={handleNudgePart}
        collisionFeedback={collisionFeedback}
        onToggleCompartment={handleToggleCompartment}
        onExportSTL={(partId) => engineRef.current?.exportSelectedPartSTL(partId)}
        isOpen={partsDrawerOpen}
        hideTrigger
        onToggleOpen={() =>
          setPartsDrawerOpen((v) => {
            const next = !v;
            if (next) {
              setFrameStudioOpen(false);
              if (window.innerWidth < 640) {
                setHudMinimized(true);
              }
            }
            return next;
          })
        }
      />

      <ControlDock
        activeView={activeView}
        onSelectView={handleSelectView}
        isWheelOnly={activeModel === 'wheel_00'}
        isNonElectric={STUDIO_COLLECTION_VIEWS[collectionView].isNonElectric}
        explodePercent={explodePercent}
        onExplodeChange={handleExplodeChange}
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
        paintShopOpen={frameStudioOpen && frameStudioTab === 'paint'}
        onOpenPaintShop={handleOpenPaintShop}
        moldsActive={moldViewMode !== 'off'}
        onOpenMolds={handleOpenMolds}
        shellsActive={frameShellPreset !== 'off'}
        onOpenShells={handleOpenShells}
        barsActive={handlebarStyle !== 'stock' || handlebarGallery}
        onOpenBars={handleOpenBars}
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        onExportGLB={() => void engineRef.current?.exportActiveModelGLB()}
      />
    </div>
  );
}
