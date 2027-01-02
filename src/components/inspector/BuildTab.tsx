import {
  Activity,
  Backpack,
  Box,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  Lock,
  Palette,
  RotateCcw,
  Ruler,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Wrench,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getGeneratedQaReport } from '../../data/generatedQaReports';
import {
  extractStructuralStrainHotspots,
} from '../../logic/engineeringAnalysis';
import {
  BIKE_FRAME_SPECS,
  computeFrameMetrics,
  DEFAULT_PAINT_CONFIG,
  PAINT_SHOP_PRESETS,
  type PaintFinishId,
  type PaintShopConfig,
} from '../../logic/frameGeometry';
import {
  FRAME_SHELL_PRESETS,
  type FrameShellPresetId,
} from '../../logic/frameShellPresets';
import type { HandlebarStyleId } from '../../logic/handlebarCatalog';
import {
  ARCHITECTURE_META,
  computeMinimalistBomSummary,
  type VehicleBuildArchitecture,
} from '../../logic/minimalistBom';
import {
  getRecumbentMoldSummary,
  MOLD_MATERIAL_TIER_SPECS,
  RECUMBENT_AERO_SHELL_SPEC,
} from '../../logic/recumbentPlatformSpecs';
import type { FitAdjustments } from '../../logic/riderErgonomics';
import type { MoldViewMode } from '../../three/moldTooling';
import type { RuntimeBudgetReport } from '../../three/lodAndBudget';
import type { TexelDensityStats } from '../../three/texelDensity';
import type {
  BikeModelId,
  FrameMaterialOverride,
  FrameStructuralReport,
  GeometricCollisionHotspot,
  MoldMaterialTier,
  RenderQualityTier,
  ShowcaseMode,
  StructuralLoadCase,
  VehicleMassReport,
  VisualEffectsConfig,
} from '../../types/studio';

export interface RuntimeQualitySnapshot {
  budget: RuntimeBudgetReport;
  texel: TexelDensityStats;
}

export type BuildSubTab = 'paint' | 'molds' | 'studio' | 'cutlist';

interface BuildTabProps {
  modelId: BikeModelId;
  activeShowcase: ShowcaseMode;
  twoSeaterMode: boolean;
  subTab: BuildSubTab;
  onChangeSubTab: (sub: BuildSubTab) => void;
  fitAdjustments: FitAdjustments;
  paintConfig: PaintShopConfig;
  onChangePaintConfig: (next: PaintShopConfig) => void;
  showBespokeBag: boolean;
  onToggleBespokeBag: () => void;
  moldViewMode: MoldViewMode;
  onChangeMoldViewMode: (mode: MoldViewMode) => void;
  moldMaterialTier: MoldMaterialTier;
  onChangeMoldMaterialTier: (tier: MoldMaterialTier) => void;
  moldSplitPercent: number;
  onChangeMoldSplitPercent: (pct: number) => void;
  moldTileSeams: boolean;
  onToggleMoldTileSeams: () => void;
  buildArchitecture: VehicleBuildArchitecture;
  onChangeBuildArchitecture: (arch: VehicleBuildArchitecture) => void;
  frameShellPreset: FrameShellPresetId;
  handlebarStyle: HandlebarStyleId;
  visualEffects: VisualEffectsConfig;
  onChangeVisualEffects: (next: VisualEffectsConfig) => void;
  wasmReady: boolean;
  massReport: VehicleMassReport | null;
  structuralReport: FrameStructuralReport | null;
  collisionHotspots?: GeometricCollisionHotspot[];
  runtimeQuality?: RuntimeQualitySnapshot | null;
  onExportGLB: () => void;
  onExportMoldHalfSTL: (half: 'left' | 'right') => void;
  onExportFrameShellSTL: (part: 'left' | 'right' | 'fork' | 'hardware') => void;
  onExportHandlebarSTL: () => void;
  onExportEditablePaths: (format: 'skeleton_dxf' | 'crease_dxf' | 'paths_json' | 'rib_gcode') => void;
  onExportMaker2d: (format: 'dxf' | 'svg', kerfMm: number, cncBitDiaMm: number) => void;
  onResetAllBuild: () => void;
}

const FINISH_OPTIONS: { id: PaintFinishId; label: string }[] = [
  { id: 'matte', label: 'Matte' },
  { id: 'satin', label: 'Satin' },
  { id: 'gloss', label: 'Gloss' },
  { id: 'metallic', label: 'Metallic' },
];

const MOLD_TIER_ORDER: MoldMaterialTier[] = [
  'petg_t1',
  'pa12cf_t2',
  'cfrp_splash_t3',
  'billet_7075_t4',
];

const QUALITY_TIERS: { id: RenderQualityTier; label: string }[] = [
  { id: 'performance', label: 'Performance' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'ultra', label: 'Ultra' },
];

const LOAD_CASES: { id: StructuralLoadCase; label: string }[] = [
  { id: 'iso_vertical', label: 'ISO 4210' },
  { id: 'bump_25g', label: '2.5g Bump' },
  { id: 'brake_10g', label: '1.0g Brake' },
  { id: 'motor_torque', label: 'Peak Torque' },
];

