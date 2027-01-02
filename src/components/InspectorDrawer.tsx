import {
  Layers,
  Package,
  SlidersHorizontal,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type { PartLibraryItem } from '../data/partLibrary';
import type { PaintShopConfig } from '../logic/frameGeometry';
import type {
  FrameShellPresetId,
  ShellMaterialFinishId,
} from '../logic/frameShellPresets';
import type { HandlebarStyleId } from '../logic/handlebarCatalog';
import type { VehicleBuildArchitecture } from '../logic/minimalistBom';
import type {
  FitAdjustments,
  RiderMeasurements,
} from '../logic/riderErgonomics';
import type { MoldViewMode } from '../three/moldTooling';
import type {
  BikeModelId,
  BikePartMeta,
  CollisionFeedback,
  DragAxisMode,
  FrameStructuralReport,
  GeometricCollisionHotspot,
  MoldMaterialTier,
  ShellThicknessMode,
  ShowcaseMode,
  StudioCollectionView,
  VehicleMassReport,
  VisualEffectsConfig,
} from '../types/studio';
import { BikeFitTab } from './inspector/BikeFitTab';
import { BuildTab, type BuildSubTab, type RuntimeQualitySnapshot } from './inspector/BuildTab';
import { PartLibraryTab } from './inspector/PartLibraryTab';
import { PartsTab } from './inspector/PartsTab';

export type InspectorTab = 'fit' | 'parts' | 'library' | 'build';

interface InspectorDrawerProps {
  modelId: BikeModelId;
  collectionView: StudioCollectionView;
  activeShowcase: ShowcaseMode;
  isOpen: boolean;
  onToggleOpen: () => void;
  activeTab: InspectorTab;
  onChangeTab: (tab: InspectorTab) => void;
  buildSubTab: BuildSubTab;
  onChangeBuildSubTab: (sub: BuildSubTab) => void;
  // Parts tab
  parts: BikePartMeta[];
  selectedPartId: string | null;
  onSelectPart: (partId: string | null) => void;
  onToggleVisibility: (partId: string) => void;
  explodePercent: number;
  dragAxisMode: DragAxisMode;
  onResetPartMove: (partId: string) => void;
  onNudgePart: (partId: string, dx: number, dy: number, dz: number) => void;
  collisionFeedback: CollisionFeedback | null;
  onExportPartSTL: (partId: string) => void;
  // Bike Fit tab
  twoSeaterMode: boolean;
  riderPreview: boolean;
  onToggleRiderPreview: () => void;
  riderMeasurements: RiderMeasurements;
  onChangeRiderMeasurements: (next: RiderMeasurements) => void;
  posture01: number;
  onChangePosture01: (next: number) => void;
  passengerHeightCm: number;
  onChangePassengerHeightCm: (cm: number) => void;
  fitAdjustments: FitAdjustments;
  onChangeFitAdjustments: (next: FitAdjustments) => void;
  onResetSavedFitProfile: () => void;
  // Part Library tab
  activeLibraryPreviewId: string | null;
  onPreviewLibraryPart: (item: PartLibraryItem, mode: 'pedestal' | 'mount') => void;
  onExitLibraryPreview: () => void;
  handlebarStyle: HandlebarStyleId;
  onChangeHandlebarStyle: (style: HandlebarStyleId) => void;
  handlebarWidthMm: number | null;
  onChangeHandlebarWidthMm: (widthMm: number) => void;
  handlebarGallery: boolean;
  onToggleHandlebarGallery: () => void;
  onExportHandlebarSTL: () => void;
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
  showFixtures: boolean;
  onToggleFixtures: () => void;
  // Build tab
  paintConfig: PaintShopConfig;
  onChangePaintConfig: (next: PaintShopConfig) => void;
  showBespokeBag: boolean;
  onToggleBespokeBag: () => void;
  moldViewMode: MoldViewMode;
  onChangeMoldViewMode: (mode: MoldViewMode) => void;
  moldMaterialTier: MoldMaterialTier;
  onChangeMoldMaterialTier: (tier: MoldMaterialTier) => void;
  moldSplitPercent: number;
  onChangeMoldSplitPercent: (pct: number) => void;
  moldTileSeams: boolean;
  onToggleMoldTileSeams: () => void;
  buildArchitecture: VehicleBuildArchitecture;
  onChangeBuildArchitecture: (arch: VehicleBuildArchitecture) => void;
  visualEffects: VisualEffectsConfig;
  onChangeVisualEffects: (next: VisualEffectsConfig) => void;
  wasmReady: boolean;
  massReport: VehicleMassReport | null;
  structuralReport: FrameStructuralReport | null;
  collisionHotspots?: GeometricCollisionHotspot[];
  runtimeQuality?: RuntimeQualitySnapshot | null;
  onExportGLB: () => void;
  onExportMoldHalfSTL: (half: 'left' | 'right') => void;
  onExportEditablePaths: (format: 'skeleton_dxf' | 'crease_dxf' | 'paths_json' | 'rib_gcode') => void;
  onExportMaker2d: (format: 'dxf' | 'svg', kerfMm: number, cncBitDiaMm: number) => void;
  onResetAllBuild: () => void;
}

const TABS: { id: InspectorTab; label: string; icon: typeof User; activeCls: string }[] = [
  { id: 'fit', label: 'Bike Fit', icon: User, activeCls: 'bg-violet-500 text-white shadow-sm' },
  { id: 'parts', label: 'Parts', icon: Layers, activeCls: 'bg-orange-500 text-white shadow-sm' },
  { id: 'library', label: 'Library', icon: Package, activeCls: 'bg-emerald-500 text-slate-950 shadow-sm' },
  { id: 'build', label: 'Build', icon: Wrench, activeCls: 'bg-sky-500 text-slate-950 shadow-sm' },
];

export function InspectorDrawer(props: InspectorDrawerProps) {
  const {
    isOpen,
    onToggleOpen,
    activeTab,
    onChangeTab,
    parts,
    activeLibraryPreviewId,
  } = props;

  const activeDotCls =
    activeTab === 'fit'
      ? 'bg-violet-500'
      : activeTab === 'parts'
        ? 'bg-orange-500'
        : activeTab === 'library'
          ? 'bg-emerald-500'
          : 'bg-sky-500';

  return (
    <>
      {/* Single Compact Top-Right Trigger Pill (zero competing pills!) */}
      <div className="fixed top-[62px] sm:top-16 right-3 sm:right-4 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={onToggleOpen}
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Close Inspector Drawer' : 'Open Inspector Drawer'}
          className={`px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border shadow-lg flex items-center gap-1.5 transition-colors whitespace-nowrap ${
            isOpen
              ? 'border-slate-900 dark:border-white bg-slate-900 text-white dark:bg-white dark:text-slate-950'
              : 'border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#11141b]/92 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#191d27]'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${activeDotCls}`} />
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Inspector</span>
          <span
            className={`font-mono text-[10px] px-1 rounded ${
              isOpen
                ? 'bg-white/20 dark:bg-black/15'
                : 'bg-orange-500/15 text-orange-600 dark:text-orange-400'
            }`}
          >
            {parts.length}
          </span>
          {activeLibraryPreviewId && !isOpen && (
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
          )}
        </button>
      </div>

      {/* Unified Drawer (Desktop Right Sidebar 344px | Mobile Bottom Sheet 62vh) */}
      {isOpen && (
        <aside
          aria-label="Vehicle Inspector Drawer"
          className="fixed z-30 pointer-events-auto border border-slate-200 dark:border-white/10 bg-white/97 dark:bg-[#11141b]/96 text-slate-900 dark:text-slate-100 shadow-2xl backdrop-blur-md flex flex-col overflow-hidden inset-x-0 bottom-0 h-[62vh] rounded-t-2xl sm:inset-auto sm:top-[108px] sm:right-4 sm:w-[344px] sm:h-auto sm:max-h-[calc(100vh-180px)] sm:rounded-2xl"
        >
          {/* Mobile drag handle indicator */}
          <div className="sm:hidden flex justify-center pt-1.5 pb-0.5 shrink-0">
            <div className="w-10 h-1 rounded-full bg-slate-300 dark:bg-white/20" />
          </div>

          {/* 4-Tab Single-Row Segmented Bar + Close */}
          <div className="px-2 pt-2 pb-1.5 border-b border-slate-200 dark:border-white/10 bg-slate-50/80 dark:bg-white/[0.03] flex items-center gap-1.5 shrink-0">
            <div className="flex-1 grid grid-cols-4 gap-1" role="tablist" aria-label="Inspector Tabs">
              {TABS.map(({ id, label, icon: Icon, activeCls }) => {
                const active = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChangeTab(id)}
                    className={`py-1.5 px-1 rounded-lg text-[10px] font-semibold flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                      active
                        ? activeCls
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={onToggleOpen}
              title="Close Inspector (Esc)"
              aria-label="Close Inspector"
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/10 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Scrollable Active Tab Body */}
          <div className="flex-1 p-3 overflow-y-auto custom-scroll">
            {activeTab === 'fit' && (
              <BikeFitTab
                modelId={props.activeShowcase === 'hubless_wheel' ? 'wheel_00' : props.modelId}
                twoSeaterMode={props.twoSeaterMode}
                riderPreview={props.riderPreview}
                onToggleRiderPreview={props.onToggleRiderPreview}
                riderMeasurements={props.riderMeasurements}
                onChangeRiderMeasurements={props.onChangeRiderMeasurements}
                posture01={props.posture01}
                onChangePosture01={props.onChangePosture01}
                passengerHeightCm={props.passengerHeightCm}
                onChangePassengerHeightCm={props.onChangePassengerHeightCm}
                fitAdjustments={props.fitAdjustments}
                onChangeFitAdjustments={props.onChangeFitAdjustments}
                handlebarStyle={props.handlebarStyle}
                structuralReport={props.structuralReport}
                collisionHotspots={props.collisionHotspots}
                onResetSavedProfile={props.onResetSavedFitProfile}
              />
            )}

            {activeTab === 'parts' && (
              <PartsTab
                modelId={props.modelId}
                collectionView={props.collectionView}
                parts={props.parts}
                selectedPartId={props.selectedPartId}
                onSelectPart={props.onSelectPart}
                onToggleVisibility={props.onToggleVisibility}
                explodePercent={props.explodePercent}
                dragAxisMode={props.dragAxisMode}
                onResetPartMove={props.onResetPartMove}
                onNudgePart={props.onNudgePart}
                collisionFeedback={props.collisionFeedback}
                onExportSTL={props.onExportPartSTL}
              />
            )}

            {activeTab === 'library' && (
              <PartLibraryTab
                modelId={props.modelId}
                collectionView={props.collectionView}
                activeLibraryPreviewId={props.activeLibraryPreviewId}
                onPreviewPart={props.onPreviewLibraryPart}
                onExitPreview={props.onExitLibraryPreview}
                handlebarStyle={props.handlebarStyle}
                onChangeHandlebarStyle={props.onChangeHandlebarStyle}
                handlebarWidthMm={props.handlebarWidthMm}
                onChangeHandlebarWidthMm={props.onChangeHandlebarWidthMm}
                handlebarGallery={props.handlebarGallery}
                onToggleHandlebarGallery={props.onToggleHandlebarGallery}
                onExportHandlebarSTL={props.onExportHandlebarSTL}
                frameShellPreset={props.frameShellPreset}
                onChangeFrameShellPreset={props.onChangeFrameShellPreset}
                frameShellFinish={props.frameShellFinish}
                onChangeFrameShellFinish={props.onChangeFrameShellFinish}
                frameShellSplitPercent={props.frameShellSplitPercent}
                onChangeFrameShellSplitPercent={props.onChangeFrameShellSplitPercent}
                frameShellShowHardware={props.frameShellShowHardware}
                onToggleFrameShellShowHardware={props.onToggleFrameShellShowHardware}
                frameShellShowForks={props.frameShellShowForks}
                onToggleFrameShellShowForks={props.onToggleFrameShellShowForks}
                frameShellThickness={props.frameShellThickness}
                onChangeFrameShellThickness={props.onChangeFrameShellThickness}
                onExportFrameShellSTL={props.onExportFrameShellSTL}
                showFixtures={props.showFixtures}
                onToggleFixtures={props.onToggleFixtures}
              />
            )}

            {activeTab === 'build' && (
              <BuildTab
                modelId={props.modelId}
                activeShowcase={props.activeShowcase}
                twoSeaterMode={props.twoSeaterMode}
                subTab={props.buildSubTab}
                onChangeSubTab={props.onChangeBuildSubTab}
                fitAdjustments={props.fitAdjustments}
                paintConfig={props.paintConfig}
                onChangePaintConfig={props.onChangePaintConfig}
                showBespokeBag={props.showBespokeBag}
                onToggleBespokeBag={props.onToggleBespokeBag}
                moldViewMode={props.moldViewMode}
                onChangeMoldViewMode={props.onChangeMoldViewMode}
                moldMaterialTier={props.moldMaterialTier}
                onChangeMoldMaterialTier={props.onChangeMoldMaterialTier}
                moldSplitPercent={props.moldSplitPercent}
                onChangeMoldSplitPercent={props.onChangeMoldSplitPercent}
                moldTileSeams={props.moldTileSeams}
                onToggleMoldTileSeams={props.onToggleMoldTileSeams}
                buildArchitecture={props.buildArchitecture}
                onChangeBuildArchitecture={props.onChangeBuildArchitecture}
                frameShellPreset={props.frameShellPreset}
                handlebarStyle={props.handlebarStyle}
                visualEffects={props.visualEffects}
                onChangeVisualEffects={props.onChangeVisualEffects}
                wasmReady={props.wasmReady}
                massReport={props.massReport}
                structuralReport={props.structuralReport}
                collisionHotspots={props.collisionHotspots}
                runtimeQuality={props.runtimeQuality}
                onExportGLB={props.onExportGLB}
                onExportMoldHalfSTL={props.onExportMoldHalfSTL}
                onExportFrameShellSTL={props.onExportFrameShellSTL}
                onExportHandlebarSTL={props.onExportHandlebarSTL}
                onExportEditablePaths={props.onExportEditablePaths}
                onExportMaker2d={props.onExportMaker2d}
                onResetAllBuild={props.onResetAllBuild}
              />
            )}
          </div>
        </aside>
      )}
    </>
  );
}
