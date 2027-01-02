import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  GitCompare,
  Link2,
  RotateCcw,
  Ruler,
  Unlink2,
  User,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  computeOptimalFitForRider,
  type AutoFitResult,
} from '../../logic/autoFit';
import { extractStructuralStrainHotspots } from '../../logic/engineeringAnalysis';
import {
  BIKE_FRAME_SPECS,
  computeFrameMetrics,
  diffFrameMetrics,
} from '../../logic/frameGeometry';
import type { HandlebarStyleId } from '../../logic/handlebarCatalog';
import {
  DEFAULT_FIT_ADJUSTMENTS,
  evaluateRiderFit,
  RIDER_PRESETS,
  type FitAdjustments,
  type RiderMeasurements,
  type RiderPresetId,
} from '../../logic/riderErgonomics';
import type {
  BikeModelId,
  FrameStructuralReport,
  GeometricCollisionHotspot,
} from '../../types/studio';

interface BikeFitTabProps {
  modelId: BikeModelId;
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
  handlebarStyle: HandlebarStyleId;
  structuralReport?: FrameStructuralReport | null;
  collisionHotspots?: GeometricCollisionHotspot[];
  onResetSavedProfile: () => void;
}

export function BikeFitTab({
  modelId,
  twoSeaterMode,
  riderPreview,
  onToggleRiderPreview,
  riderMeasurements,
  onChangeRiderMeasurements,
  posture01,
  onChangePosture01,
  passengerHeightCm,
  onChangePassengerHeightCm,
  fitAdjustments,
  onChangeFitAdjustments,
  handlebarStyle,
  structuralReport = null,
  collisionHotspots = [],
  onResetSavedProfile,
}: BikeFitTabProps) {
  const [inseamLinked, setInseamLinked] = useState(true);
  const [geometryOpen, setGeometryOpen] = useState(false);
  const [autoFitToast, setAutoFitToast] = useState<AutoFitResult | null>(null);

  const isWheelOnly = modelId === 'wheel_00';
  const bikeId = isWheelOnly ? 'cruiser_02' : modelId;
  const spec = BIKE_FRAME_SPECS[bikeId];
  const isRecumbent = spec.ergo.postureStyle === 'recumbent';
  const hasPedals = spec.ergo.footMode === 'pedals' && Boolean(spec.ergo.bbPos);
  const hasTwoRiders = twoSeaterMode || modelId === 'tandem_12';

  const baselineMetrics = useMemo(
    () => computeFrameMetrics(bikeId, DEFAULT_FIT_ADJUSTMENTS),
    [bikeId]
  );
  const currentMetrics = useMemo(
    () => computeFrameMetrics(bikeId, fitAdjustments),
    [bikeId, fitAdjustments]
  );
  const revisionDiffs = useMemo(
    () => diffFrameMetrics(baselineMetrics, currentMetrics),
    [baselineMetrics, currentMetrics]
  );
  const fitEval = useMemo(
    () => evaluateRiderFit(spec.ergo, riderMeasurements, fitAdjustments),
    [spec, riderMeasurements, fitAdjustments]
  );

  const strainHotspots = useMemo(
    () => extractStructuralStrainHotspots(structuralReport, 1),
    [structuralReport]
  );

  const hasFitEdits =
    fitAdjustments.seatHeightMm !== 0 ||
    fitAdjustments.barReachMm !== 0 ||
    fitAdjustments.barRiseMm !== 0 ||
    fitAdjustments.barWidthMm !== 0 ||
    (fitAdjustments.saddleForeAftMm ?? 0) !== 0 ||
    (fitAdjustments.boomLengthMm ?? 0) !== 0;

  if (isWheelOnly) {
    return (
      <div className="p-4 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] text-center space-y-2">
        <User className="w-6 h-6 text-slate-400 mx-auto" />
        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">
          Bike Fit Unavailable for Standalone Hub
        </h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          Select any full bike, trike, moto, or velomobile in the top bar to tune rider geometry, clearances, and Auto-Fit.
        </p>
      </div>
    );
  }

  const handleAutoFit = () => {
    const result = computeOptimalFitForRider(spec.ergo, riderMeasurements, posture01);
    onChangeFitAdjustments({
      ...result.adjustments,
      passengerHeightCm,
    });
    setAutoFitToast(result);
    if (!riderPreview) onToggleRiderPreview();
  };

  const postureLabel =
    posture01 < 0.34 ? 'Upright Comfort' : posture01 > 0.67 ? 'Aero Sport' : 'Neutral';

  return (
    <div className="space-y-3 text-xs">
      {/* 3D Rider Preview Toggle + Saved Profile Status */}
      <div className="p-2.5 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
            <span>3D Rider Preview</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold uppercase">
              IK Live
            </span>
          </div>
          <p className="text-[10px] text-slate-600 dark:text-slate-300 truncate">
            Saved locally · tracks cranks &amp; steering
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleRiderPreview}
          aria-pressed={riderPreview}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
            riderPreview
              ? 'bg-violet-500 text-white shadow-sm'
              : 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-slate-200 hover:bg-slate-300 dark:hover:bg-white/20'
          }`}
        >
          {riderPreview ? 'Active' : 'Show'}
        </button>
      </div>

      {/* Subtle Live Structural Safety Watch (only renders when DSM math flags an overload) */}
      {strainHotspots.length > 0 && (
        <div className="px-2.5 py-1.5 rounded-xl bg-red-500/10 border border-red-500/35 flex items-start gap-2 text-[10px]">
          <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-red-400"
          >
            <path
              fill="currentColor"
              d="M15.4 3.2c1.2 4.8 4.4 8.2 9.4 9.5-5.8-.3-9.7-3.4-9.4-9.5zm13.4 12.2c-4.8 1.2-8.2 4.4-9.5 9.4.3-5.8 3.4-9.7 9.5-9.4zM16.6 28.8c-1.2-4.8-4.4-8.2-9.4-9.5 5.8.3 9.7 3.4 9.4 9.5zM3.2 16.6c4.8-1.2 8.2-4.4 9.5-9.4-.3 5.8-3.4 9.7-9.5 9.4z"
            />
          </svg>
          <div className="min-w-0 leading-snug text-red-800 dark:text-red-200">
            <span className="font-bold">Load Alert: {strainHotspots[0].label}</span>{' '}
            <span className="font-mono text-[9.5px]">(FoS {strainHotspots[0].fos.toFixed(2)}×)</span>
            <div className="text-[9.5px] opacity-85">{strainHotspots[0].advice}</div>
          </div>
        </div>
      )}

      {/* Subtle Live Geometric Collision Watch (Yellow — only renders on mathematically verified interference) */}
      {collisionHotspots.length > 0 && (
        <div className="px-2.5 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/45 flex items-start gap-2 text-[10px]">
          <svg
            viewBox="0 0 32 32"
            aria-hidden="true"
            className="w-4 h-4 shrink-0 mt-0.5 text-amber-500 dark:text-amber-300"
          >
            <path
              fill="currentColor"
              d="M15.4 3.2c1.2 4.8 4.4 8.2 9.4 9.5-5.8-.3-9.7-3.4-9.4-9.5zm13.4 12.2c-4.8 1.2-8.2 4.4-9.5 9.4.3-5.8 3.4-9.7 9.5-9.4zM16.6 28.8c-1.2-4.8-4.4-8.2-9.4-9.5 5.8.3 9.7 3.4 9.4 9.5zM3.2 16.6c4.8-1.2 8.2-4.4 9.5-9.4-.3 5.8-3.4 9.7-9.5 9.4z"
            />
          </svg>
          <div className="min-w-0 leading-snug text-amber-950 dark:text-amber-200">
            <span className="font-bold">
              Collision: {collisionHotspots[0].partA} ↔ {collisionHotspots[0].partB}
            </span>{' '}
            <span className="font-mono text-[9px]">
              ({collisionHotspots[0].penetrationMm > 0
                ? `${collisionHotspots[0].penetrationMm.toFixed(1)}mm overlap`
                : `${collisionHotspots[0].clearanceMm.toFixed(1)}mm gap`})
            </span>
            <div className="text-[9.5px] opacity-85">{collisionHotspots[0].advice}</div>
          </div>
        </div>
      )}

      {/* Rider Presets */}
      <div className="grid grid-cols-3 gap-1">
        {(['small', 'average', 'tall'] as RiderPresetId[]).map((pid) => {
          const p = RIDER_PRESETS[pid];
          const active =
            riderMeasurements.heightCm === p.measurements.heightCm &&
            riderMeasurements.inseamCm === p.measurements.inseamCm;
          return (
            <button
              key={pid}
              type="button"
              onClick={() => {
                onChangeRiderMeasurements({ ...p.measurements });
                setAutoFitToast(null);
              }}
              className={`py-1.5 px-1.5 rounded-lg text-[10px] font-semibold border transition-colors ${
                active
                  ? 'border-violet-500 bg-violet-500 text-white'
                  : 'border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-700 dark:text-slate-200 hover:border-violet-500/40'
              }`}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      {/* Primary Inputs: Height, Inseam, Posture/Comfort, Optional 2P Passenger */}
      <div className="space-y-2.5 p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02]">
        <div>
          <div className="flex justify-between text-[11px] mb-0.5">
            <span className="font-medium text-slate-700 dark:text-slate-200">Rider Height</span>
            <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
              {riderMeasurements.heightCm} cm
            </span>
          </div>
          <input
            type="range"
            aria-label="Rider height in cm"
            min={150}
            max={205}
            step={1}
            value={riderMeasurements.heightCm}
            onChange={(e) => {
              const h = Number(e.target.value);
              onChangeRiderMeasurements({
                ...riderMeasurements,
                heightCm: h,
                inseamCm: inseamLinked ? Math.round(h * 0.468) : riderMeasurements.inseamCm,
              });
              setAutoFitToast(null);
            }}
            className="w-full accent-violet-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] mb-0.5">
            <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
              <span>Cycling Inseam</span>
              <button
                type="button"
                onClick={() => setInseamLinked((v) => !v)}
                title={inseamLinked ? 'Unlink inseam from height ratio' : 'Auto-link inseam (0.468 × height)'}
                aria-label={inseamLinked ? 'Unlink inseam from height' : 'Link inseam to height'}
                className={`p-0.5 rounded transition-colors ${
                  inseamLinked
                    ? 'text-violet-500 hover:bg-violet-500/15'
                    : 'text-slate-400 hover:bg-slate-200 dark:hover:bg-white/10'
                }`}
              >
                {inseamLinked ? <Link2 className="w-3 h-3" /> : <Unlink2 className="w-3 h-3" />}
              </button>
            </span>
            <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
              {riderMeasurements.inseamCm} cm
            </span>
          </div>
          <input
            type="range"
            aria-label="Cycling inseam in cm"
            min={68}
            max={98}
            step={1}
            value={riderMeasurements.inseamCm}
            onChange={(e) => {
              setInseamLinked(false);
              onChangeRiderMeasurements({
                ...riderMeasurements,
                inseamCm: Number(e.target.value),
              });
              setAutoFitToast(null);
            }}
            className="w-full accent-violet-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between text-[11px] mb-0.5">
            <span className="font-medium text-slate-700 dark:text-slate-200">Posture / Comfort</span>
            <span className="font-mono text-[10px] font-semibold text-sky-600 dark:text-sky-300">
              {postureLabel} ({Math.round(posture01 * 100)}%)
            </span>
          </div>
          <input
            type="range"
            aria-label="Posture comfort versus aero"
            min={0}
            max={100}
            step={5}
            value={Math.round(posture01 * 100)}
            onChange={(e) => {
              onChangePosture01(Number(e.target.value) / 100);
              setAutoFitToast(null);
            }}
            className="w-full accent-sky-500 cursor-pointer"
          />
          <div className="flex justify-between text-[9px] text-slate-400">
            <span>Comfort</span>
            <span>Neutral</span>
            <span>Aero</span>
          </div>
        </div>

        {hasTwoRiders && (
          <div className="pt-1.5 border-t border-slate-200/80 dark:border-white/10">
            <div className="flex justify-between text-[11px] mb-0.5">
              <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-200">
                <Users className="w-3 h-3 text-teal-500" />
                <span>2P Passenger Height</span>
              </span>
              <span className="font-mono font-semibold text-teal-600 dark:text-teal-300 tabular-nums">
                {passengerHeightCm} cm
              </span>
            </div>
            <input
              type="range"
              aria-label="Second rider height in cm"
              min={140}
              max={205}
              step={1}
              value={passengerHeightCm}
              onChange={(e) => onChangePassengerHeightCm(Number(e.target.value))}
              className="w-full accent-teal-500 cursor-pointer"
            />
          </div>
        )}
      </div>

      {/* One-Click Auto-Fit Action */}
      <div className="space-y-1.5">
        <button
          type="button"
          onClick={handleAutoFit}
          className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-gradient-to-r from-violet-500 to-sky-500 text-white shadow-md hover:opacity-95 transition-opacity flex items-center justify-center gap-1.5"
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>Auto-Fit to My Height</span>
        </button>

        {autoFitToast && (
          <div className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-[10px] text-emerald-700 dark:text-emerald-300 leading-snug">
            <strong className="font-semibold">Fit applied ({autoFitToast.evaluation.fitScore}/100):</strong>{' '}
            {autoFitToast.changesSummary.join(' · ')}
          </div>
        )}
      </div>

      {/* Live Biomechanical Fit Score & Diagnostics Card */}
      <div
        className={`p-3 rounded-xl border space-y-2 ${
          fitEval.status === 'optimal'
            ? 'border-emerald-500/40 bg-emerald-500/10'
            : fitEval.status === 'caution'
              ? 'border-amber-500/40 bg-amber-500/10'
              : 'border-red-500/50 bg-red-500/10'
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="font-bold text-xs flex items-center gap-1.5">
            {fitEval.status === 'optimal' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 ${
                  fitEval.status === 'issue' ? 'text-red-500' : 'text-amber-500'
                }`}
              />
            )}
            <span>Ergonomic Fit Score</span>
          </span>
          <span className="font-mono font-bold text-sm tabular-nums">
            {fitEval.fitScore} / 100
          </span>
        </div>

        <div className="grid grid-cols-2 gap-x-2 gap-y-1 font-mono text-[10px]">
          <div>Torso lean: <strong>{fitEval.torsoLeanDeg}°</strong></div>
          <div>Elbow bend: <strong>{fitEval.elbowAngleDeg}°</strong></div>
          <div>Arm reach: <strong>{Math.round(fitEval.armReachRatio * 100)}%</strong></div>
          <div>Leg ext: <strong>{Math.round(fitEval.legMaxReachRatio * 100)}%</strong></div>
          <div>Knee ROM: <strong>{fitEval.kneeMinAngleDeg}°–{fitEval.kneeMaxAngleDeg}°</strong></div>
          <div>Knee-bar: <strong>{fitEval.kneeToBarClearanceMm} mm</strong></div>
          {typeof fitEval.headroomMm === 'number' && (
            <div className={fitEval.headroomMm < 20 ? 'text-red-600 dark:text-red-300 font-bold' : ''}>
              Headroom: <strong>{fitEval.headroomMm} mm</strong>
            </div>
          )}
          {typeof fitEval.bootBatteryClearanceMm === 'number' && (
            <div className={fitEval.bootBatteryClearanceMm < 10 ? 'text-red-600 dark:text-red-300 font-bold' : ''}>
              Boot-batt: <strong>{fitEval.bootBatteryClearanceMm} mm</strong>
            </div>
          )}
        </div>

        {fitEval.issues.length > 0 ? (
          <div className="pt-1.5 border-t border-black/10 dark:border-white/10 space-y-1.5">
            {fitEval.issues.map((iss) => (
              <div key={iss.code} className="text-[10px] leading-snug space-y-0.5">
                <div>
                  <span
                    className={`font-bold uppercase text-[9px] mr-1.5 px-1 py-0.5 rounded ${
                      iss.severity === 'critical'
                        ? 'bg-red-500 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {iss.severity}
                  </span>
                  <span className="font-medium">{iss.message}</span>
                </div>
                {iss.suggestedFix && (
                  <div className="text-[9px] text-slate-600 dark:text-slate-300 pl-1">
                    Tip: {iss.suggestedFix}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[10px] text-emerald-700 dark:text-emerald-300">
            Zero reach, knee, headroom, or clearance issues for this profile.
          </p>
        )}
      </div>

      {/* Live 3D Physical Fit Tuning Sliders */}
      <div className="pt-2 border-t border-slate-200 dark:border-white/10 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Physical Fit Adjustments
          </span>
          {hasFitEdits && (
            <button
              type="button"
              onClick={() => {
                onChangeFitAdjustments({ ...DEFAULT_FIT_ADJUSTMENTS, passengerHeightCm });
                setAutoFitToast(null);
              }}
              className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-white/20 flex items-center gap-1"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset Fit</span>
            </button>
          )}
        </div>

        {/* Seat Height (upright / cruiser / moto) OR Crank Boom Length (recumbent pedaled) */}
        {isRecumbent && hasPedals ? (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-700 dark:text-slate-200">Crank boom length</span>
              <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
                {(fitAdjustments.boomLengthMm ?? 0) > 0 ? '+' : ''}
                {fitAdjustments.boomLengthMm ?? 0} mm
              </span>
            </div>
            <input
              type="range"
              aria-label="Recumbent crank boom length offset"
              min={-120}
              max={120}
              step={5}
              value={fitAdjustments.boomLengthMm ?? 0}
              onChange={(e) =>
                onChangeFitAdjustments({
                  ...fitAdjustments,
                  boomLengthMm: Number(e.target.value),
                })
              }
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        ) : (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-700 dark:text-slate-200">Seatpost extension</span>
              <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
                {currentMetrics.seatHeightMm} mm
                {fitAdjustments.seatHeightMm !== 0 && (
                  <span className="ml-1 text-[10px] text-slate-400">
                    ({fitAdjustments.seatHeightMm > 0 ? '+' : ''}
                    {fitAdjustments.seatHeightMm})
                  </span>
                )}
              </span>
            </div>
            <input
              type="range"
              aria-label="Seatpost height offset"
              min={-60}
              max={240}
              step={5}
              value={fitAdjustments.seatHeightMm}
              onChange={(e) =>
                onChangeFitAdjustments({
                  ...fitAdjustments,
                  seatHeightMm: Number(e.target.value),
                })
              }
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        )}

        {/* Saddle fore-aft rail offset */}
        {!isRecumbent && (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-700 dark:text-slate-200">Saddle fore / aft</span>
              <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
                {(fitAdjustments.saddleForeAftMm ?? 0) > 0 ? '+' : ''}
                {fitAdjustments.saddleForeAftMm ?? 0} mm
              </span>
            </div>
            <input
              type="range"
              aria-label="Saddle fore-aft offset"
              min={-40}
              max={40}
              step={5}
              value={fitAdjustments.saddleForeAftMm ?? 0}
              onChange={(e) =>
                onChangeFitAdjustments({
                  ...fitAdjustments,
                  saddleForeAftMm: Number(e.target.value),
                })
              }
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        )}

        {/* Handlebar Reach & Stem Rise */}
        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-700 dark:text-slate-200">Handlebar reach</span>
            <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
              {currentMetrics.reachMm} mm
              {fitAdjustments.barReachMm !== 0 && (
                <span className="ml-1 text-[10px] text-slate-400">
                  ({fitAdjustments.barReachMm > 0 ? '+' : ''}
                  {fitAdjustments.barReachMm})
                </span>
              )}
            </span>
          </div>
          <input
            type="range"
            aria-label="Handlebar reach offset"
            min={-80}
            max={80}
            step={5}
            value={fitAdjustments.barReachMm}
            onChange={(e) =>
              onChangeFitAdjustments({
                ...fitAdjustments,
                barReachMm: Number(e.target.value),
              })
            }
            className="w-full accent-violet-500 cursor-pointer"
          />
        </div>

        <div className="space-y-0.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-700 dark:text-slate-200">Stem rise / stack</span>
            <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
              {currentMetrics.stackMm} mm
              {fitAdjustments.barRiseMm !== 0 && (
                <span className="ml-1 text-[10px] text-slate-400">
                  ({fitAdjustments.barRiseMm > 0 ? '+' : ''}
                  {fitAdjustments.barRiseMm})
                </span>
              )}
            </span>
          </div>
          <input
            type="range"
            aria-label="Handlebar rise offset"
            min={-60}
            max={140}
            step={5}
            value={fitAdjustments.barRiseMm}
            onChange={(e) =>
              onChangeFitAdjustments({
                ...fitAdjustments,
                barRiseMm: Number(e.target.value),
              })
            }
            className="w-full accent-violet-500 cursor-pointer"
          />
        </div>

        {/* Stock-only bar width trim (when custom bar is active, canonical width slider lives in Library -> Bars) */}
        {handlebarStyle === 'stock' ? (
          <div className="space-y-0.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-700 dark:text-slate-200">Stock bar width trim</span>
              <span className="font-mono font-semibold text-violet-600 dark:text-violet-300 tabular-nums">
                {currentMetrics.barWidthMm} mm
                {fitAdjustments.barWidthMm !== 0 && (
                  <span className="ml-1 text-[10px] text-slate-400">
                    ({fitAdjustments.barWidthMm > 0 ? '+' : ''}
                    {fitAdjustments.barWidthMm})
                  </span>
                )}
              </span>
            </div>
            <input
              type="range"
              aria-label="Stock handlebar width trim"
              min={-100}
              max={100}
              step={5}
              value={fitAdjustments.barWidthMm}
              onChange={(e) =>
                onChangeFitAdjustments({
                  ...fitAdjustments,
                  barWidthMm: Number(e.target.value),
                })
              }
              className="w-full accent-violet-500 cursor-pointer"
            />
          </div>
        ) : (
          <p className="text-[10px] text-slate-500 dark:text-slate-400 italic">
            Custom bar width is tuned directly in <strong>Library → Bars</strong>.
          </p>
        )}
      </div>

      {/* Collapsible Frame Geometry Readout & Revision Diff */}
      <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] overflow-hidden">
        <button
          type="button"
          onClick={() => setGeometryOpen((v) => !v)}
          className="w-full px-3 py-2 flex items-center justify-between text-[11px] font-semibold text-violet-600 dark:text-violet-300 hover:bg-slate-100 dark:hover:bg-white/5"
        >
          <span className="flex items-center gap-1.5">
            <GitCompare className="w-3.5 h-3.5" />
            <span>Geometry Specs &amp; Revision Diff</span>
          </span>
          <span className="flex items-center gap-1 font-mono text-[10px]">
            {revisionDiffs.length > 0 ? `${revisionDiffs.length}Δ` : 'Stock'}
            <ChevronRight
              className={`w-3.5 h-3.5 transition-transform ${geometryOpen ? 'rotate-90' : ''}`}
            />
          </span>
        </button>

        {geometryOpen && (
          <div className="px-2.5 pb-2.5 pt-2 border-t border-slate-200 dark:border-white/10 space-y-2.5">
            {revisionDiffs.length > 0 && (
              <div className="space-y-1 text-[10px] font-mono pb-2 border-b border-slate-200/70 dark:border-white/10">
                {revisionDiffs.map((d) => (
                  <div key={d.key} className="flex items-center justify-between">
                    <span className="text-slate-500 dark:text-slate-400 font-sans">{d.label}</span>
                    <span>
                      <span className="text-slate-400">{d.baseline}</span>
                      <span className="mx-1 text-slate-500">→</span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {d.current} {d.unit}
                      </span>
                      <span className={`ml-1 ${d.delta > 0 ? 'text-emerald-500' : 'text-amber-500'}`}>
                        ({d.delta > 0 ? '+' : ''}
                        {d.delta})
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1 font-mono text-[10px]">
              {[
                ['Wheelbase', `${currentMetrics.wheelbaseMm} mm`],
                ['Reach', `${currentMetrics.reachMm} mm`],
                ['Stack', `${currentMetrics.stackMm} mm`],
                ['Head angle', `${currentMetrics.headTubeAngleDeg}°`],
                ['Head tube', `${currentMetrics.headTubeLengthMm} mm`],
                ['Seat angle', `${currentMetrics.seatTubeAngleDeg}°`],
                ['BB height', `${currentMetrics.bbHeightMm} mm`],
                ['Chainstay', `${currentMetrics.chainstayMm} mm`],
                ['Trail', `${currentMetrics.trailMm} mm`],
                ['Standover', `${currentMetrics.standoverMm} mm`],
                ['Ground clear', `${currentMetrics.groundClearanceMm} mm`],
                currentMetrics.frontTrackMm
                  ? ['Front track', `${currentMetrics.frontTrackMm} mm`]
                  : ['Bar width', `${currentMetrics.barWidthMm} mm`],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="px-2 py-1 rounded-lg bg-white/80 dark:bg-white/[0.04] border border-slate-200/60 dark:border-white/5 flex items-center justify-between"
                >
                  <span className="text-[9px] text-slate-500 dark:text-slate-400 font-sans">
                    {k}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {v}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                onResetSavedProfile();
                setAutoFitToast(null);
              }}
              className="w-full py-1.5 rounded-lg text-[10px] font-semibold border border-red-500/30 text-red-600 dark:text-red-300 hover:bg-red-500/10 transition-colors"
            >
              Clear Saved Fit Profile
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
