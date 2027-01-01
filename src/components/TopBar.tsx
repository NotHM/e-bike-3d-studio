import { ChevronDown, Zap } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { MODEL_META, PRIMARY_MODEL_ORDER, SECONDARY_MODEL_ORDER } from '../data/models';
import type { BikeModelId } from '../types/studio';

interface TopBarProps {
  activeModel: BikeModelId;
  onSelectModel: (modelId: BikeModelId) => void;
}

export function TopBar({ activeModel, onSelectModel }: TopBarProps) {
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const activeIsSecondary = SECONDARY_MODEL_ORDER.includes(activeModel);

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
    <header className="fixed top-0 left-0 right-0 z-30 h-14 px-3 sm:px-5 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/95 text-slate-900 dark:text-slate-100">
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-orange-500 text-white shrink-0 shadow-sm">
          <Zap className="w-3.5 h-3.5 fill-current" />
        </span>
        <span className="font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
          Sparky
        </span>
      </div>

      <nav
        aria-label="E-Bike Model Selector"
        className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10"
      >
        <div className="flex items-center gap-1 overflow-x-auto custom-scroll max-w-[64vw] sm:max-w-[70vw]">
          {PRIMARY_MODEL_ORDER.map((id) => {
            const meta = MODEL_META[id];
            const isActive = activeModel === id;
            return (
              <button
                key={id}
                type="button"
                title={meta.shortName}
                onClick={() => {
                  onSelectModel(id);
                  setMoreOpen(false);
                }}
                aria-pressed={isActive}
                className={`px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-orange-500 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="hidden sm:inline">{meta.tabLabel}</span>
                <span className="sm:hidden">{meta.mobileLabel}</span>
              </button>
            );
          })}
        </div>

        <div ref={menuRef} className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            aria-haspopup="menu"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
              activeIsSecondary
                ? 'bg-orange-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <span>
              {activeIsSecondary ? MODEL_META[activeModel].tabLabel : `More (${SECONDARY_MODEL_ORDER.length})`}
            </span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          {moreOpen && (
            <div
              role="menu"
              className="absolute right-0 top-full mt-2 w-48 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141821] shadow-2xl p-1.5 z-50"
            >
              {SECONDARY_MODEL_ORDER.map((id) => {
                const meta = MODEL_META[id];
                const isActive = activeModel === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectModel(id);
                      setMoreOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-orange-500 text-white'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                    }`}
                  >
                    <div>{meta.tabLabel}</div>
                    <div
                      className={`text-[10px] font-normal truncate ${
                        isActive ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {meta.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </nav>
    </header>
  );
}
