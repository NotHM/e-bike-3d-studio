import {
  Box,
  Compass,
  FileDown,
  Minus,
  Plus,
  Ruler,
  ScanLine,
  Square,
  X,
} from 'lucide-react';
import type { RulerMeasurement } from '../three/cadDimensions';
import type { ProjectedCadTag } from '../types/studio';

interface CadViewportToolbarProps {
  isWheelOnly: boolean;
  blueprintOrtho: boolean;
  onToggleBlueprintOrtho: () => void;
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
  onResetHeroView: () => void;
  onExportBlueprintSvg: () => void;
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
  blueprintOrtho,
  onToggleBlueprintOrtho,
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
  onResetHeroView,
  onExportBlueprintSvg,
  cadTags,
}: CadViewportToolbarProps) {
  const btnBase =
    'w-9 h-9 rounded-xl flex items-center justify-center transition-colors border text-xs';
  const btnIdle =
    'border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/15';
  const btnActive =
    'border-violet-500/80 bg-violet-500 text-white shadow-md shadow-violet-500/20';

  return (
    <>
      {/* Projected 3D CAD Dimension & Angle Readout Pills */}
      {cadTags.length > 0 && (
        <div className="fixed inset-0 pt-14 pointer-events-none z-10 overflow-hidden">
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

      {/* Left Vertical CAD Tool Strip (inspired by workshop frame CAD studios) */}
      <aside
        aria-label="CAD Viewport Tools"
        className="fixed left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-1.5 pointer-events-auto"
      >
        <button
          type="button"
          onClick={onResetHeroView}
          title="3D Perspective Hero View"
          aria-label="3D Perspective Hero View"
          className={`${btnBase} ${!blueprintOrtho ? btnIdle : btnIdle}`}
        >
          <Box className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleBlueprintOrtho}
          aria-pressed={blueprintOrtho}
          title="2D Orthographic Side Blueprint View"
          aria-label="2D Orthographic Side Blueprint View"
          className={`${btnBase} ${blueprintOrtho ? btnActive : btnIdle}`}
        >
          <Square className="w-4 h-4" />
        </button>

        {!isWheelOnly && (
          <>
            <button
              type="button"
              onClick={onToggleDimensions}
              aria-pressed={showDimensions}
              title="Toggle Live 3D Dimension Lines (Shortcut: D)"
              aria-label="Toggle Live 3D Dimension Lines"
              className={`${btnBase} ${showDimensions ? btnActive : btnIdle}`}
            >
              <ScanLine className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleAngles}
              aria-pressed={showAngles}
              title="Toggle Head-Tube & Seat-Tube Angle Protractors"
              aria-label="Toggle Angle Protractors"
              className={`${btnBase} ${showAngles ? btnActive : btnIdle}`}
            >
              <Compass className="w-4 h-4" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleRulerMode}
          aria-pressed={rulerMode}
          title="3D Point-to-Point Tape Measure (Click 2 points on bike)"
          aria-label="3D Tape Measure"
          className={`${btnBase} ${
            rulerMode
              ? 'border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-500/20'
              : btnIdle
          }`}
        >
          <Ruler className="w-4 h-4" />
        </button>

        <div className="h-px bg-slate-300/60 dark:bg-white/10 my-0.5" />

        <button
          type="button"
          onClick={onZoomIn}
          title="Zoom In"
          aria-label="Zoom In"
          className={`${btnBase} ${btnIdle}`}
        >
          <Plus className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onZoomOut}
          title="Zoom Out"
          aria-label="Zoom Out"
          className={`${btnBase} ${btnIdle}`}
        >
          <Minus className="w-4 h-4" />
        </button>

        {!isWheelOnly && (
          <>
            <div className="h-px bg-slate-300/60 dark:bg-white/10 my-0.5" />
            <button
              type="button"
              onClick={onExportBlueprintSvg}
              title="Download 2D Workshop Blueprint (.SVG)"
              aria-label="Download Workshop Blueprint SVG"
              className={`${btnBase} ${btnIdle}`}
            >
              <FileDown className="w-4 h-4" />
            </button>
          </>
        )}
      </aside>

      {/* Active 3D Tape Measure HUD Chip */}
      {rulerMode && (
        <div
          data-testid="ruler-hud"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-20 px-3.5 py-2 rounded-xl border border-emerald-500/60 bg-slate-950/92 text-slate-100 shadow-xl flex items-center gap-3 text-xs pointer-events-auto"
        >
          <Ruler className="w-4 h-4 text-emerald-400 shrink-0" />
          {rulerMeasurement ? (
            <div className="flex items-center gap-2.5 font-mono tabular-nums">
              <span className="font-bold text-emerald-400">{rulerMeasurement.distMm} mm</span>
              <span className="text-[11px] text-slate-400">
                ΔX {rulerMeasurement.dxMm} · ΔY {rulerMeasurement.dyMm} · ΔZ {rulerMeasurement.dzMm}
              </span>
            </div>
          ) : (
            <span className="text-slate-200">
              {rulerHasPointA
                ? 'Point A set — click Point B on the model'
                : 'Tape Measure active — click Point A on the model'}
            </span>
          )}
          <button
            type="button"
            onClick={onClearRuler}
            title="Clear measurement"
            className="p-1 rounded-md hover:bg-white/10 text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
