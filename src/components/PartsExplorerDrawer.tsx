import {
  Activity,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Move,
  RotateCcw,
  Search,
  ShieldCheck,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { resolveDebugMode } from '../config/debug';
import { MODEL_META } from '../data/models';
import { filterParts } from '../logic/studioMath';
import type {
  BikeModelId,
  BikePartMeta,
  CollisionFeedback,
  DragAxisMode,
} from '../types/studio';

interface OllamaWatchSummary {
  running: boolean;
  preferredModel: string | null;
  availableModels: string[];
  checkCount: number;
  events: Array<{
    id: string;
    timestamp: string;
    changedFiles: string[];
    model: string | null;
    explanation: string;
  }>;
}

interface PartsExplorerDrawerProps {
  modelId: BikeModelId;
  parts: BikePartMeta[];
  selectedPartId: string | null;
  onSelectPart: (partId: string | null) => void;
  onToggleVisibility: (partId: string) => void;
  explodePercent: number;
  onExplodeChange: (percent: number) => void;
  dragAxisMode: DragAxisMode;
  onDragAxisChange: (mode: DragAxisMode) => void;
  collisionEnabled: boolean;
  onToggleCollision: () => void;
  hasAnyMovedPart: boolean;
  onResetAllMoved: () => void;
  onResetPartMove: (partId: string) => void;
  onNudgePart: (partId: string, dx: number, dy: number, dz: number) => void;
  collisionFeedback: CollisionFeedback | null;
  twoSeaterMode?: boolean;
  steerDeg?: number;
  onToggleCompartment?: (compartmentId: string) => void;
  onExportSTL?: (partId: string) => void;
  isOpen: boolean;
  onToggleOpen: () => void;
}

const AXIS_OPTIONS: { id: DragAxisMode; label: string }[] = [
  { id: 'free', label: 'Free' },
  { id: 'x', label: 'X' },
  { id: 'y', label: 'Y' },
  { id: 'z', label: 'Z' },
];

export function PartsExplorerDrawer({
  modelId,
  parts,
  selectedPartId,
  onSelectPart,
  onToggleVisibility,
  explodePercent,
  onExplodeChange,
  dragAxisMode,
  onDragAxisChange,
  collisionEnabled,
  onToggleCollision,
  hasAnyMovedPart,
  onResetAllMoved,
  onResetPartMove,
  onNudgePart,
  collisionFeedback,
  twoSeaterMode = false,
  steerDeg = 0,
  onToggleCompartment,
  onExportSTL,
  isOpen,
  onToggleOpen,
}: PartsExplorerDrawerProps) {
  const debugEnabled = useMemo(() => resolveDebugMode(), []);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [fixNote, setFixNote] = useState('');
  const [fixBusy, setFixBusy] = useState(false);
  const [fixStatusMsg, setFixStatusMsg] = useState<string | null>(null);
  const [watchOpen, setWatchOpen] = useState(false);
  const [watchStatus, setWatchStatus] = useState<OllamaWatchSummary | null>(null);
  const [watchBusy, setWatchBusy] = useState(false);

  useEffect(() => {
    setFixStatusMsg(null);
    setFixNote('');
  }, [modelId, selectedPartId]);

  useEffect(() => {
    if (!debugEnabled || !watchOpen) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch('/api/agent/watch-cron/status');
        if (res.ok && !cancelled) {
          setWatchStatus((await res.json()) as OllamaWatchSummary);
        }
      } catch {
        // Ignore offline poll error
      }
    };
    void poll();
    const timer = window.setInterval(poll, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [debugEnabled, watchOpen]);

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

  return (
    <div className="fixed top-16 right-3 sm:right-4 z-20 flex flex-col items-end pointer-events-none">
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={isOpen}
        className="pointer-events-auto flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-white shadow-lg mb-2 whitespace-nowrap"
      >
        <span>Parts Explorer</span>
        <span className="font-mono tabular-nums text-orange-500">{parts.length}</span>
        {isOpen ? (
          <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
        )}
      </button>

      {isOpen && (
        <aside
          aria-label="Parts Explorer Drawer"
          className="pointer-events-auto w-[calc(100vw-24px)] sm:w-[310px] max-h-[calc(100vh-212px)] sm:max-h-[calc(100vh-172px)] rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Exploded View Slider & Quick Actions */}
          <div className="p-3.5 border-b border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="explode-slider"
                className="text-xs font-semibold text-slate-800 dark:text-slate-200"
              >
                Exploded View
              </label>
              <div className="flex items-center gap-1.5">
                <span
                  data-testid="explode-value"
                  className="font-mono text-xs font-bold text-orange-500 tabular-nums"
                >
                  {explodePercent}%
                </span>
                <button
                  type="button"
                  onClick={() => onExplodeChange(isExploded ? 0 : 100)}
                  className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-slate-100 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors"
                >
                  {isExploded ? 'Assemble' : 'Explode'}
                </button>
              </div>
            </div>
            <input
              id="explode-slider"
              type="range"
              min={0}
              max={100}
              value={explodePercent}
              onChange={(e) => onExplodeChange(Number(e.target.value))}
              className="studio-slider w-full bg-slate-200 dark:bg-white/15"
            />
            <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mt-1">
              <span>Assembled</span>
              <span>Full Explode</span>
            </div>

            {isExploded && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-200 dark:border-white/10 space-y-2">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    <Move className="w-3 h-3 text-orange-500 shrink-0" />
                    <span>Drag Axis</span>
                  </div>
                  <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                    {AXIS_OPTIONS.map((ax) => (
                      <button
                        key={ax.id}
                        type="button"
                        onClick={() => onDragAxisChange(ax.id)}
                        aria-pressed={dragAxisMode === ax.id}
                        className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                          dragAxisMode === ax.id
                            ? 'bg-orange-500 text-white'
                            : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {ax.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={onToggleCollision}
                    aria-pressed={collisionEnabled}
                    className={`flex-1 flex items-center justify-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                      collisionEnabled
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{collisionEnabled ? 'Collision: Active' : 'Collision: Off'}</span>
                  </button>

                  {hasAnyMovedPart && (
                    <button
                      type="button"
                      onClick={onResetAllMoved}
                      className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white hover:bg-slate-300 dark:hover:bg-white/20 shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset Moves</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                  Drag any 3D part in the viewport to reposition. Solid contact & socket fit enforced.
                </p>
              </div>
            )}
          </div>

          {/* Selected Part Inspector */}
          <div className="px-3.5 py-3 border-b border-slate-200 dark:border-white/10 bg-orange-500/[0.06]">
            <div className="flex items-center justify-between gap-2">
              <h2
                data-testid="selected-part-title"
                className="text-xs font-bold text-orange-600 dark:text-orange-400 truncate"
              >
                {selectedPart ? selectedPart.name : MODEL_META[modelId].fullTitle}
              </h2>
              <div className="flex items-center gap-1.5 shrink-0">
                <span
                  data-testid="selected-part-price"
                  className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold tabular-nums bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                >
                  {formatUsd(selectedPart ? selectedPart.priceUsd : totalAssemblyPrice)}
                </span>
                {selectedPart && (
                  <>
                    {onExportSTL && (
                      <button
                        type="button"
                        onClick={() => onExportSTL(selectedPart.id)}
                        title="Export selected part assembly as STL"
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white hover:bg-slate-300 dark:hover:bg-white/20 flex items-center gap-1 shrink-0"
                      >
                        <Download className="w-3 h-3" />
                        <span>STL</span>
                      </button>
                    )}
                    {debugEnabled && (
                      <button
                        type="button"
                        data-testid="part-fix-button"
                        disabled={fixBusy}
                        onClick={async () => {
                          setFixBusy(true);
                          setFixStatusMsg(null);
                          try {
                            const res = await fetch('/api/agent/fix-requests', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                modelId,
                                partId: selectedPart.id,
                                partName: selectedPart.name,
                                category: selectedPart.category,
                                desc: selectedPart.desc,
                                userNote: fixNote,
                                twoSeaterMode,
                                steerDeg,
                                isMoved: selectedPart.isMoved,
                                collidingWith: selectedPart.collidingWith,
                              }),
                            });
                            if (!res.ok) throw new Error(`HTTP ${res.status}`);
                            const json = (await res.json()) as {
                              record?: { id: string; promptForAgent?: string; relevantFindings?: string[] };
                            };
                            const promptText = json.record?.promptForAgent;
                            let copied = false;
                            if (promptText && typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
                              try {
                                await navigator.clipboard.writeText(promptText);
                                copied = true;
                              } catch {
                                copied = false;
                              }
                            }
                            const extra =
                              json.record?.relevantFindings?.length
                                ? ` · ${json.record.relevantFindings.length} finding(s)`
                                : '';
                            setFixStatusMsg(
                              `Sent to agent (.agent-fix-requests.json)${copied ? ' · Copied prompt' : ''}${extra}`
                            );
                            setFixNote('');
                          } catch (err) {
                            setFixStatusMsg(
                              `Fix dispatch error: ${err instanceof Error ? err.message : 'failed'}`
                            );
                          } finally {
                            setFixBusy(false);
                          }
                        }}
                        className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-orange-500 text-white hover:bg-orange-600 disabled:opacity-60 flex items-center gap-1 shrink-0 shadow-sm"
                        title="Send this part and live issue note to the coding agent"
                      >
                        <Wrench className="w-3 h-3" />
                        <span>{fixBusy ? 'Sending...' : 'Fix'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectPart(null)}
                      className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-white hover:bg-slate-300 dark:hover:bg-white/20 shrink-0"
                    >
                      Show All
                    </button>
                  </>
                )}
              </div>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              {selectedPart
                ? selectedPart.desc
                : `Click any 3D component or choose from ${parts.length} assemblies (${totalSubcomponentCount} itemized subcomponents) to inspect what it does and its cost.`}
            </p>

            {debugEnabled && selectedPart && (
              <div data-testid="part-debug-fix-bar" className="mt-2 space-y-1.5">
                <input
                  type="text"
                  value={fixNote}
                  onChange={(e) => setFixNote(e.target.value)}
                  placeholder="Optional fix note before clicking Fix..."
                  aria-label="Fix request note"
                  className="w-full px-2 py-1 rounded-md border border-orange-500/30 bg-white/85 dark:bg-black/25 text-[11px] placeholder:text-slate-400 focus:outline-none focus:border-orange-500"
                />
                {fixStatusMsg && (
                  <div
                    data-testid="part-fix-status"
                    className="px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-medium text-emerald-700 dark:text-emerald-300"
                  >
                    {fixStatusMsg}
                  </div>
                )}
              </div>
            )}

            {selectedPart && selectedPart.compartments && selectedPart.compartments.length > 0 && onToggleCompartment && (
              <div className="mt-2.5 pt-2 border-t border-emerald-500/20 space-y-1">
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                  Articulated Bays ({selectedPart.compartments.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedPart.compartments.map((comp) => {
                    const isOpen = comp.openRatio > 0.5;
                    return (
                      <button
                        key={comp.id}
                        type="button"
                        onClick={() => onToggleCompartment(comp.id)}
                        aria-pressed={isOpen}
                        className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-colors ${
                          isOpen
                            ? 'bg-emerald-500 text-white'
                            : 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-white/20'
                        }`}
                      >
                        {isOpen ? `Close ${comp.label}` : `Open ${comp.label}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedPart && selectedPart.subcomponents.length > 0 && (
              <div
                data-testid="subcomponents-list"
                className="mt-2.5 pt-2 border-t border-orange-500/20 space-y-1.5 max-h-40 overflow-y-auto custom-scroll pr-1"
              >
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Subcomponents ({selectedPart.subcomponents.length})
                </div>
                {selectedPart.subcomponents.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-2 rounded-lg bg-white/80 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10"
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

            {/* Precision Nudge & Collision Feedback when exploded + part selected */}
            {selectedPart && isExploded && (
              <div className="mt-2.5 pt-2 border-t border-orange-500/20 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                    Nudge Position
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
                      className="px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-xs font-mono font-bold hover:bg-slate-300 dark:hover:bg-white/20"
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
                      className="px-2 py-0.5 rounded bg-slate-200 dark:bg-white/10 text-xs font-mono font-bold hover:bg-slate-300 dark:hover:bg-white/20"
                    >
                      +
                    </button>
                    {selectedPart.isMoved && (
                      <button
                        type="button"
                        onClick={() => onResetPartMove(selectedPart.id)}
                        className="px-2 py-0.5 rounded bg-orange-500/20 text-orange-600 dark:text-orange-300 text-[11px] font-semibold hover:bg-orange-500/30"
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

          {/* Search & Category Filter */}
          <div className="px-3 pt-2.5 pb-2 border-b border-slate-200 dark:border-white/10 space-y-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                aria-label="Filter parts by name"
                placeholder="Filter parts..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto custom-scroll pb-0.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-1 rounded-md text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    categoryFilter === cat
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Parts List */}
          <div className="p-2.5 overflow-y-auto custom-scroll flex flex-col gap-1.5">
            {filteredParts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                No matching parts found.
              </p>
            ) : (
              filteredParts.map((part) => {
                const isSelected = selectedPartId === part.id;
                return (
                  <div
                    key={part.id}
                    className={`flex items-center justify-between gap-1.5 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-orange-500/15 border-orange-500/60'
                        : 'bg-slate-50 dark:bg-white/[0.03] border-slate-200/70 dark:border-white/5 hover:bg-slate-100 dark:hover:bg-white/[0.08]'
                    } ${part.visible ? '' : 'opacity-50'}`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPart(part.id)}
                      className="flex-1 min-w-0 px-2.5 py-2 text-left"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {part.name}
                          </span>
                          {part.isMoved && (
                            <span className="text-[10px] font-mono font-semibold text-orange-500 shrink-0">
                              MOVED
                            </span>
                          )}
                        </div>
                        <span className="font-mono text-[11px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300 shrink-0">
                          {formatUsd(part.priceUsd)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
                );
              })
            )}
          </div>

          {debugEnabled && (
            <div
              data-testid="debug-watch-cron-panel"
              className="px-3.5 py-2 border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]"
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setWatchOpen((v) => !v)}
                  className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:text-orange-500"
                >
                  <Activity className="w-3.5 h-3.5 text-orange-500" />
                  <span>Debug · Ollama Diff Watch</span>
                </button>
                <button
                  type="button"
                  disabled={watchBusy}
                  onClick={async () => {
                    setWatchBusy(true);
                    try {
                      const nextStart = !watchStatus?.running;
                      const res = await fetch(
                        nextStart ? '/api/agent/watch-cron/start' : '/api/agent/watch-cron/stop',
                        { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
                      );
                      if (res.ok) {
                        setWatchStatus((await res.json()) as OllamaWatchSummary);
                        setWatchOpen(true);
                      }
                    } catch {
                      // Ignore when running on static hosting without /api/*
                    } finally {
                      setWatchBusy(false);
                    }
                  }}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                    watchStatus?.running
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {watchStatus?.running ? 'Cron Running' : 'Start Cron'}
                </button>
              </div>
              {watchOpen && (
                <div className="mt-2 space-y-1.5 text-[10px] text-slate-600 dark:text-slate-400">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate font-mono">
                      Model: {watchStatus?.preferredModel ?? watchStatus?.availableModels?.[0] ?? 'none'}
                    </span>
                    <button
                      type="button"
                      disabled={watchBusy}
                      onClick={async () => {
                        setWatchBusy(true);
                        try {
                          const res = await fetch('/api/agent/watch-cron/check', { method: 'POST' });
                          if (res.ok) {
                            const j = (await res.json()) as { status?: OllamaWatchSummary };
                            if (j.status) setWatchStatus(j.status);
                          }
                        } catch {
                          // Ignore when running on static hosting without /api/*
                        } finally {
                          setWatchBusy(false);
                        }
                      }}
                      className="px-1.5 py-0.5 rounded bg-orange-500/20 text-orange-600 dark:text-orange-300 font-semibold"
                    >
                      Check Now
                    </button>
                  </div>
                  {watchStatus && watchStatus.events.length > 0 ? (
                    <div className="p-1.5 rounded bg-white/80 dark:bg-black/25 border border-slate-200 dark:border-white/10 max-h-24 overflow-y-auto custom-scroll">
                      <div className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {watchStatus.events[0].changedFiles.join(', ')}
                      </div>
                      <p className="mt-0.5 whitespace-pre-wrap leading-snug">
                        {watchStatus.events[0].explanation}
                      </p>
                    </div>
                  ) : (
                    <div className="italic">
                      Watching workspace changes ({watchStatus?.checkCount ?? 0} checks run)
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
