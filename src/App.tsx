import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { PartsExplorerDrawer } from './components/PartsExplorerDrawer';
import { TelemetryHud } from './components/TelemetryHud';
import { TopBar } from './components/TopBar';
import { ViewportLabelsOverlay } from './components/ViewportLabelsOverlay';
import { resolveModelId } from './data/models';
import { EBikeSceneEngine } from './three/EBikeSceneEngine';
import type {
  BikeModelId,
  BikePartMeta,
  CameraPreset,
  CollisionFeedback,
  DragAxisMode,
  LabelMode,
  ProjectedCallout,
  SceneMetrics,
} from './types/studio';

function resolveInitialModel(): BikeModelId {
  if (typeof window === 'undefined') return 'wheel_00';
  const param = new URLSearchParams(window.location.search).get('model');
  return resolveModelId(param) ?? 'wheel_00';
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EBikeSceneEngine | null>(null);
  const initialModelRef = useRef<BikeModelId>(resolveInitialModel());

  const [activeModel, setActiveModel] = useState<BikeModelId>(initialModelRef.current);
  const [parts, setParts] = useState<BikePartMeta[]>([]);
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
  const [hudMinimized, setHudMinimized] = useState<boolean>(true);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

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
        onPartSelected: (nextId) => setSelectedPartId(nextId),
        onSpeedChanged: (nextSpeed) => setSpeedMph(nextSpeed),
        onMetricsChanged: (nextMetrics) => setMetrics(nextMetrics),
        onLabelsProjected: (nextLabels) => setProjectedLabels(nextLabels),
        onCollisionChanged: (feedback) => setCollisionFeedback(feedback),
        onAnyPartMovedChanged: (moved) => setHasAnyMovedPart(moved),
        onContextLost: (lost) => setContextLost(lost),
      },
      initialModelRef.current
    );
    engineRef.current = engine;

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
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Keep 3D callout labels safely clear of the right-hand Parts Explorer Drawer when open
  useEffect(() => {
    engineRef.current?.setLabelsRightInset(partsDrawerOpen ? 336 : 16);
  }, [partsDrawerOpen]);

  const handleSelectModel = useCallback((modelId: BikeModelId) => {
    setActiveModel(modelId);
    setSelectedPartId(null);
    engineRef.current?.loadModel(modelId);
  }, []);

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

  const handleSetTwoSeater = useCallback((next: boolean) => {
    setTwoSeaterMode(next);
    engineRef.current?.setTwoSeater(next);
    if (next) {
      setActiveView('seat');
      engineRef.current?.setCameraPreset('seat');
    }
  }, []);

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
      <TopBar activeModel={activeModel} onSelectModel={handleSelectModel} />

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
        twoSeaterMode={twoSeaterMode}
        steerDeg={steerDeg}
        onToggleCompartment={handleToggleCompartment}
        onExportSTL={(partId) => engineRef.current?.exportSelectedPartSTL(partId)}
        isOpen={partsDrawerOpen}
        onToggleOpen={() =>
          setPartsDrawerOpen((v) => {
            const next = !v;
            if (next && window.innerWidth < 640) {
              setHudMinimized(true);
            }
            return next;
          })
        }
      />

      <ControlDock
        activeView={activeView}
        onSelectView={handleSelectView}
        isWheelOnly={activeModel === 'wheel_00'}
        explodePercent={explodePercent}
        onExplodeChange={handleExplodeChange}
        twoSeaterMode={twoSeaterMode}
        onSetTwoSeater={handleSetTwoSeater}
        steerDeg={steerDeg}
        onSteerChange={handleSteerChange}
        compartmentsOpenPct={compartmentsOpenPct}
        onCompartmentsOpenChange={handleCompartmentsOpenChange}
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
        collapsed={dockCollapsed}
        onToggleCollapsed={() => setDockCollapsed((v) => !v)}
        onExportGLB={() => void engineRef.current?.exportActiveModelGLB()}
      />
    </div>
  );
}
