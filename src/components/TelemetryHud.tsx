import { Lightbulb, Play, Square, ChevronDown, ChevronUp } from 'lucide-react';
import { MODEL_META, MODEL_ORDER } from '../data/models';
import type { BikeModelId, SceneMetrics } from '../types/studio';

interface TelemetryHudProps {
  modelId: BikeModelId;
  onSelectModel: (id: BikeModelId) => void;
  speedMph: number;
  driveActive: boolean;
  onToggleDrive: () => void;
  lightsOn: boolean;
  onToggleLights: () => void;
  minimized: boolean;
  onToggleMinimized: () => void;
  metrics: SceneMetrics | null;
  totalPriceUsd?: number;
  isNonElectric?: boolean;
  displayName?: string;
  drivetrainBadge?: string;
}

export function TelemetryHud({
  modelId,
  onSelectModel,
  speedMph,
  driveActive,
  onToggleDrive,
  lightsOn,
  onToggleLights,
  minimized,
  onToggleMinimized,
  metrics,
  totalPriceUsd = 0,
  isNonElectric = false,
  displayName,
  drivetrainBadge,
}: TelemetryHudProps) {
  const meta = MODEL_META[modelId];
  const titleText = displayName ?? meta.shortName;

  if (minimized) {
    return (
      <div className="fixed top-16 left-3 sm:left-4 z-20 flex flex-col gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleMinimized}
          aria-label="Expand Telemetry HUD"
          className="px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 text-xs font-semibold shadow-lg flex items-center gap-2 whitespace-nowrap"
        >
          <span>{titleText}</span>
          {isNonElectric && (
            <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
              PEDAL
            </span>
          )}
          <span className="font-mono tabular-nums text-orange-500">{speedMph.toFixed(1)} MPH</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="Vehicle Telemetry HUD"
      className="fixed top-16 left-3 sm:left-4 z-20 w-[256px] sm:w-[276px] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-xl p-4 pointer-events-auto"
    >
      {/* Mobile-only compact model switcher */}
      <div className="flex md:hidden items-center gap-1 mb-3 p-1 rounded-lg bg-slate-100 dark:bg-white/5 overflow-x-auto custom-scroll">
        {MODEL_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => onSelectModel(id)}
            className={`shrink-0 py-1 px-2 rounded-md text-[11px] font-semibold whitespace-nowrap transition-colors ${
              modelId === id
                ? 'bg-orange-500 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {MODEL_META[id].mobileLabel}
          </button>
        ))}
      </div>

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
            {titleText}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
            {drivetrainBadge ?? meta.subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleMinimized}
          aria-label="Minimize Telemetry HUD"
          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors shrink-0"
        >
          <ChevronUp className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-200 dark:border-white/10 flex items-baseline justify-between">
        <div>
          <span
            data-testid="hud-speed"
            className="font-mono text-2xl font-bold tabular-nums text-slate-900 dark:text-white"
          >
            {speedMph.toFixed(1)}
          </span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 ml-1">
            MPH
          </span>
        </div>
        <div className="text-right text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums">
          {isNonElectric ? (
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              PEDAL · 0W
            </span>
          ) : (
            <>
              <span>{meta.batPct}% BAT</span>
              <span aria-hidden="true" className="mx-1.5 text-slate-400">·</span>
              <span>PAS {meta.mode}</span>
            </>
          )}
        </div>
      </div>

      {!isNonElectric && (
        <div className="w-full h-1.5 bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden mt-2 mb-3">
          <div
            className="h-full bg-orange-500 rounded-full transition-all duration-300"
            style={{ width: `${meta.batPct}%` }}
          />
        </div>
      )}
      {isNonElectric && <div className="mt-2 mb-3 border-t border-slate-200/70 dark:border-white/5" />}

      {metrics && (
        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between mb-3 font-mono tabular-nums">
          <span>{meta.specs.motorWatts}W</span>
          <span>{(metrics.triangleCount / 1000).toFixed(1)}k tris</span>
          <span>{metrics.partCount} parts</span>
          {totalPriceUsd > 0 && (
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              ${totalPriceUsd.toLocaleString()}
            </span>
          )}
        </div>
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onToggleDrive}
          className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
            driveActive
              ? 'bg-orange-500 text-white hover:bg-orange-600'
              : 'bg-slate-900 text-white dark:bg-white/10 dark:hover:bg-white/15'
          }`}
        >
          {driveActive ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{driveActive ? 'Stop Riding' : 'Start Riding'}</span>
        </button>
        <button
          type="button"
          onClick={onToggleLights}
          aria-label={lightsOn ? 'Turn off LED lights' : 'Turn on LED lights'}
          aria-pressed={lightsOn}
          className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
            lightsOn
              ? 'bg-amber-500/20 border-amber-500 text-amber-600 dark:text-amber-300'
              : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/10'
          }`}
        >
          <Lightbulb className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
