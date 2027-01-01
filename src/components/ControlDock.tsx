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
  LayoutGrid,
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
import type { BikeCompartmentMeta, CameraPreset, LabelMode } from '../types/studio';

interface ControlDockProps {
  activeView: CameraPreset;
  onSelectView: (view: CameraPreset) => void;
  isWheelOnly?: boolean;
  isNonElectric?: boolean;
  explodePercent?: number;
  onExplodeChange?: (percent: number) => void;
  twoSeaterMode: boolean;
  onSetTwoSeater: (twoSeater: boolean) => void;
  steerDeg: number;
  onSteerChange: (deg: number) => void;
  compartments: BikeCompartmentMeta[];
  compartmentsOpenPct?: number;
  onCompartmentsOpenChange?: (pct: number) => void;
  onToggleCompartment?: (compartmentId: string) => void;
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
  barsActive?: boolean;
  onOpenBars?: () => void;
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
  isNonElectric = false,
  explodePercent = 0,
  onExplodeChange,
  twoSeaterMode,
  onSetTwoSeater,
  steerDeg,
  onSteerChange,
  compartments,
  compartmentsOpenPct = 0,
  onCompartmentsOpenChange,
  onToggleCompartment,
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
  barsActive = false,
  onOpenBars,
  collapsed,
  onToggleCollapsed,
  onExportGLB,
}: ControlDockProps) {
  const [openMenu, setOpenMenu] = useState<'none' | 'bays' | 'customize'>('none');
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openMenu === 'none') return;
    const onDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [openMenu]);

  const primaryPresets = CAMERA_PRESETS.filter((p) => PRIMARY_PRESETS.includes(p.id));
  const extraPresets = CAMERA_PRESETS.filter((p) => EXTRA_PRESETS.includes(p.id));
  const openBayCount = compartments.filter((c) => c.openRatio > 0.1).length;
  const anyBayOpen = openBayCount > 0 || compartmentsOpenPct > 0;
  const anyCustomizeActive =
    riderPreview ||
    showFixtures ||
    showBespokeBag ||
    paintShopOpen ||
    moldsActive ||
    shellsActive ||
    barsActive ||
    structuralCutaway ||
    labelMode !== 'off' ||
    twoSeaterMode ||
    wireframeMode ||
    autoRotate;

  if (collapsed) {
    return (
      <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-expanded={false}
          className="px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-700 dark:text-slate-200 text-xs font-semibold shadow-lg flex items-center gap-1.5"
        >
          <span>Controls</span>
          <ChevronUp className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  return (
    <div
      ref={dockRef}
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96vw] flex flex-col items-center pointer-events-auto"
    >
      {/* Model-Specific Fold & Bays Popover */}
      {openMenu === 'bays' && (
        <div
          role="dialog"
          aria-label="Vehicle-Specific Bays & Articulations"
          className="mb-2 w-[310px] sm:w-[340px] max-w-[92vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#12161f]/98 text-slate-900 dark:text-slate-100 shadow-2xl p-3 space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Vehicle Bays &amp; Folds ({compartments.length})
            </span>
            {onCompartmentsOpenChange && compartments.length > 0 && (
              <button
                type="button"
                onClick={() => onCompartmentsOpenChange(anyBayOpen ? 0 : 100)}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors ${
                  anyBayOpen
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                {anyBayOpen ? 'Close All' : 'Open All'}
              </button>
            )}
          </div>

          {compartments.length === 0 ? (
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              No articulated bays on this configuration.
            </p>
          ) : (
            <div className="space-y-1.5">
              {compartments.map((c) => {
                const isOpen = c.openRatio > 0.5;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onToggleCompartment?.(c.id)}
                    aria-pressed={isOpen}
                    className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                      isOpen
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-800 dark:text-slate-100 hover:border-emerald-500/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold truncate">{c.label}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                        {c.motionType === 'slide'
                          ? 'Slide-out bay'
                          : `Hinged · ${c.maxAngleDeg ?? 65}°`}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                        isOpen
                          ? 'bg-emerald-500 text-slate-950'
                          : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isOpen ? 'OPEN' : 'CLOSED'}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {onCompartmentsOpenChange && compartments.length > 0 && (
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center gap-2">
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">
                All Travel
              </span>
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
              <span className="text-[10px] font-mono text-slate-500 dark:text-slate-300 min-w-[30px] text-right">
                {compartmentsOpenPct}%
              </span>
            </div>
          )}
        </div>
      )}

      {/* Clean Unified Customize & Studio Tools Popover */}
      {openMenu === 'customize' && (
        <div
          role="dialog"
          aria-label="Studio Tools & Customization"
          className="mb-2 w-[340px] sm:w-[392px] max-w-[94vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#12161f]/98 text-slate-900 dark:text-slate-100 shadow-2xl p-3 space-y-3 text-xs"
        >
          {/* Build & Workshop Modules */}
          {!isWheelOnly && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Build &amp; Fabrication
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {onOpenBars && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenBars();
                      setOpenMenu('none');
                    }}
                    aria-pressed={barsActive}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      barsActive
                        ? 'bg-orange-500 text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Bars (9)</span>
                  </button>
                )}
                {onOpenShells && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenShells();
                      setOpenMenu('none');
                    }}
                    aria-pressed={shellsActive}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      shellsActive
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5" />
                    <span>Shells</span>
                  </button>
                )}
                {onOpenMolds && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenMolds();
                      setOpenMenu('none');
                    }}
                    aria-pressed={moldsActive}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      moldsActive
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <Box className="w-3.5 h-3.5" />
                    <span>Molds</span>
                  </button>
                )}
                {onOpenPaintShop && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPaintShop();
                      setOpenMenu('none');
                    }}
                    aria-pressed={paintShopOpen}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      paintShopOpen
                        ? 'bg-violet-500 text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Paint</span>
                  </button>
                )}
                {onToggleRiderPreview && (
                  <button
                    type="button"
                    onClick={onToggleRiderPreview}
                    aria-pressed={riderPreview}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      riderPreview
                        ? 'bg-violet-500 text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    <span>Rider</span>
                  </button>
                )}
                {onToggleFixtures && (
                  <button
                    type="button"
                    onClick={onToggleFixtures}
                    aria-pressed={showFixtures}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      showFixtures
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <Wrench className="w-3.5 h-3.5" />
                    <span>Fixtures</span>
                  </button>
                )}
                {onToggleBespokeBag && (
                  <button
                    type="button"
                    onClick={onToggleBespokeBag}
                    aria-pressed={showBespokeBag}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      showBespokeBag
                        ? 'bg-orange-500 text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <Backpack className="w-3.5 h-3.5" />
                    <span>Bags</span>
                  </button>
                )}
                {onToggleStructuralCutaway && !isNonElectric && (
                  <button
                    type="button"
                    onClick={onToggleStructuralCutaway}
                    disabled={!structuralHubMode}
                    aria-pressed={structuralCutaway}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 ${
                      structuralCutaway && structuralHubMode
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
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
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                      labelMode !== 'off'
                        ? 'bg-orange-500 text-white'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>{labelMode === 'detailed' ? 'All Labels' : 'Labels'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Seating, Steering & Extra Camera Angles */}
          {!isWheelOnly && (
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Seating
                </span>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/5 p-0.5 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onSetTwoSeater(false)}
                    aria-pressed={!twoSeaterMode}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold ${
                      !twoSeaterMode ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    1P Solo
                  </button>
                  <button
                    type="button"
                    onClick={() => onSetTwoSeater(true)}
                    aria-pressed={twoSeaterMode}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 ${
                      twoSeaterMode ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Users className="w-3 h-3" />
                    <span>2P Double</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5 text-orange-500" />
                  Steer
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
            </div>
          )}

          {/* Extra Views + Viewport Display Toggles */}
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Angles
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

            <div className="flex flex-wrap items-center gap-1.5">
              {!isWheelOnly && !isNonElectric && onToggleStructuralHub && (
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
        </div>
      )}

      {/* Slim, Uncluttered Single-Row Primary Dock (7 Crisp Controls, Zero Overflow!) */}
      <div
        role="toolbar"
        aria-label="3D Viewport Controls"
        className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-2xl px-2 py-1.5 flex items-center gap-1.5"
      >
        {/* 1. Primary Camera Presets */}
        <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-white/5">
          {primaryPresets.map((preset) => {
            const isActive = activeView === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectView(preset.id)}
                aria-pressed={isActive}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-white/15 shrink-0" />

        {/* 2. Drive */}
        <button
          type="button"
          onClick={onToggleDrive}
          aria-pressed={driveActive}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            driveActive
              ? 'bg-orange-500 text-white'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
          }`}
        >
          <Cog className="w-3.5 h-3.5" />
          <span>Drive</span>
        </button>

        {/* 3. Lights */}
        <button
          type="button"
          onClick={onToggleLights}
          aria-pressed={lightsOn}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            lightsOn
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Lights</span>
        </button>

        {/* 4. Bike-Specific Bays Popover Trigger */}
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'bays' ? 'none' : 'bays'))}
          aria-expanded={openMenu === 'bays'}
          aria-pressed={anyBayOpen}
          title="Open bike-specific hatches, canopies, doors & folding seats"
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            openMenu === 'bays' || anyBayOpen
              ? 'bg-emerald-500 text-slate-950 shadow-sm'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
          }`}
        >
          <FoldVertical className="w-3.5 h-3.5" />
          <span>Bays</span>
          {compartments.length > 0 && (
            <span
              className={`font-mono text-[10px] px-1 rounded ${
                openMenu === 'bays' || anyBayOpen
                  ? 'bg-slate-950/20 text-slate-950'
                  : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {openBayCount > 0 ? `${openBayCount}/${compartments.length}` : compartments.length}
            </span>
          )}
        </button>

        {/* 5. Customize & Tools Popover Trigger */}
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'customize' ? 'none' : 'customize'))}
          aria-expanded={openMenu === 'customize'}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            openMenu === 'customize'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
              : anyCustomizeActive
                ? 'bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/40'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Customize</span>
        </button>

        {/* 6. Explode Slider */}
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

        {/* 7. Inline Collapse Button */}
        <button
          type="button"
          onClick={onToggleCollapsed}
          title="Collapse Controls (Shortcut: H)"
          aria-label="Collapse Controls"
          className="p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
