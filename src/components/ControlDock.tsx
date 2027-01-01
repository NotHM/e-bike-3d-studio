import {
  Backpack,
  BatteryCharging,
  Box,
  ChevronDown,
  ChevronUp,
  Cog,
  Compass,
  Download,
  FoldVertical,
  Grid,
  Layers,
  Lightbulb,
  Moon,
  Package,
  Palette,
  RotateCw,
  Scissors,
  SlidersHorizontal,
  Sun,
  Tag,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CAMERA_PRESETS } from '../data/models';
import type { CameraPreset, LabelMode } from '../types/studio';

interface ControlDockProps {
  activeView: CameraPreset;
  onSelectView: (view: CameraPreset) => void;
  isWheelOnly?: boolean;
  explodePercent?: number;
  onExplodeChange?: (percent: number) => void;
  twoSeaterMode: boolean;
  onSetTwoSeater: (twoSeater: boolean) => void;
  steerDeg: number;
  onSteerChange: (deg: number) => void;
  compartmentsOpenPct?: number;
  onCompartmentsOpenChange?: (pct: number) => void;
  lightsOn: boolean;
  onToggleLights: () => void;
  driveActive: boolean;
  onToggleDrive: () => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  wireframeMode: boolean;
  onToggleWireframe: () => void;
  structuralHubMode?: boolean;
  onToggleStructuralHub?: () => void;
  structuralCutaway?: boolean;
  onToggleStructuralCutaway?: () => void;
  labelMode?: LabelMode;
  onCycleLabelMode?: () => void;
  studioBright: boolean;
  onToggleStudioTheme: () => void;
  riderPreview?: boolean;
  onToggleRiderPreview?: () => void;
  showFixtures?: boolean;
  onToggleFixtures?: () => void;
  showBespokeBag?: boolean;
  onToggleBespokeBag?: () => void;
  paintShopOpen?: boolean;
  onOpenPaintShop?: () => void;
  moldsActive?: boolean;
  onOpenMolds?: () => void;
  shellsActive?: boolean;
  onOpenShells?: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onExportGLB?: () => void;
}

const PRIMARY_PRESETS: CameraPreset[] = ['hero', 'side', 'top'];
const EXTRA_PRESETS: CameraPreset[] = ['front', 'rear', 'seat'];

