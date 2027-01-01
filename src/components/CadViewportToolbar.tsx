import {
  DraftingCompass,
  Minus,
  Plus,
  Ruler,
  ScanLine,
  X,
} from 'lucide-react';
import type { RulerMeasurement } from '../three/cadDimensions';
import type { ProjectedCadTag } from '../types/studio';

interface CadViewportToolbarProps {
  isWheelOnly: boolean;
  showDimensions: boolean;
  onToggleDimensions: () => void;
  showAngles: boolean;
  onToggleAngles: () => void;
  rulerMode: boolean;
  onToggleRulerMode: () => void;
  rulerMeasurement: RulerMeasurement | null;
  rulerHasPointA: boolean;
  onClearRuler: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  cadTags: ProjectedCadTag[];
}

const TAG_COLOR_CLASS: Record<ProjectedCadTag['color'], string> = {
  amber: 'border-amber-400/70 bg-slate-950/90 text-amber-300',
  sky: 'border-sky-400/70 bg-slate-950/90 text-sky-300',
  violet: 'border-violet-400/70 bg-slate-950/90 text-violet-300',
  emerald: 'border-emerald-400/70 bg-slate-950/90 text-emerald-300',
};

export function CadViewportToolbar({
  isWheelOnly,
  showDimensions,
  onToggleDimensions,
  showAngles,
  onToggleAngles,
  rulerMode,
  onToggleRulerMode,
  rulerMeasurement,
  rulerHasPointA,
  onClearRuler,
  onZoomIn,
  onZoomOut,
  cadTags,
}: CadViewportToolbarProps) {
  const btnBase =
    'group relative w-8 h-8 rounded-xl flex items-center justify-center transition-colors border text-xs backdrop-blur-md';
  const btnIdle =
    'border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#11141b]/88 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/15';
  const btnActive =
    'border-violet-500/80 bg-violet-500 text-white shadow-md shadow-violet-500/20';

  const hoverChipCls =
    'hidden sm:block pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-10 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md border border-slate-200 dark:border-white/15 bg-white/95 dark:bg-[#11141b]/95 text-[10px] font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap shadow-md';

  return (
    <>
      {/* Projected 3D CAD Dimension & Angle Readout Pills (layered above ViewportLabels z-10) */}
      {cadTags.length > 0 && (
        <div className="fixed inset-0 pt-14 pointer-events-none z-[15] overflow-hidden">
          {cadTags.map((tag) => (
            <div
              key={tag.id}
              style={{ left: `${tag.x}px`, top: `${tag.y}px` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-md border text-[10px] font-mono font-semibold whitespace-nowrap shadow-md ${TAG_COLOR_CLASS[tag.color]}`}
            >
              {tag.label}
            </div>
          ))}
        </div>
      )}

      {/* Slim Left CAD Measurement & Zoom Strip (unobstructed vertically on desktop!) */}
      <aside
        aria-label="CAD Viewport Tools"
        className="fixed left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5 pointer-events-auto"
      >
        {!isWheelOnly && (
          <>
            <button
              type="button"
              onClick={onToggleDimensions}
              aria-pressed={showDimensions}
              aria-label="Toggle Live 3D Dimension Lines"
              className={`${btnBase} ${showDimensions ? btnActive : btnIdle}`}
            >
              <ScanLine className="w-4 h-4" />
              <span className={hoverChipCls}>Dimensions (D)</span>
            </button>

            <button
              type="button"
              onClick={onToggleAngles}
              aria-pressed={showAngles}
              aria-label="Toggle Angle Protractors"
              className={`${btnBase} ${showAngles ? btnActive : btnIdle}`}
            >
              <DraftingCompass className="w-4 h-4" />
              <span className={hoverChipCls}>Tube Angles</span>
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleRulerMode}
          aria-pressed={rulerMode}
          aria-label="3D Tape Measure"
          className={`${btnBase} ${
            rulerMode
              ? 'border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
              : btnIdle
          }`}
        >
          <Ruler className="w-4 h-4" />
          <span className={hoverChipCls}>Tape Measure</span>
        </button>

        <div className="h-px bg-slate-300/60 dark:bg-white/10 my-0.5" />

        <button
          type="button"
          onClick={onZoomIn}
          aria-label="Zoom In"
          className={`${btnBase} ${btnIdle}`}
        >
          <Plus className="w-4 h-4" />
          <span className={hoverChipCls}>Zoom In</span>
        </button>

        <button
          type="button"
          onClick={onZoomOut}
          aria-label="Zoom Out"
          className={`${btnBase} ${btnIdle}`}
        >
          <Minus className="w-4 h-4" />
          <span className={hoverChipCls}>Zoom Out</span>
        </button>
      </aside>

      {/* Active 3D Tape Measure HUD Chip (clear of dock popovers!) */}
      {rulerMode && (
        <div
          data-testid="ruler-hud"
          className="fixed top-[108px] left-1/2 -translate-x-1/2 lg:top-auto lg:bottom-20 lg:left-4 lg:translate-x-0 z-20 px-3 py-2 rounded-xl border border-emerald-500/60 bg-slate-950/92 text-slate-100 shadow-xl flex items-center gap-2.5 text-xs pointer-events-auto backdrop-blur-md"
        >
          <Ruler className="w-4 h-4 text-emerald-400 shrink-0" />
          {rulerMeasurement ? (
            <div className="flex items-center gap-2 font-mono tabular-nums whitespace-nowrap">
              <span className="font-bold text-emerald-400">{rulerMeasurement.distMm} mm</span>
              <span className="text-[10px] text-slate-400 hidden sm:inline">
                ΔX {rulerMeasurement.dxMm} · ΔY {rulerMeasurement.dyMm} · ΔZ {rulerMeasurement.dzMm}
              </span>
            </div>
          ) : (
            <span className="text-slate-200 whitespace-nowrap">
              {rulerHasPointA
                ? 'Point A set — click Point B'
                : 'Click Point A on the model'}
            </span>
          )}
          <button
            type="button"
            onClick={onClearRuler}
            title="Clear measurement"
            aria-label="Clear measurement"
            className="p-1 rounded-md hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
