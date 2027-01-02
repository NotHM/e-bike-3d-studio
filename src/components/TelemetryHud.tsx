import { ChevronDown, ChevronUp } from 'lucide-react';
import { getEffectiveModelMeta } from '../data/models';
import type {
  BikeModelId,
  SceneMetrics,
  ShowcaseMode,
  StudioCollectionView,
} from '../types/studio';

interface TelemetryHudProps {
  modelId: BikeModelId;
  collectionView: StudioCollectionView;
  activeShowcase?: ShowcaseMode;
  speedMph: number;
  minimized: boolean;
  onToggleMinimized: () => void;
  metrics: SceneMetrics | null;
  totalPriceUsd?: number;
  massKg?: number;
  wasmReady?: boolean;
  cogActive?: boolean;
  stressActive?: boolean;
  isNonElectric?: boolean;
  displayName?: string;
  drivetrainBadge?: string;
}

export function TelemetryHud({
  modelId,
  collectionView,
  activeShowcase = 'none',
  speedMph,
  minimized,
  onToggleMinimized,
  metrics,
  totalPriceUsd = 0,
  massKg,
  wasmReady = false,
  cogActive = false,
  stressActive = false,
  isNonElectric = false,
  displayName,
  drivetrainBadge,
}: TelemetryHudProps) {
  const isHublessWheelShowcase = activeShowcase === 'hubless_wheel';
  const isLedShowcase = activeShowcase === 'led_lighting';
  const meta = getEffectiveModelMeta(modelId, collectionView);
  const titleText = isLedShowcase
    ? 'Integrated LED Lighting'
    : isHublessWheelShowcase
      ? 'Hubless Moto Wheel Design'
      : displayName ?? meta.shortName;
  const subtitleText = isLedShowcase
    ? 'Matrix TIR Headlamp · DRL · Brake Lightbar'
    : isHublessWheelShowcase
      ? 'Direct-Drive Donut Motor · Exploded Showcase'
      : drivetrainBadge ?? meta.subtitle;
  const effectiveWatts = isLedShowcase
    ? 36
    : isHublessWheelShowcase
      ? 3000
      : isNonElectric
        ? 0
        : meta.specs.motorWatts;
  const effectiveBatPct = isLedShowcase
    ? 100
    : isHublessWheelShowcase
      ? 95
      : meta.batPct;

  // Compact Status Pill (bottom-left on desktop >=1024px, top-left on mobile/tablet <1024px)
  if (minimized) {
    return (
      <div className="fixed top-[62px] left-3 lg:top-auto lg:bottom-3 lg:left-4 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleMinimized}
          aria-label="Expand Telemetry HUD"
          className="px-2.5 sm:px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 text-[11px] font-semibold shadow-lg flex items-center gap-2 whitespace-nowrap backdrop-blur-md"
        >
          <span
            data-testid="hud-speed"
            className="font-mono tabular-nums text-orange-500 font-bold"
          >
            {speedMph.toFixed(1)} MPH
          </span>
          {isHublessWheelShowcase ? (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 text-[9px] font-bold">
              400V DONUT
            </span>
          ) : isNonElectric ? (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[9px] font-bold">
              PEDAL · 0W
            </span>
          ) : (
            <span className="hidden sm:inline font-mono text-[10px] text-slate-500 dark:text-slate-400">
              {effectiveBatPct}%
            </span>
          )}
          <ChevronUp className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 lg:hidden" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Vehicle Telemetry HUD"
      className="fixed top-[62px] left-3 lg:top-auto lg:bottom-3 lg:left-4 z-20 w-[216px] sm:w-[234px] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-xl p-3 pointer-events-auto backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-xs font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {titleText}
          </h1>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {subtitleText}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleMinimized}
          aria-label="Minimize Telemetry HUD"
          className="p-1 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
        >
          <ChevronDown className="w-3.5 h-3.5 hidden lg:block" />
          <ChevronUp className="w-3.5 h-3.5 lg:hidden" />
        </button>
      </div>

      <div className="mt-2 pt-2 border-t border-slate-200 dark:border-white/10 flex items-baseline justify-between gap-1">
        <div>
          <span
            data-testid="hud-speed"
            className="font-mono text-xl font-bold tabular-nums text-slate-900 dark:text-white"
          >
            {speedMph.toFixed(1)}
          </span>
          <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 ml-1">
            MPH
          </span>
        </div>
        <div className="text-right text-[10px] text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          {isHublessWheelShowcase ? (
            <span className="text-amber-600 dark:text-amber-300 font-bold">
              400V DONUT MOTOR
            </span>
          ) : isNonElectric ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-bold">
              PEDAL · 0W
            </span>
          ) : (
            <span>
              {effectiveBatPct}% · PAS {meta.mode}
            </span>
          )}
        </div>
      </div>

      {(!isNonElectric || isHublessWheelShowcase) && (
        <div className="w-full h-1 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden mt-1.5">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isHublessWheelShowcase ? 'bg-amber-500' : 'bg-orange-500'
            }`}
            style={{ width: `${effectiveBatPct}%` }}
          />
        </div>
      )}

      {metrics && (
        <div className="mt-2 pt-1.5 border-t border-slate-200/70 dark:border-white/5 text-[10px] text-slate-500 dark:text-slate-400 flex items-center justify-between gap-1 font-mono tabular-nums">
          <span>{effectiveWatts}W</span>
          {typeof massKg === 'number' && massKg > 0 && (
            <span className="text-slate-700 dark:text-slate-200 font-semibold">
              {massKg.toFixed(1)}kg
            </span>
          )}
          <span>{(metrics.triangleCount / 1000).toFixed(1)}k</span>
          {totalPriceUsd > 0 && (
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              ${totalPriceUsd.toLocaleString()}
            </span>
          )}
        </div>
      )}

      {(wasmReady || cogActive || stressActive) && (
        <div className="mt-1.5 flex items-center gap-1 flex-wrap font-mono text-[8.5px] font-bold">
          {wasmReady && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
              WASM
            </span>
          )}
          {cogActive && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
              CoG
            </span>
          )}
          {stressActive && (
            <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-700 dark:text-rose-300">
              FEA
            </span>
          )}
        </div>
      )}
    </section>
  );
}
