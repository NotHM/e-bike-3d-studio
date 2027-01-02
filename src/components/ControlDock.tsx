import {
  Backpack,
  BatteryCharging,
  Camera,
  ChevronDown,
  ChevronUp,
  Cog,
  Download,
  EyeOff,
  FoldVertical,
  Grid,
  Keyboard,
  Layers,
  LayoutGrid,
  Lightbulb,
  Moon,
  MoreHorizontal,
  Move,
  RotateCcw,
  RotateCw,
  Scissors,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Tag,
  User,
  Users,
  Wrench,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CAMERA_PRESETS } from '../data/models';
import type {
  BikeCompartmentMeta,
  CameraPreset,
  DragAxisMode,
  LabelMode,
} from '../types/studio';

interface ControlDockProps {
  activeView: CameraPreset;
  onSelectView: (view: CameraPreset) => void;
  isWheelOnly?: boolean;
  isNonElectric?: boolean;
  supportsTwoSeater?: boolean;
  supportsRimBattery?: boolean;
  explodePercent: number;
  onExplodeChange: (percent: number) => void;
  dragAxisMode: DragAxisMode;
  onDragAxisChange: (mode: DragAxisMode) => void;
  collisionEnabled: boolean;
  onToggleCollision: () => void;
  hasAnyMovedPart: boolean;
  onResetAllMoved: () => void;
  twoSeaterMode: boolean;
  onSetTwoSeater: (twoSeater: boolean) => void;
  steerDeg: number;
  onSteerChange: (deg: number) => void;
  compartments: BikeCompartmentMeta[];
  compartmentsOpenPct: number;
  onCompartmentsOpenChange: (pct: number) => void;
  onToggleCompartment: (compartmentId: string) => void;
  lightsOn: boolean;
  onToggleLights: () => void;
  isRoadLaserDemo?: boolean;
  turnSignalMode?: 'off' | 'left' | 'right' | 'hazard';
  onChangeTurnSignalMode?: (mode: 'off' | 'left' | 'right' | 'hazard') => void;
  driveActive: boolean;
  onToggleDrive: () => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  wireframeMode: boolean;
  onToggleWireframe: () => void;
  structuralHubMode: boolean;
  onToggleStructuralHub: () => void;
  structuralCutaway: boolean;
  onToggleStructuralCutaway: () => void;
  labelMode: LabelMode;
  onCycleLabelMode: () => void;
  studioBright: boolean;
  onToggleStudioTheme: () => void;
  riderPreview: boolean;
  onToggleRiderPreview: () => void;
  showFixtures: boolean;
  onToggleFixtures: () => void;
  showBespokeBag: boolean;
  onToggleBespokeBag: () => void;
  handlebarGallery: boolean;
  onToggleHandlebarGallery: () => void;
  shortcutsOpen: boolean;
  onToggleShortcuts: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onExportGLB: () => void;
}

const AXIS_OPTIONS: { id: DragAxisMode; label: string }[] = [
  { id: 'free', label: 'Free' },
  { id: 'x', label: 'X' },
  { id: 'y', label: 'Y' },
  { id: 'z', label: 'Z' },
];

const SHORTCUTS: Array<[string, string]> = [
  ['H', 'Hide / show UI'],
  ['L', 'Cycle labels'],
  ['R', 'Rider preview'],
  ['F', 'Alignment jigs'],
  ['D', '3D dimensions'],
  ['B', 'Bespoke bag'],
  ['M', 'Clamshell molds'],
  ['S', 'Frame shell'],
  ['G', '3×3 bar gallery'],
  ['1–4', 'Inspector tab'],
  ['?', 'Shortcut help'],
  ['Esc', 'Close menu'],
];