export function BuildTab({
  modelId,
  activeShowcase,
  twoSeaterMode,
  subTab,
  onChangeSubTab,
  fitAdjustments,
  paintConfig,
  onChangePaintConfig,
  showBespokeBag,
  onToggleBespokeBag,
  moldViewMode,
  onChangeMoldViewMode,
  moldMaterialTier,
  onChangeMoldMaterialTier,
  moldSplitPercent,
  onChangeMoldSplitPercent,
  moldTileSeams,
  onToggleMoldTileSeams,
  buildArchitecture,
  onChangeBuildArchitecture,
  frameShellPreset,
  handlebarStyle,
  visualEffects,
  onChangeVisualEffects,
  wasmReady,
  massReport,
  structuralReport,
  collisionHotspots = [],
  runtimeQuality = null,
  onExportGLB,
  onExportMoldHalfSTL,
  onExportFrameShellSTL,
  onExportHandlebarSTL,
  onExportEditablePaths,
  onExportMaker2d,
  onResetAllBuild,
}: BuildTabProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [qaExpanded, setQaExpanded] = useState(false);
  const [makerKerfMm, setMakerKerfMm] = useState(0.15);
  const [makerBitDiaMm, setMakerBitDiaMm] = useState(3.175);

  const activeQaKey = activeShowcase === 'hubless_wheel' ? 'hubless_wheel' : modelId;
  const qa = useMemo(() => getGeneratedQaReport(activeQaKey), [activeQaKey]);

  const isWheelOnly = modelId === 'wheel_00' || activeShowcase === 'hubless_wheel';
  const bikeId = modelId === 'wheel_00' ? 'cruiser_02' : modelId;
  const spec = BIKE_FRAME_SPECS[bikeId];
  const isRecumbentPlatform =
    !isWheelOnly && (modelId === 'rtrike_08' || modelId === 'model_y_14');

  const currentMetrics = useMemo(
    () => computeFrameMetrics(bikeId, fitAdjustments),
    [bikeId, fitAdjustments]
  );
  const bomSummary = useMemo(
    () => computeMinimalistBomSummary(buildArchitecture),
    [buildArchitecture]
  );
  const recumbentSummary = useMemo(() => {
    if (!isRecumbentPlatform) return null;
    return getRecumbentMoldSummary(
      modelId as 'rtrike_08' | 'model_y_14',
      twoSeaterMode,
      moldMaterialTier
    );
  }, [isRecumbentPlatform, modelId, twoSeaterMode, moldMaterialTier]);

  const activeTierSpec = MOLD_MATERIAL_TIER_SPECS[moldMaterialTier];
  const activeShellSpec =
    frameShellPreset !== 'off' ? FRAME_SHELL_PRESETS[frameShellPreset] : null;

  return (
    <div className="space-y-3 text-xs">
      {/* 4 Crisp Single-Line Sub-Pills inside Build */}
      <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200/80 dark:border-white/10">
        {(
          [
            { id: 'paint', label: 'Paint', icon: Palette },
            { id: 'molds', label: 'Molds', icon: Box },
            { id: 'studio', label: 'Studio', icon: SlidersHorizontal },
            { id: 'cutlist', label: 'Export', icon: Ruler },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onChangeSubTab(id)}
            aria-pressed={subTab === id}
            className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
              subTab === id
                ? 'bg-violet-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-white/10'
            }`}
          >
            <Icon className="w-3 h-3 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Sub-Tab 1: Paint Shop & Bespoke Gear */}
      {subTab === 'paint' && (
        <div className="space-y-3">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Paint Shop Presets
              </span>
              {paintConfig.presetId !== 'default' && (
                <button
                  type="button"
                  onClick={() => onChangePaintConfig({ ...DEFAULT_PAINT_CONFIG })}
                  className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center gap-1"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  <span>Reset Paint</span>
                </button>
              )}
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

            {/* Compact Zebra Class-A Surface Check chip */}
            <button
              type="button"
              aria-pressed={visualEffects.zebraCurvature}
              onClick={() =>
                onChangeVisualEffects({
                  ...visualEffects,
                  zebraCurvature: !visualEffects.zebraCurvature,
                })
              }
              className={`w-full py-1.5 px-2.5 rounded-lg text-[10px] font-semibold border transition-colors flex items-center justify-between gap-2 ${
                visualEffects.zebraCurvature
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400'
              }`}
            >
              <span>Zebra Class-A Surface Check</span>
              <span
                className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold ${
                  visualEffects.zebraCurvature
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-200/70 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                }`}
              >
                {visualEffects.zebraCurvature ? 'G2/G3 ON' : 'OFF'}
              </span>
            </button>
          </div>

          <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Custom Finish &amp; Swatches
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

          {!isWheelOnly && (
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bespoke Frame Bag
                </span>
                <span className="font-mono text-xs font-bold text-orange-500">
                  {currentMetrics.bespokeBagLiters} L
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-100/90 dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 space-y-2">
                <div className="text-[11px] font-semibold">{spec.bespokeBag.label}</div>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Waterproof ripstop pack fitted to this frame cavity ({Math.round(spec.bespokeBag.widthM * 1000)} mm wide, {spec.bespokeBag.strapAnchors.length} strap anchors).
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
          )}
        </div>
      )}

      {/* Sub-Tab 2: Clamshell Molds, 4-Tier Material Selector, Wheel Molds & 8-Subsystem BOM Reducer */}
      {subTab === 'molds' && (
        <div className="space-y-3">
          {/* 4-Tier Mold Material Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                4-Tier Mold Material
              </span>
              <span className="font-mono text-[10px] text-sky-600 dark:text-sky-300">
                {activeTierSpec.cureTempLimitC}°C · {activeTierSpec.pullLifeRange}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {MOLD_TIER_ORDER.map((tierId) => {
                const t = MOLD_MATERIAL_TIER_SPECS[tierId];
                const active = moldMaterialTier === tierId;
                return (
                  <button
                    key={tierId}
                    type="button"
                    onClick={() => onChangeMoldMaterialTier(tierId)}
                    aria-pressed={active}
                    title={`${t.name} — ${t.recommendedProcess}`}
                    className={`py-1.5 px-1 rounded-lg text-[9px] font-bold border transition-colors truncate ${
                      active
                        ? 'border-sky-500 bg-sky-500 text-slate-950 shadow-sm'
                        : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-sky-500/40'
                    }`}
                  >
                    {t.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-[9px] text-slate-500 dark:text-slate-400 leading-snug">
              <strong>{activeTierSpec.name}:</strong> {activeTierSpec.recommendedProcess} · {activeTierSpec.prepSummary}
            </p>
          </div>

          {/* Wheel Mold Callout vs Vehicle Clamshell Molds */}
          {isWheelOnly ? (
            <div className="p-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1">
                  <Wrench className="w-3.5 h-3.5" />
                  <span>
                    {activeShowcase === 'hubless_wheel'
                      ? 'Hubless Moto Wheel Mold Suite'
                      : 'Structural Wheel 00 Mold Suite'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onChangeMoldViewMode(moldViewMode === 'off' ? 'both' : 'off')}
                  aria-pressed={moldViewMode !== 'off'}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                    moldViewMode !== 'off'
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {moldViewMode !== 'off' ? 'Hide Mold' : 'Show Mold'}
                </button>
              </div>
              <p className="text-[10px] text-slate-600 dark:text-slate-300 leading-snug">
                {activeShowcase === 'hubless_wheel'
                  ? 'OpenSCAD wheel_mold.scad :: eb_hubless_wheel_molds() — A356 48-fin stator die, 3-sector 200 mm outer rim mold, and Ø436/Ø438 mm exact 1.00 mm airgap potting fixture.'
                  : 'OpenSCAD wheel_mold.scad :: eb_wheel00_rim_mold() & eb_wheel00_spider_mold() — 6-sector collapsible bead-hook ring, cheek dies, annular bladder, and 6-spoke busbar die.'}
              </p>
              {moldViewMode !== 'off' && (
                <div>
                  <div className="flex justify-between text-[10px]">
                    <span>Demold Split</span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-300">
                      {moldSplitPercent}%
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="Wheel mold split percent"
                    min={0}
                    max={100}
                    step={1}
                    value={moldSplitPercent}
                    onChange={(e) => onChangeMoldSplitPercent(Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                  />
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-white/10">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                3D Frame &amp; Fork Clamshell Molds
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
                      aria-label="Demold clamshell split percent"
                      min={0}
                      max={100}
                      step={1}
                      value={moldSplitPercent}
                      onChange={(e) => onChangeMoldSplitPercent(Number(e.target.value))}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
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
                      220mm Dovetail Tiles: {moldTileSeams ? 'ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportMoldHalfSTL('left')}
                      className="py-1 px-2 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center gap-0.5"
                    >
                      <Download className="w-3 h-3" />
                      <span>L</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportMoldHalfSTL('right')}
                      className="py-1 px-2 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center gap-0.5"
                    >
                      <Download className="w-3 h-3" />
                      <span>R</span>
                    </button>
                  </div>
                  <p className="text-[9px] text-slate-600 dark:text-slate-300 leading-snug">
                    58 mm 5-zone flange: flash land · amber moat · cyan inboard O-ring · outboard M8 bolts/dowels · vac-bag skirt. {ARCHITECTURE_META[buildArchitecture].withBbMandrel ? 'BSA 68mm BB mandrel.' : '6061-T6 ESC chill-plate.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Shared 1P/2P Recumbent ↔ Model Y Mold & Shell Reuse Summary */}
          {recumbentSummary && (
            <div className="p-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                  Shared 1P/2P · Recumbent ↔ Model Y
                </span>
                <span className="font-mono text-[10px] font-bold text-emerald-700 dark:text-emerald-200">
                  {recumbentSummary.sharedDieCount} shared dies
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 font-mono text-[9px] text-center">
                <div className="p-1 rounded bg-white/70 dark:bg-black/25">
                  <div className="font-bold">{recumbentSummary.wheelbaseMm}mm</div>
                  <div className="font-sans text-slate-500">WB ({twoSeaterMode ? '2P' : '1P'})</div>
                </div>
                <div className="p-1 rounded bg-white/70 dark:bg-black/25">
                  <div className="font-bold">+{recumbentSummary.stretchMm}mm</div>
                  <div className="font-sans text-slate-500">2P Insert</div>
                </div>
                <div className="p-1 rounded bg-white/70 dark:bg-black/25">
                  <div className="font-bold">{recumbentSummary.totalFdmTilesBothHalves}</div>
                  <div className="font-sans text-slate-500">FDM Tiles</div>
                </div>
              </div>
              <div className="text-[9px] text-slate-600 dark:text-slate-300 leading-snug">
                Wall schedule: <strong>{RECUMBENT_AERO_SHELL_SPEC.wallZonesMm.jointMm}mm</strong> joint ·{' '}
                <strong>{RECUMBENT_AERO_SHELL_SPEC.wallZonesMm.tubeMm}mm</strong> tube ·{' '}
                <strong>{RECUMBENT_AERO_SHELL_SPEC.wallZonesMm.fairingMm}mm</strong> fairing skin ·{' '}
                {RECUMBENT_AERO_SHELL_SPEC.galvanicIsolation.alloyScarfAngleDeg}° alloy scarf +{' '}
                {RECUMBENT_AERO_SHELL_SPEC.galvanicIsolation.eGlassVeilThicknessMm}mm E-glass veil.
              </div>
            </div>
          )}

          {/* Graduated 3-Zone Wall Schedule & Protection Specs for Active Shell Preset */}
          {activeShellSpec && (
            <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] space-y-1.5 text-[9px]">
              <div className="flex items-center justify-between">
                <span className="font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300">
                  {activeShellSpec.shortLabel} · 3-Zone Wall Schedule
                </span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-300">
                  {activeShellSpec.wallZonesMm.jointMm}/{activeShellSpec.wallZonesMm.tubeMm}/{activeShellSpec.wallZonesMm.fairingMm} mm
                </span>
              </div>
              <div className="text-slate-500 dark:text-slate-400 leading-snug">
                <strong>Veil:</strong> {activeShellSpec.galvanicIsolationVeil}
                <br />
                <strong>Tunnels:</strong> {activeShellSpec.internalCableTunnels}
                <br />
                <strong>Seal:</strong> {activeShellSpec.batterySealSpec}
                <br />
                <strong>Cooling:</strong> {activeShellSpec.coolingVentSpec}
              </div>
            </div>
          )}

          {/* 8-Subsystem Minimalist BOM Reducer */}
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold border transition-colors ${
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

            <div className="space-y-1.5">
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
        </div>
      )}

      {/* Sub-Tab 3: Studio Rendering & Live Rust/WASM Physics + FEA */}
      {subTab === 'studio' && (
        <div className="space-y-3">
          {/* Rust/WASM Engine Status */}
          <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03]">
            <span className="text-[10px] font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-500" />
              <span>Physics &amp; Mesh Kernel</span>
            </span>
            <span
              className={`px-1.5 py-0.5 rounded-md font-mono text-[9px] font-bold uppercase ${
                wasmReady
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                  : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {wasmReady ? 'RUST WASM ACTIVE' : 'TS FALLBACK'}
            </span>
          </div>

          {/* Graphics Tier Selector */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Studio Graphics Tier
            </span>
            <div className="grid grid-cols-3 gap-1">
              {QUALITY_TIERS.map(({ id, label }) => {
                const active = visualEffects.quality === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (id === 'performance') {
                        onChangeVisualEffects({
                          ...visualEffects,
                          quality: 'performance',
                          reflections: false,
                          bloom: false,
                          volumetricLight: false,
                        });
                      } else if (id === 'balanced') {
                        onChangeVisualEffects({
                          ...visualEffects,
                          quality: 'balanced',
                          reflections: true,
                          bloom: true,
                          volumetricLight: true,
                        });
                      } else {
                        onChangeVisualEffects({
                          ...visualEffects,
                          quality: 'ultra',
                          reflections: true,
                          bloom: true,
                          volumetricLight: true,
                        });
                      }
                    }}
                    className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                      active
                        ? 'border-sky-500 bg-sky-500 text-slate-950 shadow-sm'
                        : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-sky-500/40'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-0.5">
              {(
                [
                  { key: 'reflections', label: 'Planar Reflections' },
                  { key: 'bloom', label: 'Selective Bloom' },
                  { key: 'volumetricLight', label: 'Volumetric Light' },
                  { key: 'enrichedMeshes', label: 'Enriched CAD' },
                ] as const
              ).map(({ key, label }) => {
                const enabled = visualEffects[key];
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={enabled}
                    onClick={() =>
                      onChangeVisualEffects({
                        ...visualEffects,
                        [key]: !enabled,
                      })
                    }
                    className={`py-1.5 px-2 rounded-lg text-[10px] font-semibold border transition-colors text-center ${
                      enabled
                        ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Compact Zebra Class-A Surface Check chip */}
            <button
              type="button"
              aria-pressed={visualEffects.zebraCurvature}
              onClick={() =>
                onChangeVisualEffects({
                  ...visualEffects,
                  zebraCurvature: !visualEffects.zebraCurvature,
                })
              }
              className={`w-full py-1.5 px-2.5 rounded-lg text-[10px] font-semibold border transition-colors flex items-center justify-between gap-2 ${
                visualEffects.zebraCurvature
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200'
                  : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-slate-500 dark:text-slate-400'
              }`}
            >
              <span>Zebra Class-A Surface Check</span>
              <span
                className={`px-1.5 py-0.2 rounded font-mono text-[9px] font-bold ${
                  visualEffects.zebraCurvature
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-slate-200/70 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                }`}
              >
                {visualEffects.zebraCurvature ? 'G2/G3 ON' : 'OFF'}
              </span>
            </button>
          </div>

          {/* 3D Center of Gravity & Real Weights Card */}
          <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300 flex items-center gap-1">
                <Scale className="w-3.5 h-3.5 text-amber-500" />
                <span>3D CoG &amp; Weights</span>
              </span>
              <button
                type="button"
                aria-pressed={visualEffects.showCogOverlay}
                onClick={() =>
                  onChangeVisualEffects({
                    ...visualEffects,
                    showCogOverlay: !visualEffects.showCogOverlay,
                  })
                }
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-colors ${
                  visualEffects.showCogOverlay
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                {visualEffects.showCogOverlay ? 'Overlay ON' : 'Show CoG'}
              </button>
            </div>

            {massReport ? (
              <>
                <div className="flex items-baseline justify-between font-mono">
                  <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                    {massReport.totalMassKg.toFixed(1)} kg
                  </span>
                  <span className="text-[9px] text-slate-500 dark:text-slate-400">
                    CoG ({Math.round(massReport.cogWorld[0] * 1000)},{' '}
                    {Math.round(massReport.cogWorld[1] * 1000)},{' '}
                    {Math.round(massReport.cogWorld[2] * 1000)}) mm
                  </span>
                </div>

                {/* Static F/R Weight Split Bar */}
                <div className="space-y-1">
                  <div className="h-2 rounded-full overflow-hidden flex bg-slate-200 dark:bg-white/10">
                    <div
                      className="bg-sky-500 h-full"
                      style={{ width: `${Math.max(0, Math.min(100, massReport.frontWeightPct))}%` }}
                    />
                    <div
                      className="bg-orange-500 h-full"
                      style={{ width: `${Math.max(0, Math.min(100, massReport.rearWeightPct))}%` }}
                    />
                  </div>
                  <div className="flex justify-between font-mono text-[9px] text-slate-500 dark:text-slate-400">
                    <span>{massReport.frontWeightPct.toFixed(0)}% F</span>
                    <span>{massReport.rearWeightPct.toFixed(0)}% R</span>
                  </div>
                </div>

                {massReport.parts.length > 0 && (
                  <div className="pt-1 border-t border-slate-200/70 dark:border-white/10 space-y-1">
                    <div className="text-[9px] font-bold uppercase text-slate-400">
                      Top Heaviest Parts
                    </div>
                    {[...massReport.parts]
                      .sort((a, b) => b.massKg - a.massKg)
                      .slice(0, 5)
                      .map((p) => (
                        <div
                          key={p.partId}
                          className="flex items-center justify-between gap-2 text-[10px]"
                        >
                          <span className="truncate text-slate-600 dark:text-slate-300">
                            {p.label}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 dark:text-white shrink-0 tabular-nums">
                            {p.massKg.toFixed(2)} kg
                          </span>
                        </div>
                      ))}
                  </div>
                )}
              </>
            ) : (
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                Computing vehicle mass properties…
              </p>
            )}
          </div>

          {/* 3D Frame Stress Heatmap (3D DSM FEA) Card — full bikes only */}
          {!isWheelOnly && (
            <div className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <Activity className="w-3.5 h-3.5 text-rose-500" />
                  <span>3D Frame Stress FEA</span>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-pressed={visualEffects.showStrainPop ?? true}
                    title="Toggle Red 4-arc cues for verified DSM material/load stress"
                    onClick={() =>
                      onChangeVisualEffects({
                        ...visualEffects,
                        showStrainPop: !(visualEffects.showStrainPop ?? true),
                      })
                    }
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-bold transition-colors ${
                      (visualEffects.showStrainPop ?? true)
                        ? 'bg-red-500/20 text-red-700 dark:text-red-300 border border-red-500/40'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Red
                  </button>
                  <button
                    type="button"
                    aria-pressed={visualEffects.showCollisionPop ?? true}
                    title="Toggle Yellow 4-arc cues for verified tire/spoke/clearance collisions"
                    onClick={() =>
                      onChangeVisualEffects({
                        ...visualEffects,
                        showCollisionPop: !(visualEffects.showCollisionPop ?? true),
                      })
                    }
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-bold transition-colors ${
                      (visualEffects.showCollisionPop ?? true)
                        ? 'bg-amber-400/25 text-amber-800 dark:text-amber-300 border border-amber-400/50'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Yellow{collisionHotspots.length > 0 ? ` (${collisionHotspots.length})` : ''}
                  </button>
                  <button
                    type="button"
                    aria-pressed={visualEffects.showStressHeatmap}
                    onClick={() =>
                      onChangeVisualEffects({
                        ...visualEffects,
                        showStressHeatmap: !visualEffects.showStressHeatmap,
                      })
                    }
                    className={`px-2 py-0.5 rounded-md text-[9.5px] font-bold transition-colors ${
                      visualEffects.showStressHeatmap
                        ? 'bg-rose-500 text-white'
                        : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {visualEffects.showStressHeatmap ? 'FEA ON' : 'FEA'}
                  </button>
                </div>
              </div>

              {/* 4 Load-Case Pills */}
              <div className="grid grid-cols-2 gap-1">
                {LOAD_CASES.map((lc) => {
                  const active = visualEffects.loadCase === lc.id;
                  return (
                    <button
                      key={lc.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChangeVisualEffects({
                          ...visualEffects,
                          loadCase: lc.id,
                        })
                      }
                      className={`py-1 px-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                        active
                          ? 'border-rose-500 bg-rose-500/20 text-rose-700 dark:text-rose-200'
                          : 'border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/[0.03] text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {lc.label}
                    </button>
                  );
                })}
              </div>

              {/* Compact Rider Mass + Live Tube Wall / OD Tuning */}
              <div className="space-y-1.5">
                <div className="space-y-0.5">
                  <div className="flex justify-between text-[10px]">
                    <span className="text-slate-600 dark:text-slate-300">Rider Mass</span>
                    <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {visualEffects.riderMassKg} kg
                    </span>
                  </div>
                  <input
                    type="range"
                    aria-label="FEA rider mass in kilograms"
                    min={55}
                    max={120}
                    step={1}
                    value={visualEffects.riderMassKg}
                    onChange={(e) =>
                      onChangeVisualEffects({
                        ...visualEffects,
                        riderMassKg: Number(e.target.value),
                      })
                    }
                    className="w-full accent-rose-500 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[9.5px]">
                      <span className="text-slate-500 dark:text-slate-400">Tube Wall</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {(visualEffects.tubeWallScale ?? 1.0).toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Tube wall thickness scale"
                      min={0.55}
                      max={2.0}
                      step={0.05}
                      value={visualEffects.tubeWallScale ?? 1.0}
                      onChange={(e) =>
                        onChangeVisualEffects({
                          ...visualEffects,
                          tubeWallScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex justify-between text-[9.5px]">
                      <span className="text-slate-500 dark:text-slate-400">Tube OD</span>
                      <span className="font-mono font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                        {(visualEffects.tubeOdScale ?? 1.0).toFixed(2)}×
                      </span>
                    </div>
                    <input
                      type="range"
                      aria-label="Tube outer diameter scale"
                      min={0.75}
                      max={1.45}
                      step={0.05}
                      value={visualEffects.tubeOdScale ?? 1.0}
                      onChange={(e) =>
                        onChangeVisualEffects({
                          ...visualEffects,
                          tubeOdScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-rose-500 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      { id: 'auto', label: 'Auto' },
                      { id: 'steel_4130_crmo', label: '4130' },
                      { id: 'al_6061_t6', label: '6061' },
                      { id: 'cfrp_ud_t800', label: 'T800' },
                    ] as Array<{ id: FrameMaterialOverride; label: string }>
                  ).map((mat) => {
                    const active = (visualEffects.frameMaterialOverride ?? 'auto') === mat.id;
                    return (
                      <button
                        key={mat.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onChangeVisualEffects({
                            ...visualEffects,
                            frameMaterialOverride: mat.id,
                          })
                        }
                        className={`py-0.5 rounded text-[9.5px] font-semibold border transition-colors ${
                          active
                            ? 'border-rose-500 bg-rose-500/20 text-rose-700 dark:text-rose-200'
                            : 'border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {mat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {structuralReport ? (
                <div className="space-y-1.5 pt-1 border-t border-slate-200/70 dark:border-white/10">
                  <div className="grid grid-cols-3 gap-1 text-center font-mono">
                    <div className="p-1 rounded-lg bg-white/80 dark:bg-black/25">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white tabular-nums">
                        {structuralReport.peakVonMisesMpa.toFixed(0)}
                      </div>
                      <div className="text-[8.5px] font-sans text-slate-500">MPa Peak</div>
                    </div>
                    <div className="p-1 rounded-lg bg-white/80 dark:bg-black/25">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white tabular-nums">
                        {structuralReport.maxDeflectionMm.toFixed(2)}
                      </div>
                      <div className="text-[8.5px] font-sans text-slate-500">mm Defl</div>
                    </div>
                    <div className="p-1 rounded-lg bg-white/80 dark:bg-black/25">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-white tabular-nums">
                        {structuralReport.minFos.toFixed(2)}x
                      </div>
                      <div className="text-[8.5px] font-sans text-slate-500">Min FoS</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[9.5px]">
                    <span className="text-slate-500 dark:text-slate-400 truncate">
                      Critical: <strong className="font-mono text-slate-800 dark:text-slate-200">{structuralReport.criticalTubeId}</strong>
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${
                        structuralReport.iso4210Pass
                          ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {structuralReport.iso4210Pass ? 'ISO 4210 PASS' : 'ISO 4210 WARN'}
                    </span>
                  </div>
                  {typeof structuralReport.stwRatioNMmPerKg === 'number' &&
                    typeof structuralReport.estimatedFatigueCycles === 'number' && (
                      <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        StW {Math.round(structuralReport.stwRatioNMmPerKg)} N/mm/kg ·{' '}
                        {structuralReport.estimatedFatigueCycles >= 1e7
                          ? '>10⁷'
                          : `${(structuralReport.estimatedFatigueCycles / 1e6).toFixed(1)}M`}{' '}
                        cyc
                      </div>
                    )}
                  {(() => {
                    const activeHotspots = extractStructuralStrainHotspots(structuralReport, 1);
                    if (activeHotspots.length === 0) return null;
                    const hs = activeHotspots[0];
                    return (
                      <div className="px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/30 text-[9.5px] text-red-700 dark:text-red-300 leading-snug">
                        <strong className="font-semibold">{hs.label}</strong> ({hs.fos.toFixed(2)}× · {hs.vonMisesMpa.toFixed(0)} MPa): {hs.advice}
                      </div>
                    );
                  })()}
                  {collisionHotspots.length > 0 && (
                    <div className="px-2 py-1 rounded-lg bg-amber-400/15 border border-amber-400/45 text-[9.5px] text-amber-900 dark:text-amber-200 leading-snug space-y-0.5">
                      <div className="font-bold">
                        Collision ({collisionHotspots.length}): {collisionHotspots[0].partA} ↔ {collisionHotspots[0].partB}
                      </div>
                      <div className="font-mono text-[8.5px] opacity-90">
                        {collisionHotspots[0].measurement}
                      </div>
                      <div className="opacity-90">{collisionHotspots[0].advice}</div>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-[10px] text-slate-500 dark:text-slate-400">
                  Solving 3D space-frame DSM…
                </p>
              )}
            </div>
          )}

          {/* Single Collapsible Quality QA Pill (collapsed by default!) */}
          {qa && (
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] overflow-hidden">
              <button
                type="button"
                aria-expanded={qaExpanded}
                onClick={() => setQaExpanded((v) => !v)}
                className="w-full px-2.5 py-2 flex items-center justify-between gap-2 text-left hover:bg-slate-100/80 dark:hover:bg-white/[0.04] transition-colors"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-200 shrink-0">
                    Quality QA
                  </span>
                  <span className="text-[9px] font-mono text-slate-400 truncate">
                    {qa.bomRev}
                  </span>
                </span>
                <span className="flex items-center gap-1 shrink-0">
                  <span
                    className={`px-1.5 py-0.5 rounded-md font-mono text-[9px] font-bold ${
                      qa.overallGrade === 'A+' || qa.overallGrade === 'A'
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : qa.overallGrade === 'B'
                          ? 'bg-sky-500/20 text-sky-700 dark:text-sky-300'
                          : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    Grade {qa.overallGrade} · {qa.overallScore}/100
                  </span>
                  {qaExpanded ? (
                    <ChevronUp className="w-3 h-3 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  )}
                </span>
              </button>

              {qaExpanded && (
                <div className="px-2.5 pb-2.5 pt-1.5 border-t border-slate-200/70 dark:border-white/10 space-y-1.5 text-[9.5px] font-mono">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      CAD/Mfg ({qa.cad.score})
                    </span>
                    <span className="truncate text-slate-800 dark:text-slate-200">
                      Manifold {qa.cad.watertightParts}/{qa.cad.auditedParts || 1} · G2{' '}
                      {Math.round(qa.cad.g2SmoothPct)}% · Ra {qa.cad.targetRaUm}µm
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      Visual/RT ({qa.runtime.score})
                    </span>
                    <span className="truncate text-slate-800 dark:text-slate-200">
                      LOD {qa.runtime.lodNearM}/{qa.runtime.lodFarM}m · {qa.runtime.targetHeroPxPerM}
                      px/m ·{' '}
                      {runtimeQuality
                        ? `${runtimeQuality.budget.backgroundTriPct.toFixed(0)}% bg`
                        : '0 Z-fight'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="font-sans font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                      Bike Eng ({qa.bikeEng.score})
                    </span>
                    <span className="truncate text-slate-800 dark:text-slate-200">
                      {isWheelOnly
                        ? `ERD ${qa.bikeEng.rimErdMm}mm · Fit ${qa.bikeEng.iso286BearingFit} · Svc ${qa.bikeEng.serviceabilityScore}%`
                        : `StW ${Math.round(qa.bikeEng.stwRatioNMmPerKg)} · ${qa.bikeEng.verticalComplianceMmKn.toFixed(1)}mm/kN · ${
                            qa.bikeEng.fatigueCycles >= 1e7
                              ? '>10⁷'
                              : `${(qa.bikeEng.fatigueCycles / 1e6).toFixed(1)}M`
                          } cyc · Dish ${(qa.bikeEng.wheelDishRatio * 100).toFixed(0)}%`}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const json = JSON.stringify({ ...qa, liveRuntime: runtimeQuality }, null, 2);
                      const blob = new Blob([json], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${qa.modelId}_qa_${qa.bomRev}.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="w-full mt-1 py-1.5 px-2 rounded-lg font-sans text-[10px] font-semibold bg-slate-200/80 dark:bg-white/10 text-slate-800 dark:text-slate-100 hover:bg-slate-300 dark:hover:bg-white/20 flex items-center justify-center gap-1 transition-colors"
                  >
                    <Download className="w-3 h-3" />
                    <span>Export QA JSON</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Sub-Tab 4: Tube Cut-List & Batch Exports */}
      {subTab === 'cutlist' && (
        <div className="space-y-3">
          {!isWheelOnly && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Tube Centerline Lengths
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {currentMetrics.tubes.length} members
                </span>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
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
            </div>
          )}

          {/* Batch Exports */}
          <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              CAD &amp; Manufacturing Exports
            </div>

            <button
              type="button"
              onClick={onExportGLB}
              className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-orange-500 text-white hover:bg-orange-600 flex items-center justify-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Active Assembly (GLB)</span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={moldViewMode === 'off'}
                onClick={() => onExportMoldHalfSTL('left')}
                className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-40 flex items-center justify-center gap-1"
              >
                <Download className="w-3 h-3" />
                <span>Mold L (STL)</span>
              </button>
              <button
                type="button"
                disabled={moldViewMode === 'off'}
                onClick={() => onExportMoldHalfSTL('right')}
                className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-40 flex items-center justify-center gap-1"
              >
                <Download className="w-3 h-3" />
                <span>Mold R (STL)</span>
              </button>
              {!isWheelOnly && (
                <>
                  <button
                    type="button"
                    disabled={frameShellPreset === 'off'}
                    onClick={() => onExportFrameShellSTL('left')}
                    className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-40 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Shell L (STL)</span>
                  </button>
                  <button
                    type="button"
                    disabled={frameShellPreset === 'off'}
                    onClick={() => onExportFrameShellSTL('right')}
                    className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-40 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Shell R (STL)</span>
                  </button>
                  <button
                    type="button"
                    disabled={frameShellPreset === 'off'}
                    onClick={() => onExportFrameShellSTL('fork')}
                    className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-40 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Fork Shell (STL)</span>
                  </button>
                  <button
                    type="button"
                    disabled={handlebarStyle === 'stock'}
                    onClick={onExportHandlebarSTL}
                    className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 disabled:opacity-40 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Custom Bar (STL)</span>
                  </button>
                </>
              )}
            </div>

            {/* Editable Centerlines, Clean Crease Wireframes & Print Paths */}
            <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Lines &amp; Editable Print Paths
                </span>
                <span className="text-[9px] font-mono text-slate-400">no tri-soup</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {!isWheelOnly && (
                  <button
                    type="button"
                    onClick={() => onExportEditablePaths('skeleton_dxf')}
                    title="Editable 3D tube centerlines, cable paths, jig datums & red stress hotspots (AutoCAD R12 DXF, mm)"
                    className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Centerlines (DXF)</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onExportEditablePaths('crease_dxf')}
                  title="Sharp >=28° feature-edge 3D wireframe grouped by part layer (strips diagonal triangle soup)"
                  className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center gap-1"
                >
                  <Download className="w-3 h-3" />
                  <span>Crease Wire (DXF)</span>
                </button>
                {!isWheelOnly && (
                  <>
                    <button
                      type="button"
                      onClick={() => onExportEditablePaths('paths_json')}
                      title="Editable JSON centerlines + stress-reinforced rib passes for FullControl / Python CAM"
                      className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Print Paths (JSON)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportEditablePaths('rib_gcode')}
                      title="Bed-safe editable Marlin/Klipper rib & hotspot reinforcement G-code (use STL->slicer for solid parts)"
                      className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center gap-1"
                    >
                      <Download className="w-3 h-3" />
                      <span>Rib Path (G-code)</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Lazy-Loaded Maker.js 2D Laser / Waterjet / CNC Flat-Pack Plates (0 KB startup overhead) */}
            {!isWheelOnly && (
              <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    2D Laser / CNC Plates (Maker.js)
                  </span>
                  <span className="text-[9px] font-mono text-slate-400">true arcs</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[9.5px]">
                  <label className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">Kerf</span>
                    <input
                      type="number"
                      aria-label="Laser kerf in mm"
                      min={0}
                      max={2}
                      step={0.05}
                      value={makerKerfMm}
                      onChange={(e) => setMakerKerfMm(Math.max(0, Math.min(2, Number(e.target.value) || 0)))}
                      className="w-12 text-right font-mono font-bold bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
                    <span className="text-slate-500 dark:text-slate-400">CNC Ø</span>
                    <input
                      type="number"
                      aria-label="CNC dogbone bit diameter in mm"
                      min={1}
                      max={12.7}
                      step={0.125}
                      value={makerBitDiaMm}
                      onChange={(e) => setMakerBitDiaMm(Math.max(1, Math.min(12.7, Number(e.target.value) || 3.175)))}
                      className="w-12 text-right font-mono font-bold bg-transparent text-slate-800 dark:text-slate-100 focus:outline-none"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onExportMaker2d('dxf', makerKerfMm, makerBitDiaMm)}
                    title="Nested true-arc DXF: Dropouts, CNC dogbone weld-jig tower, torque arm/gusset & LED rim ring"
                    className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/25 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Flat Pack (DXF)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onExportMaker2d('svg', makerKerfMm, makerBitDiaMm)}
                    title="Color-coded laser cut sheet SVG (Red outer, Blue inner, Green dogbones, Cyan bounds)"
                    className="py-1.5 px-2 rounded-lg text-[10px] font-semibold bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center justify-center gap-1"
                  >
                    <Download className="w-3 h-3" />
                    <span>Cut Sheet (SVG)</span>
                  </button>
                </div>
              </div>
            )}

            {/* Reset All Build */}
            <div className="pt-2 border-t border-slate-200 dark:border-white/10">
              {confirmReset ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllBuild();
                      setConfirmReset(false);
                    }}
                    className="flex-1 py-1.5 rounded-lg text-[10px] font-bold bg-red-500 text-white"
                  >
                    Confirm Reset All
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1.5 rounded-lg text-[10px] font-semibold bg-slate-200 dark:bg-white/10"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="w-full py-1.5 px-2 rounded-lg text-[10px] font-semibold border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 hover:border-red-500/40 hover:text-red-500 flex items-center justify-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset All Build Options</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
