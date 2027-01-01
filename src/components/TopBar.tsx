import { Bike, ChevronDown, Flame, Leaf, Sparkles, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  COLLECTION_VIEW_ORDER,
  STUDIO_COLLECTION_VIEWS,
} from '../data/models';
import type {
  BikeModelId,
  ShowcaseMode,
  StudioCollectionView,
} from '../types/studio';

interface TopBarProps {
  activeView: StudioCollectionView;
  activeModel: BikeModelId;
  activeShowcase: ShowcaseMode;
  onSelectView: (view: StudioCollectionView) => void;
  onSelectModel: (modelId: BikeModelId, targetView?: StudioCollectionView) => void;
  onSelectShowcase: (showcase: ShowcaseMode) => void;
}

const DESKTOP_CLASSIC_SHORT: Partial<Record<BikeModelId, string>> = {
  road_aero_13: 'Road Bike',
  rtrike_08: 'Recumbent',
  cargo_front_11: 'Long-John',
  tandem_12: 'Tandem',
  rtrike_07: 'Trail Trike',
};

export function TopBar({
  activeView,
  activeModel,
  activeShowcase,
  onSelectView,
  onSelectModel,
  onSelectShowcase,
}: TopBarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [oneLastOpen, setOneLastOpen] = useState(false);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const oneLastRef = useRef<HTMLDivElement | null>(null);

  const viewCfg = STUDIO_COLLECTION_VIEWS[activeView];
  const extraItems = viewCfg.extraItems ?? [];
  const allItems = [...viewCfg.items, ...extraItems];
  const activeExtra = extraItems.find((item) => item.modelId === activeModel);
  const activeEntry = allItems.find((item) => item.modelId === activeModel) ?? viewCfg.items[0];
  const isWheelShowcaseActive =
    activeShowcase === 'hubless_wheel' || activeModel === 'wheel_00';

  useEffect(() => {
    if (!moreOpen && !pickerOpen && !oneLastOpen) return;
    const onDown = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) setMoreOpen(false);
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) setPickerOpen(false);
      if (oneLastRef.current && !oneLastRef.current.contains(e.target as Node)) setOneLastOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMoreOpen(false);
        setPickerOpen(false);
        setOneLastOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [moreOpen, pickerOpen, oneLastOpen]);

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14 px-2 sm:px-4 flex items-center justify-between gap-1.5 sm:gap-2 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/95 text-slate-900 dark:text-slate-100 backdrop-blur-md">
      {/* Left: Brand (Zap reserved for Sparky!) + 3 Collection Views */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-orange-500 text-white shrink-0 shadow-sm">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </span>
          <span className="hidden sm:inline font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
            Sparky
          </span>
        </div>

        <nav
          aria-label="Sparky Collection Views"
          className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10"
        >
          {COLLECTION_VIEW_ORDER.map((viewId) => {
            const cfg = STUDIO_COLLECTION_VIEWS[viewId];
            const isSelected = activeView === viewId && activeShowcase === 'none';
            return (
              <button
                key={viewId}
                type="button"
                onClick={() => {
                  onSelectView(viewId);
                  setMoreOpen(false);
                  setPickerOpen(false);
                  setOneLastOpen(false);
                }}
                aria-pressed={isSelected}
                title={cfg.description}
                className={`px-1.5 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                  isSelected
                    ? viewId === 'classics'
                      ? 'bg-emerald-500 text-slate-950 shadow-sm'
                      : viewId === 'ebikes'
                        ? 'bg-sky-500 text-slate-950 shadow-sm'
                        : 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {viewId === 'classics' ? (
                  <Leaf className="w-3 h-3 hidden md:inline" />
                ) : viewId === 'ebikes' ? (
                  <Bike className="w-3 h-3 hidden md:inline" />
                ) : (
                  <Flame className="w-3 h-3 hidden md:inline" />
                )}
                <span className="hidden lg:inline">{cfg.label}</span>
                <span className="lg:hidden">
                  {viewId === 'emotos_velomobiles' ? 'Motos' : cfg.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right Cluster: Vehicle Strip (>=1280px) or Dropdown (<1280px) + Persistent "One Last Thing" Dropdown */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
        {/* Desktop ≥1280px: Inline vehicle strip (5 Classics, flat 5 E-Bikes, 2 Motos/Velo) */}
        <nav
          aria-label={`${viewCfg.label} Vehicle Selector`}
          className="hidden xl:flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 shrink-0"
        >
          {viewCfg.items.map((item) => {
            const isActive = activeShowcase === 'none' && activeModel === item.modelId;
            const label =
              activeView === 'classics'
                ? DESKTOP_CLASSIC_SHORT[item.modelId] ?? item.label
                : item.label;
            return (
              <button
                key={`${activeView}-${item.modelId}`}
                type="button"
                onClick={() => {
                  onSelectModel(item.modelId, activeView);
                  setMoreOpen(false);
                }}
                aria-pressed={isActive}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            );
          })}

          {extraItems.length > 0 && activeExtra && (
            <div ref={moreRef} className="relative shrink-0">
              <button
                type="button"
                onClick={() => setMoreOpen((v) => !v)}
                aria-expanded={moreOpen}
                aria-haspopup="menu"
                className="px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap bg-amber-500 text-slate-950 shadow-sm"
              >
                <span>{activeExtra.label}</span>
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              {moreOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141821] shadow-2xl p-1.5 z-50"
                >
                  {extraItems.map((item) => (
                    <button
                      key={item.modelId}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectModel(item.modelId, activeView);
                        setMoreOpen(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-orange-500 text-white flex items-center justify-between gap-2"
                    >
                      <span>{item.label}</span>
                      <span className="text-[9px] font-mono opacity-80">HUB</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </nav>

        {/* <1280px & Mobile: Adaptive Vehicle Dropdown Picker */}
        <div ref={pickerRef} className="relative xl:hidden min-w-0 shrink">
          <button
            type="button"
            onClick={() => {
              setPickerOpen((v) => !v);
              setOneLastOpen(false);
            }}
            aria-expanded={pickerOpen}
            aria-haspopup="menu"
            aria-label="Select vehicle model"
            className={`px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold shadow-sm flex items-center gap-1 max-w-[116px] sm:max-w-[180px] ${
              activeShowcase === 'hubless_wheel'
                ? 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-100'
                : 'bg-orange-500 text-white'
            }`}
          >
            <span className="truncate">
              {activeShowcase === 'hubless_wheel' ? 'Vehicles' : activeEntry.mobileLabel}
            </span>
            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
          </button>

          {pickerOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141821] shadow-2xl p-1.5 z-50 space-y-1"
            >
              <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                {viewCfg.label}
              </div>
              {viewCfg.items.map((item) => {
                const isActive = activeShowcase === 'none' && activeModel === item.modelId;
                return (
                  <button
                    key={`${activeView}-dd-${item.modelId}`}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectModel(item.modelId, activeView);
                      setPickerOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      isActive
                        ? 'bg-orange-500 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <span className="truncate">{item.label}</span>
                    {item.badge && (
                      <span
                        className={`text-[9px] font-mono px-1 rounded shrink-0 ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : 'bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Persistent "One Last Thing" Wheel Showcase Dropdown (Desktop & Mobile!) */}
        <div ref={oneLastRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => {
              setOneLastOpen((v) => !v);
              setPickerOpen(false);
            }}
            aria-expanded={oneLastOpen}
            aria-haspopup="menu"
            aria-label="One Last Thing wheel showcases"
            className={`px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold border flex items-center gap-1 transition-colors whitespace-nowrap ${
              isWheelShowcaseActive
                ? 'border-amber-500 bg-amber-500 text-slate-950 shadow-sm'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 hover:bg-amber-500/20'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">One Last Thing</span>
            <ChevronDown className="w-3 h-3 shrink-0" />
          </button>

          {oneLastOpen && (
            <div
              role="menu"
              aria-label="One Last Thing"
              className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-amber-500/40 bg-white dark:bg-[#141821] shadow-2xl p-1.5 z-50 space-y-1"
            >
              <div className="px-2 py-1 text-[9px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                One Last Thing — Wheel Architecture
              </div>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelectModel('wheel_00', 'ebikes');
                  setOneLastOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors ${
                  activeShowcase === 'none' && activeModel === 'wheel_00'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <div className="font-semibold">Structural Battery Wheel</div>
                <div
                  className={`text-[10px] ${
                    activeShowcase === 'none' && activeModel === 'wheel_00'
                      ? 'text-slate-900/80'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  20×4&quot; CF/Si rim-wall pack · 18-slot hub
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelectShowcase('hubless_wheel');
                  setOneLastOpen(false);
                }}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors ${
                  activeShowcase === 'hubless_wheel'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/10'
                }`}
              >
                <div className="font-semibold">Hubless Moto Wheel Design</div>
                <div
                  className={`text-[10px] ${
                    activeShowcase === 'hubless_wheel'
                      ? 'text-slate-900/80'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  400V direct-drive donut · exploded showcase
                </div>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