export function ControlDock({
  activeView,
  onSelectView,
  isWheelOnly = false,
  isNonElectric = false,
  supportsTwoSeater = false,
  supportsRimBattery = false,
  explodePercent,
  onExplodeChange,
  dragAxisMode,
  onDragAxisChange,
  collisionEnabled,
  onToggleCollision,
  hasAnyMovedPart,
  onResetAllMoved,
  twoSeaterMode,
  onSetTwoSeater,
  steerDeg,
  onSteerChange,
  compartments,
  compartmentsOpenPct,
  onCompartmentsOpenChange,
  onToggleCompartment,
  lightsOn,
  onToggleLights,
  isRoadLaserDemo = false,
  turnSignalMode = 'off',
  onChangeTurnSignalMode,
  driveActive,
  onToggleDrive,
  autoRotate,
  onToggleAutoRotate,
  wireframeMode,
  onToggleWireframe,
  structuralHubMode,
  onToggleStructuralHub,
  structuralCutaway,
  onToggleStructuralCutaway,
  labelMode,
  onCycleLabelMode,
  studioBright,
  onToggleStudioTheme,
  riderPreview,
  onToggleRiderPreview,
  showFixtures,
  onToggleFixtures,
  showBespokeBag,
  onToggleBespokeBag,
  handlebarGallery,
  onToggleHandlebarGallery,
  shortcutsOpen,
  onToggleShortcuts,
  collapsed,
  onToggleCollapsed,
  onExportGLB,
}: ControlDockProps) {
  const [openMenu, setOpenMenu] = useState<'none' | 'view' | 'bays' | 'more'>('none');
  const dockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (openMenu === 'none' && !shortcutsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu('none');
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openMenu, shortcutsOpen]);

  const activePresetLabel =
    CAMERA_PRESETS.find((p) => p.id === activeView)?.label ?? '3/4';
  const openBayCount = compartments.filter((c) => c.openRatio > 0.1).length;
  const anyBayOpen = openBayCount > 0 || compartmentsOpenPct > 0;
  const anyOverlayActive =
    riderPreview ||
    showFixtures ||
    showBespokeBag ||
    handlebarGallery ||
    twoSeaterMode ||
    steerDeg !== 0 ||
    (supportsRimBattery && structuralCutaway);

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
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[96vw] flex flex-col items-center pointer-events-auto"
    >
      {/* Keyboard Shortcut Legend Overlay (? shortcut) */}
      {shortcutsOpen && (
        <div
          role="dialog"
          aria-label="Keyboard Shortcuts"
          className="mb-2 w-[310px] sm:w-[340px] max-w-[92vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#12161f]/98 text-slate-900 dark:text-slate-100 shadow-2xl p-3 space-y-2 text-xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 text-orange-500" />
              <span>Keyboard Shortcuts</span>
            </span>
            <button
              type="button"
              onClick={onToggleShortcuts}
              className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            {SHORTCUTS.map(([key, label]) => (
              <div
                key={key}
                className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-white/[0.04]"
              >
                <span className="text-slate-600 dark:text-slate-300 truncate">{label}</span>
                <kbd className="font-mono font-bold px-1.5 py-0.5 rounded bg-slate-200 dark:bg-white/15 text-slate-800 dark:text-white shrink-0">
                  {key}
                </kbd>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW Popover: Unified 6 Camera Presets + Viewport Display Toggles */}
      {openMenu === 'view' && (
        <div
          role="dialog"
          aria-label="Camera Views & Display"
          className="mb-2 w-[304px] sm:w-[336px] max-w-[92vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#12161f]/98 text-slate-900 dark:text-slate-100 shadow-2xl p-3 space-y-2.5 text-xs"
        >
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Camera Angles
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectView(preset.id)}
                aria-pressed={activeView === preset.id}
                className={`py-1.5 px-2 rounded-xl text-[11px] font-semibold transition-colors ${
                  activeView === preset.id
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Display
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onCycleLabelMode}
                aria-pressed={labelMode !== 'off'}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                  labelMode !== 'off'
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>
                  {labelMode === 'off' ? 'Labels: Off' : labelMode === 'parts' ? 'Labels: Parts' : 'Labels: All'}
                </span>
              </button>

              <button
                type="button"
                onClick={onToggleAutoRotate}
                aria-pressed={autoRotate}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                  autoRotate
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>Auto-Orbit</span>
              </button>

              <button
                type="button"
                onClick={onToggleWireframe}
                aria-pressed={wireframeMode}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                  wireframeMode
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Grid className="w-3.5 h-3.5" />
                <span>Wireframe</span>
              </button>

              <button
                type="button"
                onClick={onToggleStudioTheme}
                aria-pressed={studioBright}
                className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200"
              >
                {studioBright ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                <span>{studioBright ? 'Dark Studio' : 'Bright Studio'}</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setOpenMenu('none');
              onToggleShortcuts();
            }}
            className="w-full py-1 px-2 rounded-lg text-[10px] font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/5 flex items-center justify-center gap-1.5"
          >
            <Keyboard className="w-3 h-3" />
            <span>Shortcuts: H · L · R · F · D · B · M · S · G · ?</span>
          </button>
        </div>
      )}

      {/* BAYS Popover */}
      {openMenu === 'bays' && compartments.length > 0 && (
        <div
          role="dialog"
          aria-label="Vehicle Bays and Articulations"
          className="mb-2 w-[310px] sm:w-[336px] max-w-[92vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#12161f]/98 text-slate-900 dark:text-slate-100 shadow-2xl p-3 space-y-2.5 text-xs"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Bays &amp; Folds ({compartments.length})
            </span>
            <button
              type="button"
              onClick={() => onCompartmentsOpenChange(anyBayOpen ? 0 : 100)}
              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                anyBayOpen
                  ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
              }`}
            >
              {anyBayOpen ? 'Close All' : 'Open All'}
            </button>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-y-auto custom-scroll">
            {compartments.map((c) => {
              const isOpen = c.openRatio > 0.5;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onToggleCompartment(c.id)}
                  aria-pressed={isOpen}
                  className={`w-full px-2.5 py-2 rounded-xl border text-left flex items-center justify-between gap-2 transition-colors ${
                    isOpen
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold truncate">{c.label}</div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                      {c.motionType === 'slide' ? 'Slide-out bay' : `Hinged · ${c.maxAngleDeg ?? 65}°`}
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
            <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-300 min-w-[30px] text-right">
              {compartmentsOpenPct}%
            </span>
          </div>
        </div>
      )}

      {/* MORE Popover: Scene Overlays, Model-Specific Setup & Quick Actions (ZERO drawer tab duplication!) */}
      {openMenu === 'more' && (
        <div
          role="dialog"
          aria-label="Overlays and Vehicle Setup"
          className="mb-2 w-[312px] sm:w-[344px] max-w-[92vw] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/98 dark:bg-[#12161f]/98 text-slate-900 dark:text-slate-100 shadow-2xl p-3 space-y-2.5 text-xs"
        >
          {!isWheelOnly && (
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Scene Overlays
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleRiderPreview}
                  aria-pressed={riderPreview}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                    riderPreview
                      ? 'bg-violet-500 text-white'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Rider (R)</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleFixtures}
                  aria-pressed={showFixtures}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                    showFixtures
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Fixtures (F)</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleBespokeBag}
                  aria-pressed={showBespokeBag}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                    showBespokeBag
                      ? 'bg-orange-500 text-white'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <Backpack className="w-3.5 h-3.5" />
                  <span>Bespoke Bag (B)</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleHandlebarGallery}
                  aria-pressed={handlebarGallery}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1.5 ${
                    handlebarGallery
                      ? 'bg-orange-500 text-white'
                      : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>3×3 Bars (G)</span>
                </button>
              </div>
            </div>
          )}

          {!isWheelOnly && (
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Vehicle Setup
              </span>

              {/* Steering Angle */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1 shrink-0">
                  <SlidersHorizontal className="w-3 h-3 text-orange-500" />
                  <span>Steer</span>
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
                  title="Reset steering to straight"
                  className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-white/10 min-w-[38px]"
                >
                  {steerDeg === 0 ? '0°' : steerDeg > 0 ? `${steerDeg}°L` : `${Math.abs(steerDeg)}°R`}
                </button>
              </div>

              {/* 1P / 2P only on convertible models */}
              {supportsTwoSeater && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-600 dark:text-slate-300">Seating</span>
                  <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/5 p-0.5 rounded-lg">
                    <button
                      type="button"
                      onClick={() => onSetTwoSeater(false)}
                      aria-pressed={!twoSeaterMode}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-semibold ${
                        !twoSeaterMode ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      1P Solo
                    </button>
                    <button
                      type="button"
                      onClick={() => onSetTwoSeater(true)}
                      aria-pressed={twoSeaterMode}
                      className={`px-2.5 py-1 rounded-md text-[10px] font-semibold flex items-center gap-1 ${
                        twoSeaterMode ? 'bg-orange-500 text-white' : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <Users className="w-3 h-3" />
                      <span>2P Double</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Rim-Battery + coupled Cutaway (only on electric models that carry structural rim-battery) */}
              {!isNonElectric && supportsRimBattery && (
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleStructuralHub}
                    aria-pressed={structuralHubMode}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 ${
                      structuralHubMode
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <BatteryCharging className="w-3.5 h-3.5" />
                    <span>Rim-Battery</span>
                  </button>
                  <button
                    type="button"
                    onClick={onToggleStructuralCutaway}
                    disabled={!structuralHubMode}
                    aria-pressed={structuralCutaway}
                    title={structuralHubMode ? 'Slice open rim-wall battery cells' : 'Enable Rim-Battery first'}
                    className={`px-2 py-1.5 rounded-xl text-[11px] font-semibold flex items-center justify-center gap-1 disabled:opacity-40 ${
                      structuralCutaway && structuralHubMode
                        ? 'bg-sky-500 text-slate-950'
                        : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>Cutaway</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Quick Actions */}
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={onExportGLB}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export GLB</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu('none');
                onToggleCollapsed();
              }}
              className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center gap-1.5"
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Hide UI (H)</span>
            </button>
          </div>
        </div>
      )}

      {/* Contextual Explode Micro-Strip (floats right above dock when explodePercent > 0!) */}
      {explodePercent > 0 && openMenu === 'none' && !shortcutsOpen && (
        <div
          role="region"
          aria-label="Exploded View Drag Controls"
          className="mb-1.5 px-2.5 py-1 rounded-full border border-orange-500/35 bg-white/95 dark:bg-[#12161f]/95 text-slate-800 dark:text-slate-100 shadow-lg flex items-center gap-1.5 text-[10px] backdrop-blur-md"
        >
          <Move className="w-3 h-3 text-orange-500 shrink-0" />
          <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-slate-100 dark:bg-white/10">
            {AXIS_OPTIONS.map((ax) => (
              <button
                key={ax.id}
                type="button"
                onClick={() => onDragAxisChange(ax.id)}
                aria-pressed={dragAxisMode === ax.id}
                className={`px-1.5 py-0.5 rounded-full font-semibold transition-colors ${
                  dragAxisMode === ax.id
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {ax.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onToggleCollision}
            aria-pressed={collisionEnabled}
            className={`px-2 py-0.5 rounded-full font-semibold flex items-center gap-1 ${
              collisionEnabled
                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                : 'bg-slate-200 dark:bg-white/10 text-slate-500'
            }`}
          >
            <ShieldCheck className="w-3 h-3" />
            <span>{collisionEnabled ? 'Collision' : 'Free'}</span>
          </button>
          {hasAnyMovedPart && (
            <button
              type="button"
              onClick={onResetAllMoved}
              className="px-2 py-0.5 rounded-full font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center gap-1"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset</span>
            </button>
          )}
        </div>
      )}

      {/* Simplified Primary Bottom Control Dock — 6 Clear Controls + Collapse Chevron */}
      <div
        role="toolbar"
        aria-label="3D Viewport Controls"
        className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-2xl px-1.5 sm:px-2 py-1.5 flex items-center gap-1 sm:gap-1.5 overflow-x-auto max-w-[96vw] custom-scroll backdrop-blur-md"
      >
        {/* 1. View ▾ */}
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'view' ? 'none' : 'view'))}
          aria-expanded={openMenu === 'view'}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
            openMenu === 'view'
              ? 'bg-orange-500 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-white/5 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/10'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>{activePresetLabel}</span>
          <ChevronDown className="w-3 h-3 opacity-70" />
        </button>

        {/* 2. Drive */}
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

        {/* 3. Lights (+ compact Road Bike Laser Turn-Signal micro-toggle when active) */}
        <button
          type="button"
          onClick={onToggleLights}
          aria-pressed={lightsOn}
          title={
            isRoadLaserDemo
              ? 'Toggle USB-C LED & 3-ft red laser safety lane'
              : 'Toggle headlights & taillights'
          }
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
            lightsOn
              ? 'bg-amber-500 text-slate-950'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
          }`}
        >
          <Lightbulb className="w-3.5 h-3.5" />
          <span>Lights</span>
        </button>

        {isRoadLaserDemo && lightsOn && onChangeTurnSignalMode && (
          <div
            role="group"
            aria-label="Road bike laser turn signals"
            className="flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 dark:bg-white/10 border border-amber-500/35 shrink-0"
          >
            {(
              [
                { id: 'left', symbol: '◀', label: 'Left turn signal' },
                { id: 'hazard', symbol: '⚠', label: 'Hazard signals' },
                { id: 'right', symbol: '▶', label: 'Right turn signal' },
              ] as const
            ).map((sig) => {
              const active = turnSignalMode === sig.id;
              return (
                <button
                  key={sig.id}
                  type="button"
                  aria-label={sig.label}
                  aria-pressed={active}
                  title={sig.label}
                  onClick={() => onChangeTurnSignalMode(active ? 'off' : sig.id)}
                  className={`w-6 h-6 rounded-lg text-[10px] font-bold flex items-center justify-center transition-colors ${
                    active
                      ? sig.id === 'hazard'
                        ? 'bg-red-500 text-white shadow-sm'
                        : 'bg-amber-500 text-slate-950 shadow-sm'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/15'
                  }`}
                >
                  {sig.symbol}
                </button>
              );
            })}
          </div>
        )}

        {/* 4. Bays (auto-hidden when vehicle has 0 articulated bays!) */}
        {compartments.length > 0 && (
          <button
            type="button"
            onClick={() => setOpenMenu((m) => (m === 'bays' ? 'none' : 'bays'))}
            aria-expanded={openMenu === 'bays'}
            aria-pressed={anyBayOpen}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              openMenu === 'bays' || anyBayOpen
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
            }`}
          >
            <FoldVertical className="w-3.5 h-3.5" />
            <span>Bays</span>
            <span
              className={`font-mono text-[10px] px-1 rounded ${
                openMenu === 'bays' || anyBayOpen
                  ? 'bg-slate-950/20 text-slate-950'
                  : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {openBayCount > 0 ? `${openBayCount}/${compartments.length}` : compartments.length}
            </span>
          </button>
        )}

        {/* 5. Explode Inline Slider */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-100 dark:bg-white/5 shrink-0">
          <Layers className="w-3.5 h-3.5 text-orange-500 shrink-0" />
          <input
            type="range"
            aria-label="Exploded view percentage"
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

        {/* 6. More ▾ */}
        <button
          type="button"
          onClick={() => setOpenMenu((m) => (m === 'more' ? 'none' : 'more'))}
          aria-expanded={openMenu === 'more'}
          className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
            openMenu === 'more'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
              : anyOverlayActive
                ? 'bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-500/40'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
          }`}
        >
          <MoreHorizontal className="w-3.5 h-3.5" />
          <span>More</span>
        </button>

        {/* Collapse Chevron */}
        <button
          type="button"
          onClick={onToggleCollapsed}
          title="Collapse Controls (H)"
          aria-label="Collapse Controls"
          className="p-1.5 rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 shrink-0"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
