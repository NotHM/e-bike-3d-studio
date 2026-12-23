import {
  ChevronDown,
  ChevronUp,
  Cog,
  Compass,
  Download,
  Grid,
  Lightbulb,
  RotateCw,
  Sun,
  Moon,
  Users,
} from 'lucide-react';
import { CAMERA_PRESETS } from '../data/models';
import type { CameraPreset } from '../types/studio';

interface ControlDockProps {
  activeView: CameraPreset;
  onSelectView: (view: CameraPreset) => void;
  twoSeaterMode: boolean;
  onSetTwoSeater: (twoSeater: boolean) => void;
  steerDeg: number;
  onSteerChange: (deg: number) => void;
  lightsOn: boolean;
  onToggleLights: () => void;
  driveActive: boolean;
  onToggleDrive: () => void;
  autoRotate: boolean;
  onToggleAutoRotate: () => void;
  wireframeMode: boolean;
  onToggleWireframe: () => void;
  studioBright: boolean;
  onToggleStudioTheme: () => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onExportGLB?: () => void;
}

export function ControlDock({
  activeView,
  onSelectView,
  twoSeaterMode,
  onSetTwoSeater,
  steerDeg,
  onSteerChange,
  lightsOn,
  onToggleLights,
  driveActive,
  onToggleDrive,
  autoRotate,
  onToggleAutoRotate,
  wireframeMode,
  onToggleWireframe,
  studioBright,
  onToggleStudioTheme,
  collapsed,
  onToggleCollapsed,
  onExportGLB,
}: ControlDockProps) {
  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-20 max-w-[96vw] flex flex-col items-center pointer-events-none">
      <button
        type="button"
        onClick={onToggleCollapsed}
        aria-expanded={!collapsed}
        className="pointer-events-auto mb-1.5 px-3 py-1 rounded-lg border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-700 dark:text-slate-300 text-[11px] font-semibold shadow-md flex items-center gap-1.5 whitespace-nowrap"
      >
        <span>{collapsed ? 'Show Controls' : 'Hide Controls'}</span>
        {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
      </button>

      {!collapsed && (
        <div className="pointer-events-auto flex flex-col items-center gap-1.5 max-w-[95vw]">
          {/* Seat Subview (1P Solo vs 2P Extended over rear wheel) & Active Turning Bar */}
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-lg px-2.5 py-1.5 flex items-center gap-2 overflow-x-auto custom-scroll max-w-[94vw]">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-white/5 p-0.5 rounded-lg shrink-0">
              <button
                type="button"
                onClick={() => onSetTwoSeater(false)}
                aria-pressed={!twoSeaterMode}
                className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  !twoSeaterMode
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                1P Solo
              </button>
              <button
                type="button"
                onClick={() => onSetTwoSeater(true)}
                aria-pressed={twoSeaterMode}
                title="2-person extended seat over rear wheel with diagonal supports"
                className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                  twoSeaterMode
                    ? 'bg-orange-500 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                }`}
              >
                <Users className="w-3 h-3" />
                <span>2P Extended (2 People)</span>
              </button>
            </div>

            <div className="w-px h-4 bg-slate-200 dark:bg-white/15 shrink-0" />

            <div className="flex items-center gap-1.5 shrink-0">
              <Compass className="w-3.5 h-3.5 text-orange-500" />
              <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                Turn
              </span>
              <button
                type="button"
                onClick={() => onSteerChange(24)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  steerDeg > 4
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                }`}
              >
                Left
              </button>
              <input
                type="range"
                aria-label="Steering turn angle"
                min={-30}
                max={30}
                step={1}
                value={steerDeg}
                onChange={(e) => onSteerChange(Number(e.target.value))}
                className="w-24 sm:w-28 accent-orange-500 cursor-pointer"
              />
              <button
                type="button"
                onClick={() => onSteerChange(-24)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
                  steerDeg < -4
                    ? 'bg-orange-500 text-white'
                    : 'bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-white/15'
                }`}
              >
                Right
              </button>
              <button
                type="button"
                onClick={() => onSteerChange(0)}
                className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/15 min-w-[40px]"
                title="Center steering"
              >
                {steerDeg === 0 ? '0°' : steerDeg > 0 ? `${steerDeg}°L` : `${Math.abs(steerDeg)}°R`}
              </button>
            </div>
          </div>

          <div
            role="toolbar"
            aria-label="3D Viewport Controls"
            className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-900 dark:text-slate-100 shadow-2xl px-2.5 py-2 flex items-center gap-1.5 overflow-x-auto custom-scroll max-w-[94vw]"
          >
            {/* Camera View Presets */}
            {CAMERA_PRESETS.map((preset) => {
              const isActive = activeView === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onSelectView(preset.id)}
                  aria-pressed={isActive}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-orange-500 text-white'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}

            <div className="w-px h-5 bg-slate-200 dark:bg-white/15 mx-1 shrink-0" />

            <button
              type="button"
              onClick={onToggleLights}
              aria-pressed={lightsOn}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                lightsOn
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Lights</span>
            </button>

            <button
              type="button"
              onClick={onToggleDrive}
              aria-pressed={driveActive}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                driveActive
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Cog className="w-3.5 h-3.5" />
              <span>Drive</span>
            </button>

            <button
              type="button"
              onClick={onToggleAutoRotate}
              aria-pressed={autoRotate}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                autoRotate
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Orbit</span>
            </button>

            <button
              type="button"
              onClick={onToggleWireframe}
              aria-pressed={wireframeMode}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                wireframeMode
                  ? 'bg-orange-500 text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              <span>Wire</span>
            </button>

            <button
              type="button"
              onClick={onToggleStudioTheme}
              aria-pressed={studioBright}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                studioBright
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10'
              }`}
            >
              {studioBright ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{studioBright ? 'Dark Studio' : 'Bright Studio'}</span>
            </button>

            {onExportGLB && (
              <button
                type="button"
                onClick={onExportGLB}
                title="Export active 3D model as GLB"
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <Download className="w-3.5 h-3.5" />
                <span>GLB</span>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