export function ControlDock({
  activeView,
  onSelectView,
  isWheelOnly = false,
  explodePercent = 0,
  onExplodeChange,
  twoSeaterMode,
  onSetTwoSeater,
  steerDeg,
  onSteerChange,
  compartmentsOpenPct = 0,
  onCompartmentsOpenChange,
  lightsOn,
  onToggleLights,
  driveActive,
  onToggleDrive,
  autoRotate,
  onToggleAutoRotate,
  wireframeMode,
  onToggleWireframe,
  structuralHubMode = true,
  onToggleStructuralHub,
  structuralCutaway = false,
  onToggleStructuralCutaway,
  labelMode = 'off',
  onCycleLabelMode,
  studioBright,
  onToggleStudioTheme,
  riderPreview = false,
  onToggleRiderPreview,
  showFixtures = false,
  onToggleFixtures,
  showBespokeBag = false,
  onToggleBespokeBag,
  paintShopOpen = false,
  onOpenPaintShop,
  moldsActive = false,
  onOpenMolds,
  shellsActive = false,
  onOpenShells,
  collapsed,
  onToggleCollapsed,
  onExportGLB,
}: ControlDockProps) {
  const [toolsOpen, setToolsOpen] = useState(false);
  const toolsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!toolsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (toolsRef.current && !toolsRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [toolsOpen]);

  const primaryPresets = CAMERA_PRESETS.filter((p) => PRIMARY_PRESETS.includes(p.id));
  const extraPresets = CAMERA_PRESETS.filter((p) => EXTRA_PRESETS.includes(p.id));

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96vw] flex flex-col items-center pointer-events-none">
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1.5 px-3 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-700 dark:text-slate-300 text-[11px] font-semibold shadow-md flex items-center gap-1.5 whitespace-nowrap"
      >
        <span>{collapsed ? 'Show Controls' : 'Hide Controls'}</span>
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {!collapsed && (
        <div ref={toolsRef} className="pointer-events-auto relative flex flex-col items-center">
          {/* Secondary Tools Popover (tucks bike-only & advanced options cleanly out of the main bar) */}
          {toolsOpen && (
            <div className="mb-2 w-[310px] sm:w-[360px] max-w-[92vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#12161f]/98 text-slate-900 dark:text-slate-100 shadow-2xl p-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Camera
                </span>
                <div className="flex items-center gap-1">
                  {extraPresets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectView(preset.id)}
                      aria-pressed={activeView === preset.id}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        activeView === preset.id
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {!isWheelOnly && (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Seating
                    </span>
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/5 p-0.5 rounded-lg">
                      <button
                        type="button"
                        onClick={() => onSetTwoSeater(false)}
                        aria-pressed={!twoSeaterMode}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold ${
                          !twoSeaterMode ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        1P Solo
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetTwoSeater(true)}
                        aria-pressed={twoSeaterMode}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 ${
                          twoSeaterMode ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <Users className="w-3 h-3" />
                        <span>2P Extended</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1">
                      <Compass className="w-3.5 h-3.5 text-orange-500" />
                      Turn
                    </span>
                    <input
                      type="range"
                      aria-label="Steering turn angle"
                      min={-30}
                      max={30}
                      step={1}
                      value={steerDeg}
                      onChange={(e) => onSteerChange(Number(e.target.value))}
                      className="flex-1 accent-orange-500 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={() => onSteerChange(0)}
                      className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-white/10 min-w-[38px]"
                    >
                      {steerDeg === 0 ? '0°' : steerDeg > 0 ? `${steerDeg}°L` : `${Math.abs(steerDeg)}°R`}
                    </button>
                  </div>
                </>
              )}

              {onCompartmentsOpenChange && (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    aria-pressed={compartmentsOpenPct > 0}
                    onClick={() => onCompartmentsOpenChange(compartmentsOpenPct > 50 ? 0 : 100)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap ${
                      compartmentsOpenPct > 0
                        ? 'bg-emerald-500 text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {isWheelOnly ? 'Service Cover' : 'Open Bays'}
                  </button>
                  <input
                    type="range"
                    aria-label="Open compartments percentage"
                    min={0}
                    max={100}
                    step={1}
                    value={compartmentsOpenPct}
                    onChange={(e) => onCompartmentsOpenChange(Number(e.target.value))}
                    className="flex-1 accent-emerald-500 cursor-pointer"
                  />
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-300 min-w-[32px] text-right">
                    {compartmentsOpenPct}%
                  </span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-1.5">
                {!isWheelOnly && onToggleStructuralHub && (
                  <button
                    type="button"
                    onClick={onToggleStructuralHub}
                    aria-pressed={structuralHubMode}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                      structuralHubMode
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <BatteryCharging className="w-3.5 h-3.5" />
                    <span>Rim-Battery</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onToggleAutoRotate}
                  aria-pressed={autoRotate}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                    autoRotate
                      ? 'bg-orange-500 text-white'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Orbit</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleWireframe}
                  aria-pressed={wireframeMode}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                    wireframeMode
                      ? 'bg-orange-500 text-white'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5" />
                  <span>Wire</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleStudioTheme}
                  aria-pressed={studioBright}
                  className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200"
                >
                  {studioBright ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                  <span>{studioBright ? 'Dark' : 'Bright'}</span>
                </button>

                {onExportGLB && (
                  <button
                    type="button"
                    onClick={onExportGLB}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>GLB</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Single-Row Slim Primary Bar */}
          <div
            role="toolbar"
            aria-label="3D Viewport Controls"
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-2xl px-2.5 py-2 flex items-center gap-1.5 overflow-x-auto custom-scroll max-w-[94vw]"
          >
            {primaryPresets.map((preset) => {
              const isActive = activeView === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectView(preset.id)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}

            <div className="w-px h-5 bg-slate-200 dark:bg-white/15 mx-0.5 shrink-0" />

            <button
              type="button"
              onClick={onToggleDrive}
              aria-pressed={driveActive}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                driveActive
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Cog className="w-3.5 h-3.5" />
              <span>Drive</span>
            </button>

            <button
              type="button"
              onClick={onToggleLights}
              aria-pressed={lightsOn}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                lightsOn
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Lights</span>
            </button>

            {onCompartmentsOpenChange && (
              <button
                type="button"
                onClick={() => onCompartmentsOpenChange(compartmentsOpenPct > 50 ? 0 : 100)}
                aria-pressed={compartmentsOpenPct > 0}
                title={isWheelOnly ? 'Slide hub service cover open' : 'Fold backrest & open hatches / bays'}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  compartmentsOpenPct > 0
                    ? 'bg-emerald-500 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <FoldVertical className="w-3.5 h-3.5" />
                <span>{isWheelOnly ? 'Cover' : 'Fold / Bays'}</span>
              </button>
            )}

            {!isWheelOnly && onToggleRiderPreview && (
              <button
                type="button"
                onClick={onToggleRiderPreview}
                aria-pressed={riderPreview}
                title="Toggle 3D Articulated Rider Preview & IK Fit Check (Shortcut: R)"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  riderPreview
                    ? 'bg-violet-500 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <User className="w-3.5 h-3.5" />
                <span>Rider</span>
              </button>
            )}

            {!isWheelOnly && onToggleFixtures && (
              <button
                type="button"
                onClick={onToggleFixtures}
                aria-pressed={showFixtures}
                title="Toggle 3D Workshop Frame Alignment Jig & Trail Laser (Shortcut: F)"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  showFixtures
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Fixtures</span>
              </button>
            )}

            {!isWheelOnly && onOpenPaintShop && (
              <button
                type="button"
                onClick={onOpenPaintShop}
                aria-pressed={paintShopOpen}
                title="Open Paint Shop & Custom Finish Studio"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  paintShopOpen
                    ? 'bg-violet-500 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Paint</span>
              </button>
            )}

            {!isWheelOnly && onOpenShells && (
              <button
                type="button"
                onClick={onOpenShells}
                aria-pressed={shellsActive}
                title="Browse Pre-Made Framebuilding Shells & Drop-In Alloy Hardware Shells (Shortcut: S)"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  shellsActive
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <Package className="w-3.5 h-3.5" />
                <span>Shells</span>
              </button>
            )}

            {!isWheelOnly && onOpenMolds && (
              <button
                type="button"
                onClick={onOpenMolds}
                aria-pressed={moldsActive}
                title="Inspect 3D Frame & Fork Clamshell Molds and 8-Subsystem BOM Reduction (Shortcut: M)"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  moldsActive
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
                <span>Molds</span>
              </button>
            )}

            {!isWheelOnly && onToggleBespokeBag && (
              <button
                type="button"
                onClick={onToggleBespokeBag}
                aria-pressed={showBespokeBag}
                title="Fit Custom Waterproof Frame/Cargo Bag (Shortcut: B)"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  showBespokeBag
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <Backpack className="w-3.5 h-3.5" />
                <span>Bags</span>
              </button>
            )}

            {onToggleStructuralCutaway && (
              <button
                type="button"
                onClick={onToggleStructuralCutaway}
                disabled={!isWheelOnly && !structuralHubMode}
                aria-pressed={structuralCutaway}
                title="Slice open rim-wall & hub barrel to inspect internal stator, BMS & Halbach rotor"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed ${
                  structuralCutaway && (isWheelOnly || structuralHubMode)
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>Cutaway</span>
              </button>
            )}

            {onCycleLabelMode && (
              <button
                type="button"
                onClick={onCycleLabelMode}
                aria-pressed={labelMode !== 'off'}
                title="Cycle 3D part & wheel sub-part callout labels (Shortcut: L)"
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  labelMode === 'detailed'
                    ? 'bg-violet-500 text-white'
                    : labelMode === 'parts'
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>
                  {labelMode === 'detailed'
                    ? 'All Labels'
                    : labelMode === 'parts'
                      ? 'Labels'
                      : 'Labels'}
                </span>
              </button>
            )}

            {onExplodeChange && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-100 dark:bg-white/5 shrink-0">
                <Layers className="w-3.5 h-3.5 text-orange-500" />
                <input
                  type="range"
                  aria-label="Quick explode view"
                  min={0}
                  max={100}
                  step={1}
                  value={explodePercent}
                  onChange={(e) => onExplodeChange(Number(e.target.value))}
                  className="w-16 sm:w-20 accent-orange-500 cursor-pointer"
                />
                <span className="text-[10px] font-mono tabular-nums text-slate-600 dark:text-slate-300 min-w-[26px] text-right">
                  {explodePercent}%
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setToolsOpen((v) => !v)}
              aria-expanded={toolsOpen}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                toolsOpen
                  ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Tools</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
