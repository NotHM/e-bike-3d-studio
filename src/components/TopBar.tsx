import { Bike, ChevronDown, Leaf, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  COLLECTION_VIEW_ORDER,
  STUDIO_COLLECTION_VIEWS,
} from '../data/models';
import type { BikeModelId, StudioCollectionView } from '../types/studio';

interface TopBarProps {
  activeView: StudioCollectionView;
  activeModel: BikeModelId;
  onSelectView: (view: StudioCollectionView) => void;
  onSelectModel: (modelId: BikeModelId, targetView?: StudioCollectionView) => void;
}

export function TopBar({
  activeView,
  activeModel,
  onSelectView,
  onSelectModel,
}: TopBarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const viewCfg = STUDIO_COLLECTION_VIEWS[activeView];
  const extraItems = viewCfg.extraItems ?? [];
  const activeExtra = extraItems.find((item) => item.modelId === activeModel);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [moreOpen]);

  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14 px-2.5 sm:px-4 flex items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/95 text-slate-900 dark:text-slate-100">
      {/* Left: Brand + 3 Curated Collection Views */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-orange-500 text-white shrink-0 shadow-sm">
            <Zap className="w-3.5 h-3.5 fill-current" />
          </span>
          <span className="font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
            Sparky
          </span>
        </div>

        <nav
          aria-label="Sparky Collection Views"
          className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10"
        >
          {COLLECTION_VIEW_ORDER.map((viewId) => {
            const cfg = STUDIO_COLLECTION_VIEWS[viewId];
            const isSelected = activeView === viewId;
            return (
              <button
                key={viewId}
                type="button"
                onClick={() => {
                  onSelectView(viewId);
                  setMoreOpen(false);
                }}
                aria-pressed={isSelected}
                title={cfg.description}
                className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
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
                  <Zap className="w-3 h-3 hidden md:inline" />
                )}
                <span className="hidden lg:inline">{cfg.label}</span>
                <span className="lg:hidden">{cfg.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Right: Vehicles in Active Collection View */}
      <nav
        aria-label={`${viewCfg.label} Vehicle Selector`}
        className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 min-w-0"
      >
        <div className="flex items-center gap-1 overflow-x-auto custom-scroll max-w-[44vw] sm:max-w-[50vw]">
          {viewCfg.items.map((item) => {
            const isActive = activeModel === item.modelId;
            return (
              <button
                key={`${activeView}-${item.modelId}`}
                type="button"
                onClick={() => {
                  onSelectModel(item.modelId, activeView);
                  setMoreOpen(false);
                }}
                aria-pressed={isActive}
                className={`px-2.5 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">{item.label}</span>
                <span className="sm:hidden">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>

        {extraItems.length > 0 && (
          <div ref={menuRef} className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMoreOpen((v) => !v)}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`px-2 py-1 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                activeExtra
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>{activeExtra ? activeExtra.label : `More (${extraItems.length})`}</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141821] shadow-2xl p-1.5 z-50"
              >
                {extraItems.map((item) => {
                  const isActive = activeModel === item.modelId;
                  return (
                    <button
                      key={item.modelId}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        onSelectModel(item.modelId, activeView);
                        setMoreOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        isActive
                          ? 'bg-orange-500 text-white'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  );
}
