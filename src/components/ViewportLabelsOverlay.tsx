import { useState } from 'react';
import type { LabelMode, PartCategory, ProjectedCallout } from '../types/studio';

interface ViewportLabelsOverlayProps {
  callouts: ProjectedCallout[];
  labelMode: LabelMode;
  selectedPartName: string | null;
  studioBright: boolean;
  onSelectPart: (partId: string) => void;
  onClearSelection: () => void;
}

const CATEGORY_COLOR: Record<PartCategory, string> = {
  Chassis: '#f97316',
  Bodywork: '#10b981',
  'Custom 2-Seater': '#14b8a6',
  Powertrain: '#38bdf8',
  Suspension: '#60a5fa',
  Wheels: '#f59e0b',
  Cockpit: '#a78bfa',
  Lighting: '#fbbf24',
  Drivetrain: '#f43f5e',
  Accessories: '#94a3b8',
};

export function ViewportLabelsOverlay({
  callouts,
  labelMode,
  selectedPartName,
  studioBright,
  onSelectPart,
  onClearSelection,
}: ViewportLabelsOverlayProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (labelMode === 'off' || callouts.length === 0) return null;

  const isSubpartFocused =
    labelMode === 'parts' &&
    Boolean(selectedPartName) &&
    callouts.some((c) => c.tier === 'subpart');

  return (
    <div
      data-testid="viewport-labels-overlay"
      aria-label="3D Component Callout Labels"
      className="fixed inset-x-0 top-14 bottom-0 pointer-events-none z-10 overflow-hidden select-none"
    >
      {/* Focused part sub-label banner */}
      {isSubpartFocused && selectedPartName && (
        <div className="absolute top-2.5 left-1/2 -translate-x-1/2 pointer-events-auto flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold shadow-lg border bg-white/92 dark:bg-[#11141b]/90 border-slate-200 dark:border-white/15 text-slate-800 dark:text-slate-100 backdrop-blur-md">
          <span className="w-2 h-2 rounded-full bg-orange-500 animate-pulse" />
          <span className="truncate max-w-[240px] sm:max-w-[360px]">
            {selectedPartName} — {callouts.length} labeled components
          </span>
          <button
            type="button"
            onClick={onClearSelection}
            className="px-1.5 py-0.5 rounded-md text-[10px] bg-slate-200/80 dark:bg-white/15 hover:bg-orange-500 hover:text-white transition-colors"
          >
            All Parts
          </button>
        </div>
      )}

      {/* Full-viewport crisp SVG leader lines & surface anchor dots */}
      <svg className="absolute inset-0 w-full h-full overflow-visible">
        {callouts.map((c) => {
          const isHover = hoveredId === c.id;
          const color = c.selected || isHover ? '#f97316' : CATEGORY_COLOR[c.category] ?? '#f97316';
          const edgeX = c.align === 'left' ? c.labelX - c.width * 0.5 : c.labelX + c.width * 0.5;
          const opacity = c.dimmed && !isHover ? 0.25 : isHover || c.selected ? 0.98 : 0.78;
          const pts = `${c.anchorX},${c.anchorY} ${c.elbowX},${c.elbowY} ${edgeX},${c.labelY}`;

          return (
            <g key={c.id} opacity={opacity}>
              {/* Contrast halo behind leader line for readability in dark & bright studio themes */}
              <polyline
                points={pts}
                fill="none"
                stroke={studioBright ? 'rgba(255,255,255,0.75)' : 'rgba(9,11,16,0.78)'}
                strokeWidth={isHover || c.selected ? 3.5 : 2.6}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={pts}
                fill="none"
                stroke={color}
                strokeWidth={isHover || c.selected ? 1.8 : 1.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle
                cx={c.anchorX}
                cy={c.anchorY}
                r={isHover || c.selected ? 4.2 : 3}
                fill={color}
                stroke={studioBright ? '#ffffff' : '#0b0e14'}
                strokeWidth={1.3}
              />
            </g>
          );
        })}
      </svg>

      {/* Interactive GPU-composited glass callout pills */}
      <div className="absolute inset-0 pointer-events-none">
        {callouts.map((c) => {
          const isHover = hoveredId === c.id;
          const color = c.selected || isHover ? '#f97316' : CATEGORY_COLOR[c.category] ?? '#f97316';
          const isSub = c.tier === 'subpart';
          const tx = Math.round(c.labelX - c.width * 0.5);
          const ty = Math.round(c.labelY - c.height * 0.5);

          return (
            <div
              key={c.id}
              style={{
                transform: `translate3d(${tx}px, ${ty}px, 0)`,
                width: `${c.width}px`,
                height: `${c.height}px`,
                zIndex: isHover ? 40 : c.selected ? 30 : isSub ? 15 : 20,
              }}
              className="absolute top-0 left-0 pointer-events-auto"
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPart(c.partId);
                }}
                onMouseEnter={() => setHoveredId(c.id)}
                onMouseLeave={() => setHoveredId((prev) => (prev === c.id ? null : prev))}
                style={{
                  borderColor: c.selected || isHover ? color : undefined,
                  opacity: c.dimmed && !isHover ? 0.34 : 1,
                }}
                className={`w-full h-full flex items-center gap-1.5 rounded-lg border shadow-md backdrop-blur-md transition-colors cursor-pointer whitespace-nowrap overflow-hidden ${
                  isSub ? 'px-1.5 text-[10px] font-mono font-semibold' : 'px-2 text-[11px] font-semibold'
                } ${
                  studioBright
                    ? 'bg-white/92 border-slate-300/90 text-slate-900 hover:bg-white'
                    : 'bg-[#10141d]/88 border-white/15 text-slate-100 hover:bg-[#171c28]'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: color }}
                />
                <span className="truncate">{c.label}</span>
              </button>

              {isHover && (c.detail || c.priceUsd) && (
                <div
                  className={`absolute left-1/2 -translate-x-1/2 mt-1.5 w-[210px] rounded-xl border px-2.5 py-2 shadow-2xl pointer-events-none text-left backdrop-blur-lg ${
                    studioBright
                      ? 'bg-white/98 border-slate-200 text-slate-800'
                      : 'bg-[#111520]/96 border-white/15 text-slate-100'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wide" style={{ color }}>
                      {c.category}
                    </span>
                    {typeof c.priceUsd === 'number' && c.priceUsd > 0 && (
                      <span className="text-[10px] font-mono font-bold text-emerald-500">
                        ${c.priceUsd.toLocaleString()}
                      </span>
                    )}
                  </div>
                  {c.detail && (
                    <p className="text-[10px] leading-snug text-slate-600 dark:text-slate-300">
                      {c.detail}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
