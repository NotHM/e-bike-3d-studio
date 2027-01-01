import {
  AlertTriangle,
  Backpack,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Download,
  GitCompare,
  Lock,
  Package,
  Palette,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  User,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  BIKE_FRAME_SPECS,
  computeFrameMetrics,
  DEFAULT_PAINT_CONFIG,
  diffFrameMetrics,
  PAINT_SHOP_PRESETS,
  type PaintFinishId,
  type PaintShopConfig,
} from '../logic/frameGeometry';
import {
  BB_SHELL_LABELS,
  DROPOUT_SHELL_LABELS,
  FRAME_SHELL_PRESETS,
  FRAME_SHELL_PRESET_ORDER,
  getRecommendedShellForModel,
  HEADTUBE_SHELL_LABELS,
  SHELL_MATERIAL_FINISHES,
  type FrameShellPresetId,
  type ShellMaterialFinishId,
} from '../logic/frameShellPresets';
import {
  HANDLEBAR_CATALOG,
  HANDLEBAR_TYPE_ORDER,
  type HandlebarStyleId,
} from '../logic/handlebarCatalog';
import {
  ARCHITECTURE_META,
  computeMinimalistBomSummary,
  type VehicleBuildArchitecture,
} from '../logic/minimalistBom';
import {
  DEFAULT_FIT_ADJUSTMENTS,
  evaluateRiderFit,
  RIDER_PRESETS,
  type FitAdjustments,
  type RiderMeasurements,
  type RiderPresetId,
} from '../logic/riderErgonomics';
import type { MoldViewMode } from '../three/moldTooling';
import type { BikeModelId, ShellThicknessMode } from '../types/studio';

export type FrameStudioTab = 'geometry' | 'rider' | 'cutlist' | 'paint' | 'shells' | 'molds';

interface FrameStudioDrawerProps {
  modelId: BikeModelId;
  isOpen: boolean;
  onToggleOpen: () => void;
  activeTab: FrameStudioTab;
  onChangeTab: (tab: FrameStudioTab) => void;
  riderPreview: boolean;
  onToggleRiderPreview: () => void;
  riderMeasurements: RiderMeasurements;
  onChangeRiderMeasurements: (next: RiderMeasurements) => void;
  fitAdjustments: FitAdjustments;
  onChangeFitAdjustments: (next: FitAdjustments) => void;
  showFixtures: boolean;
  onToggleFixtures: () => void;
  showBespokeBag: boolean;
  onToggleBespokeBag: () => void;
  paintConfig: PaintShopConfig;
  onChangePaintConfig: (next: PaintShopConfig) => void;
  moldViewMode: MoldViewMode;
  onChangeMoldViewMode: (mode: MoldViewMode) => void;
  moldSplitPercent: number;
  onChangeMoldSplitPercent: (pct: number) => void;
  moldTileSeams: boolean;
  onToggleMoldTileSeams: () => void;
  buildArchitecture: VehicleBuildArchitecture;
  onChangeBuildArchitecture: (arch: VehicleBuildArchitecture) => void;
  onExportMoldHalfSTL: (half: 'left' | 'right') => void;
  frameShellPreset: FrameShellPresetId;
  onChangeFrameShellPreset: (preset: FrameShellPresetId) => void;
  frameShellFinish: ShellMaterialFinishId;
  onChangeFrameShellFinish: (finish: ShellMaterialFinishId) => void;
  frameShellSplitPercent: number;
  onChangeFrameShellSplitPercent: (pct: number) => void;
  frameShellShowHardware: boolean;
  onToggleFrameShellShowHardware: () => void;
  frameShellShowForks: boolean;
  onToggleFrameShellShowForks: () => void;
  frameShellThickness: ShellThicknessMode;
  onChangeFrameShellThickness: (mode: ShellThicknessMode) => void;
  onExportFrameShellSTL: (part: 'left' | 'right' | 'fork' | 'hardware') => void;
  handlebarStyle: HandlebarStyleId;
  onChangeHandlebarStyle: (style: HandlebarStyleId) => void;
  handlebarWidthMm: number | null;
  onChangeHandlebarWidthMm: (widthMm: number) => void;
  handlebarGallery: boolean;
  onToggleHandlebarGallery: () => void;
  onExportHandlebarSTL: () => void;
  hideTrigger?: boolean;
}

const FINISH_OPTIONS: { id: PaintFinishId; label: string }[] = [
  { id: 'matte', label: 'Matte' },
  { id: 'satin', label: 'Satin' },
  { id: 'gloss', label: 'Gloss' },
  { id: 'metallic', label: 'Metallic' },
];

