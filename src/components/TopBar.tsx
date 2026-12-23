import { MODEL_META, MODEL_ORDER } from '../data/models';
import type { BikeModelId } from '../types/studio';

interface TopBarProps {
  activeModel: BikeModelId;
  onSelectModel: (modelId: BikeModelId) => void;
}

export function TopBar({ activeModel, onSelectModel }: TopBarProps) {
  return (
    <header className="fixed top-0 left-0 right-0 z-30 h-14 px-3 sm:px-5 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/95 text-slate-900 dark:text-slate-100">
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <span className="font-display text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
          E-Bike 3D Studio
        </span>
      </div>

      <nav
        aria-label="E-Bike Model Selector"
        className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 overflow-x-auto custom-scroll max-w-[78vw]"
      >
        {MODEL_ORDER.map((id) => {
          const meta = MODEL_META[id];
          const isActive = activeModel === id;
          return (
            <button
              key={id}
              type="button"
              title={meta.shortName}
              onClick={() => onSelectModel(id)}
              aria-pressed={isActive}
              className={`px-2.5 lg:px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {meta.tabLabel}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
