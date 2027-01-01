import {
  ChevronLeft,
  Download,
  Eye,
  EyeOff,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { getEffectiveModelMeta } from '../../data/models';
import { filterParts } from '../../logic/studioMath';
import type {
  BikeModelId,
  BikePartMeta,
  CollisionFeedback,
  DragAxisMode,
  StudioCollectionView,
} from '../../types/studio';

interface PartsTabProps {
  modelId: BikeModelId;
  collectionView: StudioCollectionView;
  parts: BikePartMeta[];
  selectedPartId: string | null;
  onSelectPart: (partId: string | null) => void;
  onToggleVisibility: (partId: string) => void;
  explodePercent: number;
  dragAxisMode: DragAxisMode;
  onResetPartMove: (partId: string) => void;
  onNudgePart: (partId: string, dx: number, dy: number, dz: number) => void;
  collisionFeedback: CollisionFeedback | null;
  onExportSTL?: (partId: string) => void;
}

export function PartsTab({
  modelId,
  collectionView,
  parts,
  selectedPartId,
  onSelectPart,
  onToggleVisibility,
  explodePercent,
  dragAxisMode,
  onResetPartMove,
  onNudgePart,
  collisionFeedback,
  onExportSTL,
}: PartsTabProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(parts.map((p) => p.category)));
    return ['All', ...unique];
  }, [parts]);

  const filteredParts = useMemo(
    () => filterParts(parts, query, categoryFilter),
    [parts, query, categoryFilter]
  );

  const selectedPart = useMemo(
    () => parts.find((p) => p.id === selectedPartId) ?? null,
    [parts, selectedPartId]
  );

  const totalAssemblyPrice = useMemo(
    () => parts.reduce((sum, p) => sum + p.priceUsd, 0),
    [parts]
  );

  const totalSubcomponentCount = useMemo(
    () => parts.reduce((sum, p) => sum + p.subcomponents.length, 0),
    [parts]
  );

  const formatUsd = (amount: number) => `$${amount.toLocaleString()}`;
  const isExploded = explodePercent > 0;
  const meta = getEffectiveModelMeta(modelId, collectionView);

  // Drill-down detail view when a part is selected — eliminates scroll crush on laptop heights!
  if (selectedPart) {
    return (
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onSelectPart(null)}
            className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center gap-1"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>All {parts.length} Parts</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleVisibility(selectedPart.id)}
              aria-label={`${selectedPart.visible ? 'Hide' : 'Show'} ${selectedPart.name}`}
              className="p-1.5 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/20"
            >
              {selectedPart.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            </button>
            {onExportSTL && (
              <button
                type="button"
                onClick={() => onExportSTL(selectedPart.id)}
                title="Export selected part assembly as STL"
                className="text-[11px] font-semibold px-2 py-1 rounded-lg bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white hover:bg-slate-300 dark:hover:bg-white/20 flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                <span>STL</span>
              </button>
            )}
          </div>
        </div>

        <div className="p-3 rounded-xl border border-orange-500/35 bg-orange-500/[0.06] space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {selectedPart.category}
              </div>
              <h3
                data-testid="selected-part-title"
                className="text-sm font-bold text-orange-600 dark:text-orange-400 leading-tight"
              >
                {selectedPart.name}
              </h3>
            </div>
            <span
              data-testid="selected-part-price"
              className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold tabular-nums bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0"
            >
              {formatUsd(selectedPart.priceUsd)}
            </span>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
            {selectedPart.desc}
          </p>

          {selectedPart.compartments && selectedPart.compartments.length > 0 && (
            <div className="pt-1.5 border-t border-orange-500/20 text-[10px] text-emerald-700 dark:text-emerald-300">
              Owns {selectedPart.compartments.length} articulated bay
              {selectedPart.compartments.length === 1 ? '' : 's'} — open via the{' '}
              <strong>Bays</strong> button in the bottom dock.
            </div>
          )}

          {/* Precision Nudge & Collision Feedback when exploded */}
          {isExploded && (
            <div className="pt-2 border-t border-orange-500/20 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                  Nudge ({dragAxisMode === 'free' ? 'X' : dragAxisMode.toUpperCase()} axis)
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`Move ${selectedPart.name} negative`}
                    onClick={() => {
                      const step = -0.08;
                      if (dragAxisMode === 'y') onNudgePart(selectedPart.id, 0, step, 0);
                      else if (dragAxisMode === 'z') onNudgePart(selectedPart.id, 0, 0, step);
                      else onNudgePart(selectedPart.id, step, 0, 0);
                    }}
                    className="px-2.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-xs font-mono font-bold hover:bg-slate-300 dark:hover:bg-white/20"
                  >
                    -
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${selectedPart.name} positive`}
                    onClick={() => {
                      const step = 0.08;
                      if (dragAxisMode === 'y') onNudgePart(selectedPart.id, 0, step, 0);
                      else if (dragAxisMode === 'z') onNudgePart(selectedPart.id, 0, 0, step);
                      else onNudgePart(selectedPart.id, step, 0, 0);
                    }}
                    className="px-2.5 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-xs font-mono font-bold hover:bg-slate-300 dark:hover:bg-white/20"
                  >
                    +
                  </button>
                  {selectedPart.isMoved && (
                    <button
                      type="button"
                      onClick={() => onResetPartMove(selectedPart.id)}
                      className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-600 dark:text-orange-300 text-[10px] font-semibold hover:bg-orange-500/30"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              {collisionFeedback &&
                collisionFeedback.movingPartId === selectedPart.id &&
                (collisionFeedback.blockedByNames.length > 0 ||
                  collisionFeedback.hitFloor ||
                  collisionFeedback.seatedWithIds.length > 0) && (
                  <div
                    data-testid="collision-status"
                    className={`flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-medium ${
                      collisionFeedback.blockedByNames.length > 0 || collisionFeedback.hitFloor
                        ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    {collisionFeedback.blockedByNames.length > 0 || collisionFeedback.hitFloor ? (
                      <>
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {collisionFeedback.blockedByNames.length > 0
                            ? `Solid contact: ${collisionFeedback.blockedByNames[0]}`
                            : 'Floor contact limit reached'}
                        </span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">Mechanical socket fit aligned</span>
                      </>
                    )}
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Subcomponents */}
        {selectedPart.subcomponents.length > 0 && (
          <div data-testid="subcomponents-list" className="space-y-1.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Subcomponents ({selectedPart.subcomponents.length})
            </div>
            {selectedPart.subcomponents.map((sub) => (
              <div
                key={sub.id}
                className="p-2 rounded-lg bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 leading-tight">
                    {sub.name}
                  </span>
                  <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
                    {formatUsd(sub.priceUsd)}
                  </span>
                </div>
                <p className="text-[10px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                  {sub.role}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5 text-xs">
      {/* Compact Summary Bar */}
      <div className="p-2.5 rounded-xl bg-orange-500/[0.06] border border-orange-500/25 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div
            data-testid="selected-part-title"
            className="text-[11px] font-bold text-slate-900 dark:text-white truncate"
          >
            {meta.fullTitle}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            {parts.length} assemblies · {totalSubcomponentCount} subparts
          </div>
        </div>
        <span
          data-testid="selected-part-price"
          className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold tabular-nums bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 shrink-0"
        >
          {formatUsd(totalAssemblyPrice)}
        </span>
      </div>

      {isExploded && (
        <div className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-800 dark:text-amber-300">
          Exploded {explodePercent}% — drag any 3D part or pick one below to nudge. Axis &amp; collision live above the bottom dock.
        </div>
      )}

      {/* Search & Category Chips */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter parts by name"
            placeholder="Filter active assemblies..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto custom-scroll pb-0.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2 py-1 rounded-md text-[10px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                categoryFilter === cat
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Assembly Rows (always has generous scroll space!) */}
      <div className="flex flex-col gap-1.5">
        {filteredParts.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-6">
            No matching parts found.
          </p>
        ) : (
          filteredParts.map((part) => (
            <div
              key={part.id}
              className={`flex items-center justify-between gap-1.5 rounded-xl border transition-colors bg-slate-50 dark:bg-white/[0.03] border-slate-200/70 dark:border-white/5 hover:border-orange-500/40 ${
                part.visible ? '' : 'opacity-50'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectPart(part.id)}
                className="flex-1 min-w-0 px-2.5 py-2 text-left"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-[11px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {part.name}
                    </span>
                    {part.isMoved && (
                      <span className="text-[9px] font-mono font-semibold text-orange-500 shrink-0">
                        MOVED
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
                    {formatUsd(part.priceUsd)}
                  </span>
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                  {part.category} · {part.subcomponents.length} subparts
                </div>
              </button>
              <button
                type="button"
                onClick={() => onToggleVisibility(part.id)}
                aria-label={`${part.visible ? 'Hide' : 'Show'} ${part.name}`}
                className="mr-1.5 p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-white/15 shrink-0"
              >
                {part.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