export function FrameStudioDrawer({
  modelId,
  isOpen,
  onToggleOpen,
  activeTab,
  onChangeTab,
  riderPreview,
  onToggleRiderPreview,
  riderMeasurements,
  onChangeRiderMeasurements,
  fitAdjustments,
  onChangeFitAdjustments,
  showFixtures,
  onToggleFixtures,
  showBespokeBag,
  onToggleBespokeBag,
  paintConfig,
  onChangePaintConfig,
  moldViewMode,
  onChangeMoldViewMode,
  moldSplitPercent,
  onChangeMoldSplitPercent,
  moldTileSeams,
  onToggleMoldTileSeams,
  buildArchitecture,
  onChangeBuildArchitecture,
  onExportMoldHalfSTL,
  frameShellPreset,
  onChangeFrameShellPreset,
  frameShellFinish,
  onChangeFrameShellFinish,
  frameShellSplitPercent,
  onChangeFrameShellSplitPercent,
  frameShellShowHardware,
  onToggleFrameShellShowHardware,
  frameShellShowForks,
  onToggleFrameShellShowForks,
  frameShellThickness,
  onChangeFrameShellThickness,
  onExportFrameShellSTL,
  handlebarStyle,
  onChangeHandlebarStyle,
  handlebarWidthMm,
  onChangeHandlebarWidthMm,
  handlebarGallery,
  onToggleHandlebarGallery,
  onExportHandlebarSTL,
  hideTrigger = false,
}: FrameStudioDrawerProps) {
  const [compareOpen, setCompareOpen] = useState(false);

  const isWheelOnly = modelId === 'wheel_00';
  const bikeId = isWheelOnly ? 'cruiser_02' : modelId;
  const spec = BIKE_FRAME_SPECS[bikeId];

  const baselineMetrics = useMemo(
    () => computeFrameMetrics(bikeId, DEFAULT_FIT_ADJUSTMENTS),
    [bikeId]
  );
  const currentMetrics = useMemo(
    () => computeFrameMetrics(bikeId, fitAdjustments),
    [bikeId, fitAdjustments]
  );
  const revisionDiffs = useMemo(
    () => diffFrameMetrics(baselineMetrics, currentMetrics),
    [baselineMetrics, currentMetrics]
  );
  const fitEval = useMemo(
    () => evaluateRiderFit(spec.ergo, riderMeasurements, fitAdjustments),
    [spec, riderMeasurements, fitAdjustments]
  );
  const bomSummary = useMemo(
    () => computeMinimalistBomSummary(buildArchitecture),
    [buildArchitecture]
  );

  const hasFitEdits =
    fitAdjustments.seatHeightMm !== 0 ||
    fitAdjustments.barReachMm !== 0 ||
    fitAdjustments.barRiseMm !== 0 ||
    fitAdjustments.barWidthMm !== 0;

  if (isWheelOnly) return null;

  return (
    <div className="fixed top-16 right-[160px] sm:right-[168px] z-20 flex flex-col items-end pointer-events-none">
      {!hideTrigger && (
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          className={`pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border shadow-lg mb-2 whitespace-nowrap transition-colors ${
            isOpen
              ? 'border-violet-500 bg-violet-500 text-white'
              : 'border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-white'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Geometry & Fit</span>
          <span
            className={`font-mono text-[10px] px-1.5 py-0.5 rounded-md ${
              isOpen
                ? 'bg-white/20 text-white'
                : fitEval.status === 'optimal'
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : fitEval.status === 'caution'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                    : 'bg-red-500/15 text-red-600 dark:text-red-400'
            }`}
          >
            {fitEval.fitScore}
          </span>
          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>
      )}

      {isOpen && (
        <aside
          aria-label="Frame Geometry and Rider Fit Studio"
          className="pointer-events-auto fixed top-[106px] right-3 sm:right-4 w-[calc(100vw-24px)] sm:w-[332px] max-h-[calc(100vh-190px)] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/96 dark:bg-[#11141b]/95 text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Panel Header */}
          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold tracking-tight text-slate-900 dark:text-white">
                Custom Frame & Fit Studio
              </h2>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {spec.displayName}
              </p>
            </div>
            {(hasFitEdits || paintConfig.presetId !== 'default') && (
              <button
                type="button"
                onClick={() => {
                  onChangeFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS });
                  onChangePaintConfig({ ...DEFAULT_PAINT_CONFIG });
                }}
                className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center gap-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* 6 Studio Mode Tabs (2 crisp rows of 3) */}
          <div className="grid grid-cols-3 gap-1 p-1.5 border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03]">
            {(
              [
                { id: 'geometry', label: 'Geometry', icon: SlidersHorizontal },
                { id: 'rider', label: 'Rider Fit', icon: User },
                { id: 'cutlist', label: 'Cut-List', icon: Ruler },
                { id: 'paint', label: 'Paint', icon: Palette },
                { id: 'shells', label: 'Shells', icon: Package },
                { id: 'molds', label: 'Molds', icon: Box },
              ] as const
            ).map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => onChangeTab(id)}
                aria-pressed={activeTab === id}
                className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 transition-colors ${
                  activeTab === id
                    ? 'bg-violet-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          {/* Scrollable Tab Content */}
          <div className="p-3.5 overflow-y-auto custom-scroll space-y-3.5 text-xs">
            {activeTab === 'geometry' && (
              <>
                {/* Compare Revisions Collapsible */}
                <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setCompareOpen((v) => !v)}
                    className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-semibold text-violet-600 dark:text-violet-300 hover:bg-slate-100 dark:hover:bg-white/5"
                  >
                    <span className="flex items-center gap-1.5">
                      <GitCompare className="w-3.5 h-3.5" />
                      <span>Compare revisions</span>
                    </span>
                    <span className="flex items-center gap-1 font-mono text-[10px]">
                      {revisionDiffs.length > 0 ? `${revisionDiffs.length} changed` : 'Baseline'}
                      <ChevronRight
                        className={`w-3.5 h-3.5 transition-transform ${compareOpen ? 'rotate-90' : ''}`}
                      />
                    </span>
                  </button>
                  {compareOpen && (
                    <div className="px-3 pb-2.5 pt-1 border-t border-slate-200 dark:border-white/10 space-y-1 text-[11px]">
                      {revisionDiffs.length === 0 ? (
                        <p className="text-slate-500 dark:text-slate-400">
                          Move any fit slider below to diff against factory geometry.
                        </p>
                      ) : (
                        revisionDiffs.map((d) => (
                          <div key={d.key} className="flex items-center justify-between font-mono">
                            <span className="text-slate-600 dark:text-slate-300">{d.label}</span>
                            <span>
                              <span className="text-slate-400">{d.baseline}</span>
                              <span className="mx-1 text-slate-500">→</span>
                              <span className="text-slate-900 dark:text-white font-semibold">
                                {d.current} {d.unit}
                              </span>
                              <span
                                className={`ml-1.5 ${
                                  d.delta > 0 ? 'text-emerald-500' : 'text-amber-500'
                                }`}
                              >
                                ({d.delta > 0 ? '+' : ''}
                                {d.delta})
                              </span>
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Live Parametric Cockpit & Saddle Tuning Sliders */}
                <div className="space-y-2.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Live Ergonomic Tuning
                  </div>

                  {(
                    [
                      {
                        key: 'seatHeightMm',
                        label: 'Seat height offset',
                        min: -60,
                        max: 80,
                        actual: currentMetrics.seatHeightMm,
                      },
                      {
                        key: 'barReachMm',
                        label: 'Handlebar reach',
                        min: -80,
                        max: 80,
                        actual: currentMetrics.reachMm,
                      },
                      {
                        key: 'barRiseMm',
                        label: 'Handlebar stack / rise',
                        min: -60,
                        max: 100,
                        actual: currentMetrics.stackMm,
                      },
                      {
                        key: 'barWidthMm',
                        label: 'Integrated bar width',
                        min: -100,
                        max: 100,
                        actual: currentMetrics.barWidthMm,
                      },
                    ] as const
                  ).map(({ key, label, min, max, actual }) => (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-700 dark:text-slate-200">{label}</span>
                        <span className="font-mono text-[11px] font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
                          {actual} mm
                          {fitAdjustments[key] !== 0 && (
                            <span className="ml-1 text-[10px] text-slate-400">
                              ({fitAdjustments[key] > 0 ? '+' : ''}
                              {fitAdjustments[key]})
                            </span>
                          )}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        step={5}
                        value={fitAdjustments[key]}
                        onChange={(e) =>
                          onChangeFitAdjustments({
                            ...fitAdjustments,
                            [key]: Number(e.target.value),
                          })
                        }
                        className="w-full accent-violet-500 cursor-pointer"
                      />
                    </div>
                  ))}
                </div>

                {/* 9-Type Handlebar Studio Swapper & 3x3 Pedestal Gallery */}
                <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      9 Handlebar Types
                    </span>
                    <button
                      type="button"
                      onClick={onToggleHandlebarGallery}
                      aria-pressed={handlebarGallery}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                        handlebarGallery
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      3×3 Bar Gallery: {handlebarGallery ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => onChangeHandlebarStyle('stock')}
                      aria-pressed={handlebarStyle === 'stock'}
                      className={`col-span-2 py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                        handlebarStyle === 'stock'
                          ? 'border-slate-500 bg-slate-800 text-white dark:bg-white dark:text-slate-950'
                          : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Stock Model Handlebar
                    </button>
                    {HANDLEBAR_TYPE_ORDER.map((styleId) => {
                      const bar = HANDLEBAR_CATALOG[styleId];
                      const active = handlebarStyle === styleId;
                      return (
                        <button
                          key={styleId}
                          type="button"
                          onClick={() => onChangeHandlebarStyle(styleId)}
                          aria-pressed={active}
                          className={`py-1.5 px-2 rounded-lg text-left border transition-colors ${
                            active
                              ? 'border-orange-500 bg-orange-500 text-white shadow-sm'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-800 dark:text-slate-100 hover:border-orange-500/50'
                          }`}
                        >
                          <div className="text-[11px] font-semibold leading-tight truncate">
                            {bar.shortLabel}
                          </div>
                          <div
                            className={`text-[9px] font-mono ${
                              active ? 'text-white/85' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {bar.defaultWidthMm}mm · {bar.riseMm > 0 ? `+${bar.riseMm}r` : `${bar.dropMm}d`}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {handlebarStyle !== 'stock' && (() => {
                    const bar = HANDLEBAR_CATALOG[handlebarStyle];
                    const activeW = handlebarWidthMm ?? bar.defaultWidthMm;
                    return (
                      <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/30 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {bar.name}
                          </span>
                          <span className="font-mono text-[10px] text-orange-600 dark:text-orange-300">
                            {bar.weightGrams} g · Ø{bar.clampDiameterMm}mm
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                          {bar.description}
                        </p>
                        <div>
                          <div className="flex justify-between text-[11px]">
                            <span>Bar Width</span>
                            <span className="font-mono font-bold text-orange-600 dark:text-orange-300">
                              {activeW} mm
                            </span>
                          </div>
                          <input
                            type="range"
                            min={bar.minWidthMm}
                            max={bar.maxWidthMm}
                            step={10}
                            value={activeW}
                            onChange={(e) => onChangeHandlebarWidthMm(Number(e.target.value))}
                            className="w-full accent-orange-500 cursor-pointer"
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-center font-mono text-[10px]">
                          <div className="p-1 rounded bg-white/60 dark:bg-white/5">
                            <div className="font-bold">{bar.riseMm}mm</div>
                            <div className="text-[9px] font-sans text-slate-500">Rise</div>
                          </div>
                          <div className="p-1 rounded bg-white/60 dark:bg-white/5">
                            <div className="font-bold">{bar.reachMm}mm</div>
                            <div className="text-[9px] font-sans text-slate-500">Reach</div>
                          </div>
                          <div className="p-1 rounded bg-white/60 dark:bg-white/5">
                            <div className="font-bold">{bar.dropMm}mm</div>
                            <div className="text-[9px] font-sans text-slate-500">Drop</div>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={onExportHandlebarSTL}
                          className="w-full py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center justify-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>Export {bar.shortLabel} STL</span>
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* Live Computed Frame Geometry Spec Grid */}
                <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Frame Geometry Readout
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
                    {[
                      ['Wheelbase', `${currentMetrics.wheelbaseMm} mm`],
                      ['Reach', `${currentMetrics.reachMm} mm`],
                      ['Stack', `${currentMetrics.stackMm} mm`],
                      ['Head angle', `${currentMetrics.headTubeAngleDeg}°`],
                      ['Head tube', `${currentMetrics.headTubeLengthMm} mm`],
                      ['Seat angle', `${currentMetrics.seatTubeAngleDeg}°`],
                      ['BB height', `${currentMetrics.bbHeightMm} mm`],
                      ['Chainstay', `${currentMetrics.chainstayMm} mm`],
                      ['Trail', `${currentMetrics.trailMm} mm`],
                      ['Standover', `${currentMetrics.standoverMm} mm`],
                      ['Ground clear', `${currentMetrics.groundClearanceMm} mm`],
                      currentMetrics.frontTrackMm
                        ? ['Front track', `${currentMetrics.frontTrackMm} mm`]
                        : ['Bar width', `${currentMetrics.barWidthMm} mm`],
                    ].map(([k, v]) => (
                      <div
                        key={k}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5 flex items-center justify-between"
                      >
                        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-sans">
                          {k}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                          {v}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Fixture Toggle */}
                <button
                  type="button"
                  onClick={onToggleFixtures}
                  aria-pressed={showFixtures}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
                    showFixtures
                      ? 'border-amber-500 bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>{showFixtures ? 'Hide Frame Alignment Fixtures' : 'See Frame Alignment Fixtures'}</span>
                </button>
              </>
            )}

            {activeTab === 'rider' && (
              <>
                <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/30">
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <span>3D Rider Preview</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold uppercase">
                        IK Live
                      </span>
                    </div>
                    <p className="text-[10px] text-slate-600 dark:text-slate-300">
                      Tracks pedaling cranks & live handlebar steering
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onToggleRiderPreview}
                    aria-pressed={riderPreview}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      riderPreview
                        ? 'bg-violet-500 text-white'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {riderPreview ? 'Active' : 'Show'}
                  </button>
                </div>

                {/* Rider Presets */}
                <div className="grid grid-cols-3 gap-1">
                  {(['small', 'average', 'tall'] as RiderPresetId[]).map((pid) => {
                    const p = RIDER_PRESETS[pid];
                    const active =
                      riderMeasurements.heightCm === p.measurements.heightCm &&
                      riderMeasurements.inseamCm === p.measurements.inseamCm;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onChangeRiderMeasurements({ ...p.measurements })}
                        className={`py-1.5 px-2 rounded-lg text-[10px] font-semibold border transition-colors ${
                          active
                            ? 'border-violet-500 bg-violet-500 text-white'
                            : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                {/* Anthropometric Sliders */}
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px]">
                      <span>Rider Height</span>
                      <span className="font-mono font-semibold text-violet-600 dark:text-violet-300">
                        {riderMeasurements.heightCm} cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={150}
                      max={200}
                      step={1}
                      value={riderMeasurements.heightCm}
                      onChange={(e) => {
                        const h = Number(e.target.value);
                        onChangeRiderMeasurements({
                          ...riderMeasurements,
                          heightCm: h,
                          inseamCm: Math.round(h * 0.468),
                        });
                      }}
                      className="w-full accent-violet-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px]">
                      <span>Cycling Inseam</span>
                      <span className="font-mono font-semibold text-violet-600 dark:text-violet-300">
                        {riderMeasurements.inseamCm} cm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={68}
                      max={96}
                      step={1}
                      value={riderMeasurements.inseamCm}
                      onChange={(e) =>
                        onChangeRiderMeasurements({
                          ...riderMeasurements,
                          inseamCm: Number(e.target.value),
                        })
                      }
                      className="w-full accent-violet-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Live Biomechanical Fit Evaluation Card */}
                <div
                  className={`p-3 rounded-xl border space-y-2 ${
                    fitEval.status === 'optimal'
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : fitEval.status === 'caution'
                        ? 'border-amber-500/40 bg-amber-500/10'
                        : 'border-red-500/50 bg-red-500/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs flex items-center gap-1.5">
                      {fitEval.status === 'optimal' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <AlertTriangle
                          className={`w-4 h-4 ${
                            fitEval.status === 'issue' ? 'text-red-500' : 'text-amber-500'
                          }`}
                        />
                      )}
                      <span>Ergonomic Fit Score</span>
                    </span>
                    <span className="font-mono font-bold text-sm tabular-nums">
                      {fitEval.fitScore} / 100
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                    <div>Torso lean: <strong>{fitEval.torsoLeanDeg}°</strong></div>
                    <div>Elbow bend: <strong>{fitEval.elbowAngleDeg}°</strong></div>
                    <div>Arm reach: <strong>{Math.round(fitEval.armReachRatio * 100)}%</strong></div>
                    <div>Leg ext: <strong>{Math.round(fitEval.legMaxReachRatio * 100)}%</strong></div>
                    <div>Knee ROM: <strong>{fitEval.kneeMinAngleDeg}°–{fitEval.kneeMaxAngleDeg}°</strong></div>
                    <div>Knee-bar: <strong>{fitEval.kneeToBarClearanceMm} mm</strong></div>
                  </div>

                  {fitEval.issues.length > 0 ? (
                    <div className="pt-1.5 border-t border-black/10 dark:border-white/10 space-y-1.5">
                      {fitEval.issues.map((iss) => (
                        <div key={iss.code} className="text-[11px] leading-snug">
                          <span
                            className={`font-bold uppercase text-[9px] mr-1.5 px-1 py-0.5 rounded ${
                              iss.severity === 'critical'
                                ? 'bg-red-500 text-white'
                                : 'bg-amber-500 text-slate-950'
                            }`}
                          >
                            {iss.severity}
                          </span>
                          <span>{iss.message}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                      Zero reach, knee-clearance, or posture issues for this rider profile.
                    </p>
                  )}
                </div>
              </>
            )}

            {activeTab === 'cutlist' && (
              <>
                <div className="flex items-center justify-between">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Tube Centerline Lengths
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">
                    {currentMetrics.tubes.length} members
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {currentMetrics.tubes.map((t) => (
                    <div
                      key={t.id}
                      className="p-2 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/5"
                    >
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 leading-tight">
                        {t.label}
                        {t.pair ? ' (each)' : ''}
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-1">
                        <span className="font-mono text-xs font-bold text-violet-600 dark:text-violet-300 tabular-nums">
                          {t.lengthMm.toFixed(1)} mm
                        </span>
                        {t.odMm && (
                          <span className="font-mono text-[9px] text-slate-400">Ø{t.odMm}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {activeTab === 'paint' && (
              <>
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Paint Shop Presets
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PAINT_SHOP_PRESETS.map((preset) => {
                      const active = paintConfig.presetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => onChangePaintConfig({ ...preset.config })}
                          className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-colors ${
                            active
                              ? 'border-violet-500 bg-violet-500/15'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] hover:bg-slate-100 dark:hover:bg-white/[0.07]'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-white/30 shrink-0"
                            style={{
                              background: `linear-gradient(135deg, ${preset.config.frameHex} 55%, ${preset.config.accentHex} 55%)`,
                            }}
                          />
                          <span className="text-[11px] font-semibold truncate">{preset.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Custom Finish & Swatches
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {FINISH_OPTIONS.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          onChangePaintConfig({
                            ...paintConfig,
                            presetId: 'custom',
                            finish: f.id,
                          })
                        }
                        className={`py-1 px-1.5 rounded-lg text-[10px] font-semibold border ${
                          paintConfig.finish === f.id
                            ? 'border-violet-500 bg-violet-500 text-white'
                            : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {(
                      [
                        { key: 'frameHex', label: 'Frame' },
                        { key: 'accentHex', label: 'Accent' },
                        { key: 'saddleHex', label: 'Saddle' },
                      ] as const
                    ).map(({ key, label }) => (
                      <label
                        key={key}
                        className="flex flex-col items-center gap-1 p-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] cursor-pointer"
                      >
                        <input
                          type="color"
                          value={paintConfig[key]}
                          onChange={(e) =>
                            onChangePaintConfig({
                              ...paintConfig,
                              presetId: 'custom',
                              [key]: e.target.value,
                            })
                          }
                          className="w-full h-6 rounded cursor-pointer bg-transparent"
                        />
                        <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300">
                          {label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Bespoke Frame Bag Card */}
                <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Bespoke Frame Bag
                    </span>
                    <span className="font-mono text-xs font-bold text-orange-500">
                      {currentMetrics.bespokeBagLiters} L
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 space-y-2">
                    <div className="text-[11px] font-semibold">{spec.bespokeBag.label}</div>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      Custom-cut waterproof ripstop pack fitted to this frame cavity ({Math.round(spec.bespokeBag.widthM * 1000)} mm wide, {spec.bespokeBag.strapAnchors.length} strap anchors).
                    </p>
                    <button
                      type="button"
                      onClick={onToggleBespokeBag}
                      aria-pressed={showBespokeBag}
                      className={`w-full py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                        showBespokeBag
                          ? 'bg-orange-500 text-white'
                          : 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-white/20'
                      }`}
                    >
                      <Backpack className="w-3.5 h-3.5" />
                      <span>{showBespokeBag ? 'Remove Bespoke Bag' : 'Fit Bespoke Bag'}</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {activeTab === 'shells' && (() => {
              const recommended = getRecommendedShellForModel(bikeId);
              const activeSpec =
                frameShellPreset !== 'off' ? FRAME_SHELL_PRESETS[frameShellPreset] : null;
              return (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Pre-Made Framebuilding Shells
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeFrameShellPreset(recommended)}
                      className="px-2 py-1 rounded-lg text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 flex items-center gap-1"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Match Bike</span>
                    </button>
                  </div>

                  {/* Off + 6 Pre-Made Shell Preset Buttons */}
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => onChangeFrameShellPreset('off')}
                      aria-pressed={frameShellPreset === 'off'}
                      className={`col-span-2 py-1.5 px-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                        frameShellPreset === 'off'
                          ? 'border-slate-500 bg-slate-800 text-white dark:bg-white dark:text-slate-950'
                          : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      Off (Hide Pre-Made Shells)
                    </button>
                    {FRAME_SHELL_PRESET_ORDER.map((presetId) => {
                      const item = FRAME_SHELL_PRESETS[presetId];
                      const isSelected = frameShellPreset === presetId;
                      const isRec = presetId === recommended;
                      return (
                        <button
                          key={presetId}
                          type="button"
                          onClick={() => onChangeFrameShellPreset(presetId)}
                          aria-pressed={isSelected}
                          className={`p-2 rounded-xl text-left border transition-colors ${
                            isSelected
                              ? 'border-emerald-500 bg-emerald-500 text-slate-950 shadow-sm'
                              : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.04] text-slate-800 dark:text-slate-100 hover:border-emerald-500/50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[11px] font-bold leading-tight">
                              {item.shortLabel}
                            </span>
                            {isRec && (
                              <span
                                className={`text-[9px] font-mono px-1 py-0.2 rounded ${
                                  isSelected
                                    ? 'bg-slate-950/20 text-slate-950'
                                    : 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                }`}
                              >
                                FIT
                              </span>
                            )}
                          </div>
                          <div
                            className={`text-[9px] font-mono mt-0.5 ${
                              isSelected ? 'text-slate-900/80' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {item.wallThicknessMm}mm · {item.estimatedMassKg}kg
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {activeSpec && (
                    <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2.5">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          {activeSpec.name}
                        </div>
                        <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 mt-0.5">
                          {activeSpec.sharedWithSummary}
                        </div>
                        <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                          {activeSpec.tagline}
                        </p>
                      </div>

                      {activeSpec.category === 'monocoque_clamshell' && (
                        <>
                          {/* Thickness Profile (Thick E-Bike vs Slim) & Fork Shroud Shells */}
                          <div className="grid grid-cols-2 gap-1.5">
                            <div className="flex items-center p-0.5 rounded-lg bg-white/70 dark:bg-black/25 border border-slate-200 dark:border-white/10">
                              {(['thick', 'slim'] as const).map((tm) => (
                                <button
                                  key={tm}
                                  type="button"
                                  onClick={() => onChangeFrameShellThickness(tm)}
                                  aria-pressed={frameShellThickness === tm}
                                  className={`flex-1 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                                    frameShellThickness === tm
                                      ? 'bg-emerald-500 text-slate-950'
                                      : 'text-slate-600 dark:text-slate-300'
                                  }`}
                                >
                                  {tm === 'thick' ? 'Thick E-Bike' : 'Slim'}
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={onToggleFrameShellShowForks}
                              aria-pressed={frameShellShowForks}
                              className={`py-1 px-2 rounded-lg text-[10px] font-semibold border transition-colors ${
                                frameShellShowForks
                                  ? 'border-sky-500/60 bg-sky-500/20 text-sky-800 dark:text-sky-200'
                                  : 'border-slate-200 dark:border-white/10 text-slate-500'
                              }`}
                            >
                              Fork Shells: {frameShellShowForks ? 'ON' : 'OFF'}
                            </button>
                          </div>

                          <div>
                            <div className="flex justify-between text-[11px]">
                              <span>Clamshell Bond Split</span>
                              <span className="font-mono font-bold text-emerald-600 dark:text-emerald-300">
                                {frameShellSplitPercent}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={1}
                              value={frameShellSplitPercent}
                              onChange={(e) =>
                                onChangeFrameShellSplitPercent(Number(e.target.value))
                              }
                              className="w-full accent-emerald-500 cursor-pointer"
                            />
                          </div>

                          <div className="space-y-1">
                            <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                              Shell Material Finish
                            </div>
                            <div className="grid grid-cols-4 gap-1">
                              {(
                                Object.keys(SHELL_MATERIAL_FINISHES) as ShellMaterialFinishId[]
                              ).map((fid) => (
                                <button
                                  key={fid}
                                  type="button"
                                  onClick={() => onChangeFrameShellFinish(fid)}
                                  aria-pressed={frameShellFinish === fid}
                                  className={`py-1 px-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                                    frameShellFinish === fid
                                      ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                                      : 'border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 text-slate-700 dark:text-slate-200'
                                  }`}
                                >
                                  {SHELL_MATERIAL_FINISHES[fid].label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={onToggleFrameShellShowHardware}
                            aria-pressed={frameShellShowHardware}
                            className={`w-full py-1.5 px-2 rounded-lg text-[10px] font-semibold border transition-colors ${
                              frameShellShowHardware
                                ? 'border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                                : 'border-slate-200 dark:border-white/10 text-slate-500'
                            }`}
                          >
                            Drop-In Alloy Hardware Shells: {frameShellShowHardware ? 'ON' : 'OFF'}
                          </button>
                        </>
                      )}

                      {/* Drop-in Hardware & Fork Shell Spec Readout */}
                      <div className="grid grid-cols-2 gap-1.5 text-[10px] p-2 rounded-lg bg-white/70 dark:bg-black/25 border border-slate-200/70 dark:border-white/10">
                        <div className="col-span-2 pb-1 border-b border-slate-200/70 dark:border-white/10">
                          <div className="text-[9px] text-slate-500 dark:text-slate-400">
                            Matching Fork / Front Shell
                          </div>
                          <div className="font-semibold text-sky-700 dark:text-sky-300">
                            {activeSpec.forkShell.label} ({activeSpec.forkShell.shroudChordMm} mm chord)
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400">
                            Headtube Shell
                          </div>
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            {HEADTUBE_SHELL_LABELS[activeSpec.hardwareShells.headtube]}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400">
                            BB / Spine Shell
                          </div>
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            {BB_SHELL_LABELS[activeSpec.hardwareShells.bbOrSpine]}
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400">
                            Seat Cluster
                          </div>
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            {activeSpec.hardwareShells.seatClusterOdMm} mm + Pinch
                          </div>
                        </div>
                        <div>
                          <div className="text-[9px] text-slate-500 dark:text-slate-400">
                            Dropout Shell
                          </div>
                          <div className="font-semibold text-slate-800 dark:text-slate-100">
                            {DROPOUT_SHELL_LABELS[activeSpec.hardwareShells.dropout]}
                          </div>
                        </div>
                      </div>

                      {/* Key engineering specs + Highlights */}
                      <div className="grid grid-cols-3 gap-1 text-center font-mono text-[10px]">
                        <div className="p-1 rounded bg-white/60 dark:bg-white/5">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {activeSpec.bondlineMm}mm
                          </div>
                          <div className="text-[9px] font-sans text-slate-500">Bondline</div>
                        </div>
                        <div className="p-1 rounded bg-white/60 dark:bg-white/5">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {activeSpec.estimatedMassKg}kg
                          </div>
                          <div className="text-[9px] font-sans text-slate-500">Est. Mass</div>
                        </div>
                        <div className="p-1 rounded bg-white/60 dark:bg-white/5">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {activeSpec.fdmTilesPerHalf} tiles
                          </div>
                          <div className="text-[9px] font-sans text-slate-500">220mm FDM</div>
                        </div>
                      </div>

                      <ul className="space-y-1 text-[10px] text-slate-600 dark:text-slate-300">
                        {activeSpec.highlights.map((h) => (
                          <li key={h} className="flex items-start gap-1.5">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>

                      {/* Browser STL Export Buttons (Frame L/R + Fork + HW) */}
                      <div className="grid grid-cols-4 gap-1 pt-1">
                        {activeSpec.category === 'monocoque_clamshell' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onExportFrameShellSTL('left')}
                              className="py-1.5 px-1 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center justify-center gap-0.5"
                            >
                              <Download className="w-3 h-3" />
                              <span>L</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onExportFrameShellSTL('right')}
                              className="py-1.5 px-1 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center justify-center gap-0.5"
                            >
                              <Download className="w-3 h-3" />
                              <span>R</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onExportFrameShellSTL('fork')}
                              className="py-1.5 px-1 rounded-lg text-[10px] font-semibold bg-sky-500/20 text-sky-800 dark:text-sky-200 hover:bg-sky-500/30 flex items-center justify-center gap-0.5"
                            >
                              <Download className="w-3 h-3" />
                              <span>Fork</span>
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onExportFrameShellSTL('hardware')}
                          className={`${
                            activeSpec.category === 'hardware_kit' ? 'col-span-4' : ''
                          } py-1.5 px-1 rounded-lg text-[10px] font-semibold bg-amber-500/20 text-amber-800 dark:text-amber-200 hover:bg-amber-500/30 flex items-center justify-center gap-0.5`}
                        >
                          <Download className="w-3 h-3" />
                          <span>HW</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {activeTab === 'molds' && (
              <>
                {/* 3D Clamshell Mold Tooling Controls */}
                <div className="space-y-2">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    3D Frame & Fork Clamshell Molds
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'off', label: 'Off' },
                        { id: 'frame', label: 'Frame' },
                        { id: 'fork', label: 'Fork' },
                        { id: 'both', label: 'Both' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onChangeMoldViewMode(m.id)}
                        aria-pressed={moldViewMode === m.id}
                        className={`py-1.5 px-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                          moldViewMode === m.id
                            ? 'border-sky-500 bg-sky-500 text-slate-950'
                            : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {moldViewMode !== 'off' && (
                    <div className="p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-2">
                      <div>
                        <div className="flex justify-between text-[11px]">
                          <span>Demold Clamshell Split</span>
                          <span className="font-mono font-bold text-sky-600 dark:text-sky-300">
                            {moldSplitPercent}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={1}
                          value={moldSplitPercent}
                          onChange={(e) => onChangeMoldSplitPercent(Number(e.target.value))}
                          className="w-full accent-sky-500 cursor-pointer"
                        />
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={onToggleMoldTileSeams}
                          aria-pressed={moldTileSeams}
                          className={`flex-1 py-1 px-2 rounded-lg text-[10px] font-semibold border ${
                            moldTileSeams
                              ? 'border-sky-500/60 bg-sky-500/20 text-sky-700 dark:text-sky-200'
                              : 'border-slate-200 dark:border-white/10 text-slate-500'
                          }`}
                        >
                          220mm FDM Tiles: {moldTileSeams ? 'ON' : 'OFF'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportMoldHalfSTL('left')}
                          className="py-1 px-2 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>L STL</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onExportMoldHalfSTL('right')}
                          className="py-1 px-2 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          <span>R STL</span>
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                        Cyan = O-ring vacuum groove · Orange = inflatable silicone bladder · Brass/Steel = co-bonded alloy mandrels (IS42/52 headtube, dropouts, post-mount caliper{ARCHITECTURE_META[buildArchitecture].withBbMandrel ? ', BSA 68mm BB' : ', 6061-T6 ESC chill-plate'}).
                      </p>
                    </div>
                  )}
                </div>

                {/* 8-Subsystem Minimalist Zero-Loss BOM Reducer */}
                <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      8-Subsystem BOM Reduction
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      -{bomSummary.reductionPct}% parts
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        'minimalist_direct_drive',
                        'legal_pedal_ebike',
                        'full_emoto',
                      ] as VehicleBuildArchitecture[]
                    ).map((arch) => (
                      <button
                        key={arch}
                        type="button"
                        onClick={() => onChangeBuildArchitecture(arch)}
                        aria-pressed={buildArchitecture === arch}
                        className={`py-1.5 px-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                          buildArchitecture === arch
                            ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                            : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {ARCHITECTURE_META[arch].shortLabel}
                      </button>
                    ))}
                  </div>

                  <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">
                    {ARCHITECTURE_META[buildArchitecture].subtitle}
                  </p>

                  <div className="grid grid-cols-3 gap-1.5 text-center font-mono">
                    <div className="p-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30">
                      <div className="text-xs font-bold text-emerald-600 dark:text-emerald-300">
                        {bomSummary.eliminatedParts}
                      </div>
                      <div className="text-[9px] font-sans text-slate-500 dark:text-slate-400">
                        Eliminated
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30">
                      <div className="text-xs font-bold text-sky-600 dark:text-sky-300">
                        {bomSummary.moldedInFeatures}
                      </div>
                      <div className="text-[9px] font-sans text-slate-500 dark:text-slate-400">
                        Molded-In
                      </div>
                    </div>
                    <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10">
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        {bomSummary.coreRequiredParts}
                      </div>
                      <div className="text-[9px] font-sans text-slate-500 dark:text-slate-400">
                        Core Kept
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5 max-h-52 overflow-y-auto custom-scroll pr-1">
                    {bomSummary.items.map((item) => (
                      <div
                        key={item.id}
                        className="p-2 rounded-lg bg-slate-50 dark:bg-white/[0.03] border border-slate-200/70 dark:border-white/5 space-y-0.5"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <span className="text-[10px] font-semibold text-slate-800 dark:text-slate-100 leading-tight flex items-center gap-1">
                            {item.safetyOrLegalLock && (
                              <Lock className="w-2.5 h-2.5 text-amber-500 shrink-0" />
                            )}
                            <span>{item.name}</span>
                          </span>
                          <span
                            className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              item.activeDisposition === 'eliminated'
                                ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                                : item.activeDisposition === 'molded_in'
                                  ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                                  : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {item.activeDisposition === 'eliminated'
                              ? 'CUT'
                              : item.activeDisposition === 'molded_in'
                                ? 'MOLD'
                                : 'CORE'}
                          </span>
                        </div>
                        <p className="text-[9px] text-slate-500 dark:text-slate-400 leading-snug">
                          {item.rationale}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </aside>
      )}
    </div>
  );
}
