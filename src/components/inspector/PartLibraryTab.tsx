import {
  AlertTriangle,
  Box,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  LayoutGrid,
  Loader2,
  Search,
  Sparkles,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type {
  PartLibraryCategory,
  PartLibraryItem,
} from '../../data/partLibrary';
import {
  BB_SHELL_LABELS,
  getRecommendedShellForModel,
  HEADTUBE_SHELL_LABELS,
  resolveEffectiveBbShell,
  SHELL_MATERIAL_FINISHES,
  type FrameShellPresetId,
  type ShellMaterialFinishId,
} from '../../logic/frameShellPresets';
import {
  HANDLEBAR_CATALOG,
  type HandlebarStyleId,
} from '../../logic/handlebarCatalog';
import type {
  CompatibilityResult,
  CompatibilityStatus,
  VehicleCompatibilitySummary,
} from '../../logic/partCompatibility';
import type {
  BikeModelId,
  ShellThicknessMode,
  StudioCollectionView,
} from '../../types/studio';

interface LoadedLibraryModules {
  PART_LIBRARY: PartLibraryItem[];
  PART_LIBRARY_BY_ID: Record<string, PartLibraryItem>;
  PART_LIBRARY_CATEGORY_ORDER: PartLibraryCategory[];
  PART_LIBRARY_CATEGORY_META: Record<
    PartLibraryCategory,
    { label: string; shortLabel: string; description: string }
  >;
  getCompatiblePartsForVehicle: (
    modelId: BikeModelId,
    options?: { cruiserPowerMode?: 'pedal' | 'electric' }
  ) => VehicleCompatibilitySummary;
}

interface PartLibraryTabProps {
  modelId: BikeModelId;
  collectionView: StudioCollectionView;
  activeLibraryPreviewId: string | null;
  onPreviewPart: (item: PartLibraryItem, mode: 'pedestal' | 'mount') => void;
  onExitPreview: () => void;
  // Integrated Handlebar Rig controls
  handlebarStyle: HandlebarStyleId;
  onChangeHandlebarStyle: (style: HandlebarStyleId) => void;
  handlebarWidthMm: number | null;
  onChangeHandlebarWidthMm: (widthMm: number) => void;
  handlebarGallery: boolean;
  onToggleHandlebarGallery: () => void;
  onExportHandlebarSTL: () => void;
  // Integrated Pre-Made Framebuilding Shells controls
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
  // Integrated Workshop Alignment Fixtures toggle
  showFixtures: boolean;
  onToggleFixtures: () => void;
}

type StatusFilter = 'all' | CompatibilityStatus;

const STATUS_BADGE: Record<
  CompatibilityStatus,
  { label: string; cls: string }
> = {
  compatible: {
    label: 'Fit',
    cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  },
  adapter_needed: {
    label: 'Adapter',
    cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  },
  incompatible: {
    label: 'No Fit',
    cls: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
  },
};

export function PartLibraryTab({
  modelId,
  collectionView,
  activeLibraryPreviewId,
  onPreviewPart,
  onExitPreview,
  handlebarStyle,
  onChangeHandlebarStyle,
  handlebarWidthMm,
  onChangeHandlebarWidthMm,
  handlebarGallery,
  onToggleHandlebarGallery,
  onExportHandlebarSTL,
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
  showFixtures,
  onToggleFixtures,
}: PartLibraryTabProps) {
  const [mods, setMods] = useState<LoadedLibraryModules | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [category, setCategory] = useState<'all' | PartLibraryCategory>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Lazy-load the `part-library` chunk on first open of this tab
  useEffect(() => {
    let alive = true;
    Promise.all([
      import('../../data/partLibrary'),
      import('../../logic/partCompatibility'),
    ])
      .then(([libMod, compatMod]) => {
        if (!alive) return;
        setMods({
          PART_LIBRARY: libMod.PART_LIBRARY,
          PART_LIBRARY_BY_ID: libMod.PART_LIBRARY_BY_ID,
          PART_LIBRARY_CATEGORY_ORDER: libMod.PART_LIBRARY_CATEGORY_ORDER,
          PART_LIBRARY_CATEGORY_META: libMod.PART_LIBRARY_CATEGORY_META,
          getCompatiblePartsForVehicle: compatMod.getCompatiblePartsForVehicle,
        });
      })
      .catch((err: unknown) => {
        if (!alive) return;
        setLoadError(err instanceof Error ? err.message : 'Failed to load Part Library');
      });
    return () => {
      alive = false;
    };
  }, []);

  const cruiserPowerMode: 'pedal' | 'electric' =
    modelId === 'cruiser_02' && collectionView === 'classics' ? 'pedal' : 'electric';

  const summary = useMemo(() => {
    if (!mods) return null;
    return mods.getCompatiblePartsForVehicle(modelId, { cruiserPowerMode });
  }, [mods, modelId, cruiserPowerMode]);

  const filteredEntries = useMemo(() => {
    if (!mods || !summary) return [] as Array<{ item: PartLibraryItem; compat: CompatibilityResult }>;
    const q = query.trim().toLowerCase();
    return summary.results
      .map((compat) => ({
        compat,
        item: mods.PART_LIBRARY_BY_ID[compat.partId],
      }))
      .filter(({ item, compat }) => {
        if (!item) return false;
        if (category !== 'all' && item.category !== category) return false;
        if (statusFilter !== 'all' && compat.status !== statusFilter) return false;
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.shortLabel.toLowerCase().includes(q) ||
          item.summary.toLowerCase().includes(q) ||
          item.tags.some((t) => t.toLowerCase().includes(q)) ||
          (item.openStandard ?? '').toLowerCase().includes(q)
        );
      });
  }, [mods, summary, category, statusFilter, query]);

  const copyScadInclude = (item: PartLibraryItem) => {
    if (!item.scad) return;
    const snippet = `use <ebike_scad/${item.scad.file}>\n${item.scad.moduleName}();`;
    void navigator.clipboard?.writeText(snippet).catch(() => {});
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1600);
  };

  if (loadError) {
    return (
      <div className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
        {loadError}
      </div>
    );
  }

  if (!mods || !summary) {
    return (
      <div className="py-10 flex flex-col items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Loader2 className="w-5 h-5 animate-spin text-orange-500" />
        <span>Loading open-source Part Library…</span>
      </div>
    );
  }

  const recommendedShell = getRecommendedShellForModel(modelId);
  const activeBar = handlebarStyle !== 'stock' ? HANDLEBAR_CATALOG[handlebarStyle] : null;
  const isClassicGate =
    collectionView === 'classics' ||
    modelId === 'rtrike_07' ||
    modelId === 'rtrike_08' ||
    modelId === 'cargo_front_11' ||
    modelId === 'tandem_12';

  return (
    <div className="space-y-2.5 text-xs">
      {/* Active Pedestal Preview Banner */}
      {activeLibraryPreviewId && (
        <div className="p-2 rounded-xl border border-sky-500/40 bg-sky-500/10 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[10px] font-bold text-sky-700 dark:text-sky-300 uppercase">
              Pedestal Preview Active
            </div>
            <div className="text-[11px] font-semibold truncate">
              {mods.PART_LIBRARY_BY_ID[activeLibraryPreviewId]?.name ?? activeLibraryPreviewId}
            </div>
          </div>
          <button
            type="button"
            onClick={onExitPreview}
            className="px-2 py-1 rounded-lg bg-sky-500 text-slate-950 font-bold text-[10px] flex items-center gap-1 shrink-0"
          >
            <X className="w-3 h-3" />
            <span>Back to Bike</span>
          </button>
        </div>
      )}

      {/* Search + Classic 0V Context Note */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search part library"
            placeholder={`Search ${mods.PART_LIBRARY.length} open-source parts…`}
            className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />
        </div>
        {isClassicGate && (
          <div className="px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[10px] text-emerald-700 dark:text-emerald-300">
            Classic Pedal (0V) gate active — electric motors &amp; packs flagged incompatible.
          </div>
        )}
      </div>

      {/* 11-Category Horizontal Chip Strip */}
      <div className="flex items-center gap-1 overflow-x-auto custom-scroll pb-0.5">
        <button
          type="button"
          onClick={() => setCategory('all')}
          className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
            category === 'all'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950'
              : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
          }`}
        >
          All ({mods.PART_LIBRARY.length})
        </button>
        {mods.PART_LIBRARY_CATEGORY_ORDER.map((catId) => {
          const meta = mods.PART_LIBRARY_CATEGORY_META[catId];
          const active = category === catId;
          return (
            <button
              key={catId}
              type="button"
              onClick={() => setCategory(catId)}
              title={meta.description}
              className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/10'
              }`}
            >
              {meta.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Compatibility Status Filter Row */}
      <div className="grid grid-cols-4 gap-1 text-[10px]">
        {(
          [
            { id: 'all', label: `All ${summary.results.length}`, cls: 'bg-slate-900 text-white dark:bg-white dark:text-slate-950' },
            { id: 'compatible', label: `Fit ${summary.compatibleCount}`, cls: 'bg-emerald-500 text-slate-950' },
            { id: 'adapter_needed', label: `Adpt ${summary.adapterCount}`, cls: 'bg-amber-500 text-slate-950' },
            { id: 'incompatible', label: `No ${summary.incompatibleCount}`, cls: 'bg-red-500 text-white' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setStatusFilter(opt.id)}
            aria-pressed={statusFilter === opt.id}
            className={`py-1 px-1 rounded-lg font-semibold tabular-nums transition-colors truncate ${
              statusFilter === opt.id
                ? opt.cls
                : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Specialized Live Controls when browsing Handlebars */}
      {category === 'handlebars' && (
        <div className="p-2.5 rounded-xl bg-orange-500/10 border border-orange-500/30 space-y-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-orange-700 dark:text-orange-300">
              Live Handlebar Rig
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleHandlebarGallery}
                aria-pressed={handlebarGallery}
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold flex items-center gap-1 ${
                  handlebarGallery
                    ? 'bg-orange-500 text-white'
                    : 'bg-white/70 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                }`}
              >
                <LayoutGrid className="w-3 h-3" />
                <span>3×3: {handlebarGallery ? 'ON' : 'OFF'}</span>
              </button>
              {handlebarStyle !== 'stock' && (
                <button
                  type="button"
                  onClick={() => onChangeHandlebarStyle('stock')}
                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200"
                >
                  Stock
                </button>
              )}
            </div>
          </div>

          {activeBar && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold truncate">{activeBar.name}</span>
                <span className="font-mono text-[10px] text-orange-600 dark:text-orange-300 shrink-0">
                  {activeBar.weightGrams}g · Ø{activeBar.clampDiameterMm}
                </span>
              </div>
              <div>
                <div className="flex justify-between text-[10px]">
                  <span>Width</span>
                  <span className="font-mono font-bold">
                    {handlebarWidthMm ?? activeBar.defaultWidthMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  aria-label="Custom handlebar width in mm"
                  min={activeBar.minWidthMm}
                  max={activeBar.maxWidthMm}
                  step={10}
                  value={handlebarWidthMm ?? activeBar.defaultWidthMm}
                  onChange={(e) => onChangeHandlebarWidthMm(Number(e.target.value))}
                  className="w-full accent-orange-500 cursor-pointer"
                />
              </div>
              <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                <span>Rise {activeBar.riseMm}mm</span>
                <span>Reach {activeBar.reachMm}mm</span>
                <span>Drop {activeBar.dropMm}mm</span>
              </div>
              <button
                type="button"
                onClick={onExportHandlebarSTL}
                className="w-full py-1 px-2 rounded-lg text-[10px] font-semibold bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 flex items-center justify-center gap-1"
              >
                <Download className="w-3 h-3" />
                <span>Export {activeBar.shortLabel} STL</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Specialized Live Controls when browsing Pre-Made Framebuilding Shells */}
      {category === 'frame_shells' && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
              Active Shell Rig
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeFrameShellPreset(recommendedShell)}
                className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-emerald-500 text-slate-950 flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>Match Bike</span>
              </button>
              {frameShellPreset !== 'off' && (
                <button
                  type="button"
                  onClick={() => onChangeFrameShellPreset('off')}
                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200"
                >
                  Off
                </button>
              )}
            </div>
          </div>

          {frameShellPreset !== 'off' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-1.5">
                <div className="flex p-0.5 rounded-lg bg-white/70 dark:bg-black/25 border border-slate-200 dark:border-white/10">
                  {(['thick', 'slim'] as const).map((tm) => (
                    <button
                      key={tm}
                      type="button"
                      onClick={() => onChangeFrameShellThickness(tm)}
                      aria-pressed={frameShellThickness === tm}
                      className={`flex-1 py-0.5 rounded text-[10px] font-semibold ${
                        frameShellThickness === tm
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {tm === 'thick' ? 'Thick' : 'Slim'}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onToggleFrameShellShowForks}
                  aria-pressed={frameShellShowForks}
                  className={`py-0.5 px-2 rounded-lg text-[10px] font-semibold border ${
                    frameShellShowForks
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-800 dark:text-sky-200'
                      : 'border-slate-200 dark:border-white/10 text-slate-500'
                  }`}
                >
                  Forks: {frameShellShowForks ? 'ON' : 'OFF'}
                </button>
              </div>

              <div>
                <div className="flex justify-between text-[10px]">
                  <span>Clamshell Bond Split</span>
                  <span className="font-mono font-bold">{frameShellSplitPercent}%</span>
                </div>
                <input
                  type="range"
                  aria-label="Frame shell clamshell split"
                  min={0}
                  max={100}
                  step={1}
                  value={frameShellSplitPercent}
                  onChange={(e) => onChangeFrameShellSplitPercent(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-4 gap-1">
                {(Object.keys(SHELL_MATERIAL_FINISHES) as ShellMaterialFinishId[]).map((fid) => (
                  <button
                    key={fid}
                    type="button"
                    onClick={() => onChangeFrameShellFinish(fid)}
                    aria-pressed={frameShellFinish === fid}
                    className={`py-1 rounded-lg text-[10px] font-semibold border ${
                      frameShellFinish === fid
                        ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                        : 'border-slate-200 dark:border-white/10 bg-white/60 dark:bg-white/5 text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    {SHELL_MATERIAL_FINISHES[fid].label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleFrameShellShowHardware}
                aria-pressed={frameShellShowHardware}
                className={`w-full py-1 px-2 rounded-lg text-[10px] font-semibold border ${
                  frameShellShowHardware
                    ? 'border-amber-500/60 bg-amber-500/15 text-amber-800 dark:text-amber-200'
                    : 'border-slate-200 dark:border-white/10 text-slate-500'
                }`}
              >
                Alloy Hardware Shells: {frameShellShowHardware ? 'ON' : 'OFF'}
              </button>

              <div className="grid grid-cols-4 gap-1">
                {(['left', 'right', 'fork', 'hardware'] as const).map((part) => (
                  <button
                    key={part}
                    type="button"
                    onClick={() => onExportFrameShellSTL(part)}
                    className="py-1 rounded-lg text-[10px] font-semibold bg-white/75 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 flex items-center justify-center gap-0.5 capitalize"
                  >
                    <Download className="w-2.5 h-2.5" />
                    <span>{part === 'hardware' ? 'HW' : part === 'left' ? 'L' : part === 'right' ? 'R' : 'Fork'}</span>
                  </button>
                ))}
              </div>

              <div className="text-[9px] text-slate-600 dark:text-slate-300 font-mono">
                Effective BB mandrel:{' '}
                <strong>{BB_SHELL_LABELS[resolveEffectiveBbShell(frameShellPreset, modelId, cruiserPowerMode)]}</strong>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Specialized Live Control when browsing Fixtures */}
      {category === 'fixtures' && (
        <button
          type="button"
          onClick={onToggleFixtures}
          aria-pressed={showFixtures}
          className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
            showFixtures
              ? 'border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-200'
              : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200'
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>{showFixtures ? 'Hide 80/20 Alignment Fixtures' : 'Show 80/20 Alignment Fixtures'}</span>
        </button>
      )}

      {/* Library Item Cards */}
      <div className="space-y-1.5">
        {filteredEntries.length === 0 ? (
          <p className="text-center text-slate-500 dark:text-slate-400 py-6">
            No parts match this filter.
          </p>
        ) : (
          filteredEntries.map(({ item, compat }) => {
            const expanded = expandedId === item.id;
            const badge = STATUS_BADGE[compat.status];
            const isPreviewed = activeLibraryPreviewId === item.id;
            const canMount = compat.status !== 'incompatible';

            return (
              <div
                key={item.id}
                className={`rounded-xl border transition-colors ${
                  isPreviewed
                    ? 'border-sky-500/70 bg-sky-500/[0.08]'
                    : 'border-slate-200/80 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId((prev) => (prev === item.id ? null : item.id))}
                  className="w-full p-2.5 text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 leading-tight truncate">
                        {item.name}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {item.openStandard ?? item.fabrication.map((m) => m.replace(/_/g, ' ')).join(' / ')} ·{' '}
                        {item.massG >= 1000 ? `${(item.massG / 1000).toFixed(2)}kg` : `${item.massG}g`} · ${item.costUsd}
                      </div>
                    </div>
                    <span
                      className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold uppercase shrink-0 flex items-center gap-0.5 ${badge.cls}`}
                    >
                      {compat.status === 'compatible' ? (
                        <CheckCircle2 className="w-2.5 h-2.5" />
                      ) : compat.status === 'adapter_needed' ? (
                        <AlertTriangle className="w-2.5 h-2.5" />
                      ) : (
                        <XCircle className="w-2.5 h-2.5" />
                      )}
                      {badge.label}
                    </span>
                  </div>
                  {/* Pairing, Shared 1P/2P Platform & Harvested SCAD Badges */}
                  {(compat.pairingBadge ||
                    (item.sharedAcross && item.sharedAcross.length > 1) ||
                    (item.harvestedRefs && item.harvestedRefs.length > 0)) && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {compat.pairingBadge === 'recommended' && (
                        <span className="px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                          Recommended
                        </span>
                      )}
                      {compat.pairingBadge === 'avoid' && (
                        <span className="px-1.5 py-0.5 rounded text-[8.5px] font-bold uppercase bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                          Avoid
                        </span>
                      )}
                      {item.sharedAcross &&
                        item.sharedAcross.includes('rtrike_08') &&
                        item.sharedAcross.includes('model_y_14') && (
                          <span className="px-1.5 py-0.5 rounded text-[8.5px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30">
                            Shared 1P/2P · rtrike_08 ↔ model_y_14
                          </span>
                        )}
                      {item.harvestedRefs && item.harvestedRefs.length > 0 && (
                        <span className="px-1.5 py-0.5 rounded text-[8.5px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                          Harvested SCAD
                        </span>
                      )}
                    </div>
                  )}
                </button>

                {expanded && (
                  <div className="px-2.5 pb-2.5 pt-1 border-t border-slate-200/70 dark:border-white/10 space-y-2 text-[10px]">
                    <p className="text-slate-600 dark:text-slate-300 leading-snug">
                      {item.summary}
                    </p>

                    {/* Key Physical Specs */}
                    <div className="flex flex-wrap gap-1 font-mono text-[9px]">
                      {item.specs.headtubeStandard && item.specs.headtubeStandard !== 'none' && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          {HEADTUBE_SHELL_LABELS[
                            item.specs.headtubeStandard as keyof typeof HEADTUBE_SHELL_LABELS
                          ] ?? item.specs.headtubeStandard}
                        </span>
                      )}
                      {item.specs.bbShell && item.specs.bbShell !== 'none' && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          {BB_SHELL_LABELS[item.specs.bbShell as keyof typeof BB_SHELL_LABELS] ?? item.specs.bbShell}
                        </span>
                      )}
                      {item.specs.dropoutSpacingMm && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          {item.specs.dropoutSpacingMm}mm OLD
                        </span>
                      )}
                      {item.specs.wheelDiameterIn && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          {item.specs.wheelDiameterIn}&quot;
                        </span>
                      )}
                      {item.specs.clampOdMm && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          Ø{item.specs.clampOdMm}mm clamp
                        </span>
                      )}
                      {item.specs.rotorSizeMm && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          {item.specs.rotorSizeMm}mm rotor
                        </span>
                      )}
                      {typeof item.specs.voltageClassV === 'number' && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          {item.specs.voltageClassV}V
                        </span>
                      )}
                      {item.specs.axleStandard && (
                        <span className="px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10">
                          {item.specs.axleStandard.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>

                    {/* Compatibility Reasons & Adapters */}
                    {compat.reasons.length > 0 && (
                      <ul className="space-y-0.5 text-slate-600 dark:text-slate-300">
                        {compat.reasons.map((r) => (
                          <li key={r} className="flex items-start gap-1">
                            <span className="text-slate-400">•</span>
                            <span>{r}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {compat.adapters.length > 0 && (
                      <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 space-y-0.5">
                        <div className="text-[9px] font-bold uppercase text-amber-700 dark:text-amber-300">
                          Required Adapter{compat.adapters.length > 1 ? 's' : ''}
                        </div>
                        {compat.adapters.map((ad) => (
                          <div key={ad.name} className="text-[10px]">
                            <strong>{ad.name}</strong> ({ad.dimensions}) · +${ad.estCostUsd} · +{ad.estMassG}g
                          </div>
                        ))}
                      </div>
                    )}

                    {item.harvestedRefs && item.harvestedRefs.length > 0 && (
                      <div className="p-1.5 rounded-lg bg-amber-500/10 border border-amber-500/25 font-mono text-[8.5px] text-amber-800 dark:text-amber-200 space-y-0.5">
                        <div className="font-sans font-bold uppercase text-[8px]">
                          Harvested Archive Refs
                        </div>
                        {item.harvestedRefs.map((refPath) => (
                          <div key={refPath} className="truncate">
                            {refPath}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* OpenSCAD Reference + Copy Include */}
                    {item.scad && (
                      <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-slate-200/60 dark:bg-black/30 font-mono text-[9px]">
                        <span className="truncate text-slate-700 dark:text-slate-300">
                          {item.scad.file} :: {item.scad.moduleName}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyScadInclude(item)}
                          className="px-1.5 py-0.5 rounded bg-white/80 dark:bg-white/10 text-slate-700 dark:text-slate-200 flex items-center gap-0.5 shrink-0"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-2.5 h-2.5 text-emerald-500" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-2.5 h-2.5" />
                              <span>SCAD</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {/* 3D Preview & Mount Actions */}
                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onPreviewPart(item, 'pedestal')}
                        className="py-1.5 px-2 rounded-lg font-semibold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 hover:bg-sky-500/25 flex items-center justify-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Pedestal</span>
                      </button>
                      <button
                        type="button"
                        disabled={!canMount}
                        onClick={() => onPreviewPart(item, 'mount')}
                        title={
                          canMount
                            ? 'Mount or preview on active bike'
                            : 'Incompatible with current vehicle'
                        }
                        className="py-1.5 px-2 rounded-lg font-semibold bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                      >
                        <Box className="w-3 h-3" />
                        <span>{item.preview.mode === 'mount_existing_rig' ? 'Mount' : 'Fit Check'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
