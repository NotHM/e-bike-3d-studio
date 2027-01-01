import type { BikeModelId } from '../types/studio';

export type Vec3 = [number, number, number];

export type PostureStyle = 'upright' | 'cruiser' | 'sport' | 'recumbent' | 'moto';

export type RiderPresetId = 'small' | 'average' | 'tall';

export interface RiderMeasurements {
  /** Total standing stature in cm (150 - 205) */
  heightCm: number;
  /** Pubic-bone cycling inseam in cm (68 - 98) */
  inseamCm: number;
  /** Torso scale multiplier around anthropometric mean (0.9 - 1.1) */
  torsoRatio: number;
  /** Arm length scale multiplier around anthropometric mean (0.9 - 1.1) */
  armRatio: number;
}

export const RIDER_PRESETS: Record<RiderPresetId, { label: string; measurements: RiderMeasurements }> = {
  small: {
    label: '160 cm (5\'3")',
    measurements: { heightCm: 160, inseamCm: 74, torsoRatio: 1.0, armRatio: 1.0 },
  },
  average: {
    label: '175 cm (5\'9")',
    measurements: { heightCm: 175, inseamCm: 82, torsoRatio: 1.0, armRatio: 1.0 },
  },
  tall: {
    label: '190 cm (6\'3")',
    measurements: { heightCm: 190, inseamCm: 90, torsoRatio: 1.0, armRatio: 1.0 },
  },
};

export const DEFAULT_RIDER_MEASUREMENTS: RiderMeasurements = {
  ...RIDER_PRESETS.average.measurements,
};

export interface FitAdjustments {
  /** Vertical saddle offset in mm (-60 to +80) */
  seatHeightMm: number;
  /** Fore/aft handlebar reach offset in mm (-80 to +80) */
  barReachMm: number;
  /** Vertical handlebar rise offset in mm (-60 to +100) */
  barRiseMm: number;
  /** Total handlebar width offset in mm (-100 to +100) */
  barWidthMm: number;
}

export const DEFAULT_FIT_ADJUSTMENTS: FitAdjustments = {
  seatHeightMm: 0,
  barReachMm: 0,
  barRiseMm: 0,
  barWidthMm: 0,
};

export interface BikeErgonomicSpec {
  modelId: Exclude<BikeModelId, 'wheel_00'>;
  postureStyle: PostureStyle;
  /** Saddle pelvis contact center [x, y, z] in meters */
  seatAnchor: Vec3;
  /** Optional backrest shoulder/upper support point (recumbent or backrest cruiser) */
  backrestTop?: Vec3;
  /** Nominal center of left (-Z) and right (+Z) handlebar grips in meters */
  barGripLeft: Vec3;
  barGripRight: Vec3;
  /** Stem / bar center clamp for steering & reach telemetry */
  barClamp: Vec3;
  /** Pedaled crank vs fixed moto/scooter footpegs */
  footMode: 'pedals' | 'pegs';
  /** Bottom bracket center in meters (for pedaled bikes) */
  bbPos?: Vec3;
  /** Crank arm length in meters (typically 0.13 - 0.17 m) */
  crankRadius?: number;
  /** Lateral pedal center offset ±Z in meters */
  pedalHalfZ?: number;
  /** Fixed rider footpeg centers in meters (for moto / utility scooters) */
  pegLeft?: Vec3;
  pegRight?: Vec3;
  /** Optional pillion passenger saddle & pegs when 2P Extended is active */
  passengerSeatAnchor?: Vec3;
  passengerPegLeft?: Vec3;
  passengerPegRight?: Vec3;
}

export interface RiderAnthropometrics {
  thighLen: number;
  shinLen: number;
  footDrop: number;
  footLen: number;
  pelvisOffset: number;
  torsoLen: number;
  neckLen: number;
  headRadius: number;
  shoulderHalfW: number;
  hipHalfW: number;
  upperArmLen: number;
  forearmLen: number;
}

export interface TwoBoneIKResult {
  mid: Vec3;
  end: Vec3;
  /** Interior joint angle in degrees (180° = fully straight, 90° = right angle) */
  angleDeg: number;
  /** Target distance divided by (lenA + lenB); > 1.0 means unreachable */
  stretchRatio: number;
  reachable: boolean;
}

export interface RiderSkeletonPose {
  pelvis: Vec3;
  lumbar: Vec3;
  chest: Vec3;
  neck: Vec3;
  head: Vec3;
  shoulderL: Vec3;
  shoulderR: Vec3;
  elbowL: Vec3;
  elbowR: Vec3;
  handL: Vec3;
  handR: Vec3;
  hipL: Vec3;
  hipR: Vec3;
  kneeL: Vec3;
  kneeR: Vec3;
  ankleL: Vec3;
  ankleR: Vec3;
  toeL: Vec3;
  toeR: Vec3;
  /** Forward torso lean angle from vertical in degrees (negative = reclined rearward) */
  torsoLeanDeg: number;
  leftArmIK: TwoBoneIKResult;
  rightArmIK: TwoBoneIKResult;
  leftLegIK: TwoBoneIKResult;
  rightLegIK: TwoBoneIKResult;
}

export interface ErgonomicIssue {
  severity: 'critical' | 'warning';
  code:
    | 'pedal_unreachable'
    | 'bar_unreachable'
    | 'knee_bar_collision'
    | 'arm_overextended'
    | 'arm_cramped'
    | 'leg_overextended'
    | 'leg_cramped'
    | 'torso_overlean'
    | 'moto_peg_forward'
    | 'seat_too_high';
  message: string;
  suggestedFix: string;
}

export interface RiderFitEvaluation {
  modelId: Exclude<BikeModelId, 'wheel_00'>;
  postureStyle: PostureStyle;
  /** 0 - 100 composite ergonomic fit score */
  fitScore: number;
  status: 'optimal' | 'caution' | 'issue';
  torsoLeanDeg: number;
  elbowAngleDeg: number;
  armReachRatio: number;
  kneeMinAngleDeg: number;
  kneeMaxAngleDeg: number;
  legMaxReachRatio: number;
  /** Signed clearance from highest pedal-stroke knee surface to handlebar grip/bar zone in mm */
  kneeToBarClearanceMm: number;
  /** Saddle height minus rider inseam in mm */
  standoverDeltaMm: number;
  /** Horizontal seat-to-grip reach in mm */
  cockpitReachMm: number;
  /** Vertical grip-minus-seat rise in mm */
  cockpitDropRiseMm: number;
  issues: ErgonomicIssue[];
}

function add3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale3(v: Vec3, s: number): Vec3 {
  return [v[0] * s, v[1] * s, v[2] * s];
}

function dot3(a: Vec3, b: Vec3): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function len3(v: Vec3): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function norm3(v: Vec3): Vec3 {
  const l = len3(v);
  if (l < 1e-8) return [0, 1, 0];
  return [v[0] / l, v[1] / l, v[2] / l];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

/**
 * Computes realistic adult human segment lengths (in meters) based on NASA-STD-3000 / DIN 33402 ratios.
 */
export function computeAnthropometrics(m: RiderMeasurements): RiderAnthropometrics {
  const h = clamp(m.heightCm, 145, 210) / 100;
  const inseam = clamp(m.inseamCm, 65, 102) / 100;
  const tRatio = clamp(m.torsoRatio, 0.85, 1.15);
  const aRatio = clamp(m.armRatio, 0.85, 1.15);

  // Greater trochanter (hip pivot) sits ~3.5% above pubic inseam; knee-to-ankle + thigh ~ 1.035 * inseam
  const thighLen = inseam * 0.532;
  const shinLen = inseam * 0.468;
  const footDrop = h * 0.042; // ankle-to-sole / ball-of-foot vertical stack (~7.3 cm at 175 cm)
  const footLen = h * 0.145;
  const pelvisOffset = h * 0.052; // saddle contact to hip-joint center rise (~9 cm)
  const torsoLen = h * 0.288 * tRatio; // hip joint to glenohumeral shoulder joint (~50.4 cm at 175 cm)
  const neckLen = h * 0.055;
  const headRadius = h * 0.058;
  const shoulderHalfW = h * 0.112; // ~19.6 cm half-width (39.2 cm bi-acromial)
  const hipHalfW = h * 0.068; // ~11.9 cm half-width
  const upperArmLen = h * 0.18 * aRatio; // ~31.5 cm at 175 cm
  const forearmLen = h * 0.168 * aRatio; // elbow to grip center (~29.4 cm at 175 cm)

  return {
    thighLen,
    shinLen,
    footDrop,
    footLen,
    pelvisOffset,
    torsoLen,
    neckLen,
    headRadius,
    shoulderHalfW,
    hipHalfW,
    upperArmLen,
    forearmLen,
  };
}

/**
 * Exact 3D analytical 2-bone IK solver with pole-vector plane orientation.
 * Returns interior angle (180° = straight limb), stretch ratio (>1 = unreachable), and 3D joint positions.
 */
export function solveTwoBoneIK(
  root: Vec3,
  target: Vec3,
  lenA: number,
  lenB: number,
  poleHint: Vec3
): TwoBoneIKResult {
  const delta = sub3(target, root);
  const rawDist = len3(delta);
  const maxReach = lenA + lenB;
  const minReach = Math.abs(lenA - lenB) + 0.025;
  const stretchRatio = rawDist / Math.max(1e-6, maxReach);
  const reachable = rawDist <= maxReach * 1.0001;

  const d = clamp(rawDist, minReach, maxReach * 0.9995);
  const dir = rawDist > 1e-6 ? scale3(delta, 1 / rawDist) : ([0, -1, 0] as Vec3);

  // Project poleHint perpendicular to bone axis to establish bend plane
  const hintProj = sub3(poleHint, scale3(dir, dot3(poleHint, dir)));
  let bendDir: Vec3;
  if (len3(hintProj) > 1e-5) {
    bendDir = norm3(hintProj);
  } else {
    const fallback: Vec3 = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    bendDir = norm3(cross3(dir, fallback));
  }

  // Law of cosines for root-to-mid offset along dir and bendDir
  const cosAlpha = clamp((lenA * lenA + d * d - lenB * lenB) / (2 * lenA * d), -1, 1);
  const sinAlpha = Math.sqrt(Math.max(0, 1 - cosAlpha * cosAlpha));

  const mid = add3(
    root,
    add3(scale3(dir, lenA * cosAlpha), scale3(bendDir, lenA * sinAlpha))
  );
  const end = add3(root, scale3(dir, d));

  // Interior joint angle at mid (180° = straight)
  const cosGamma = clamp((lenA * lenA + lenB * lenB - d * d) / (2 * lenA * lenB), -1, 1);
  const angleDeg = (Math.acos(cosGamma) * 180) / Math.PI;

  return {
    mid,
    end,
    angleDeg,
    stretchRatio,
    reachable,
  };
}

/**
 * Applies live Studio FitAdjustments (in mm) to a BikeErgonomicSpec without mutating the source spec.
 */
export function applyFitAdjustments(
  spec: BikeErgonomicSpec,
  adj: FitAdjustments
): BikeErgonomicSpec {
  const dySeat = adj.seatHeightMm / 1000;
  const dxBar = adj.barReachMm / 1000;
  const dyBar = adj.barRiseMm / 1000;
  const dzHalf = adj.barWidthMm / 2000;

  return {
    ...spec,
    seatAnchor: [spec.seatAnchor[0], spec.seatAnchor[1] + dySeat, spec.seatAnchor[2]],
    backrestTop: spec.backrestTop
      ? [spec.backrestTop[0], spec.backrestTop[1] + dySeat, spec.backrestTop[2]]
      : undefined,
    barClamp: [spec.barClamp[0] + dxBar, spec.barClamp[1] + dyBar, spec.barClamp[2]],
    barGripLeft: [
      spec.barGripLeft[0] + dxBar,
      spec.barGripLeft[1] + dyBar,
      spec.barGripLeft[2] - dzHalf,
    ],
    barGripRight: [
      spec.barGripRight[0] + dxBar,
      spec.barGripRight[1] + dyBar,
      spec.barGripRight[2] + dzHalf,
    ],
  };
}

function computeFootTargets(
  spec: BikeErgonomicSpec,
  crankAngleRad: number,
  anthro: RiderAnthropometrics
): { ankleL: Vec3; ankleR: Vec3; toeL: Vec3; toeR: Vec3 } {
  if (spec.footMode === 'pedals' && spec.bbPos) {
    const r = spec.crankRadius ?? 0.13;
    const zHalf = spec.pedalHalfZ ?? 0.165;
    const bb = spec.bbPos;
    // Right crank at crankAngleRad (+Z side), left crank opposite (crankAngleRad + PI, -Z side)
    const rx = bb[0] + Math.sin(crankAngleRad) * r;
    const ry = bb[1] + Math.cos(crankAngleRad) * r;
    const lx = bb[0] - Math.sin(crankAngleRad) * r;
    const ly = bb[1] - Math.cos(crankAngleRad) * r;

    if (spec.postureStyle === 'recumbent') {
      // Recumbent soles press forward (+X) against vertical pedals; ankle sits slightly rearward of pedal spindle
      const ankleOffsetX = -anthro.footDrop * 0.9;
      const ankleOffsetY = -0.02;
      return {
        ankleL: [lx + ankleOffsetX, ly + ankleOffsetY, -zHalf],
        ankleR: [rx + ankleOffsetX, ry + ankleOffsetY, zHalf],
        toeL: [lx + 0.02, ly + 0.08, -zHalf],
        toeR: [rx + 0.02, ry + 0.08, zHalf],
      };
    }

    // Upright / cruiser pedals: ball of foot rests on pedal, ankle slightly aft & above
    return {
      ankleL: [lx - 0.055, ly + anthro.footDrop, -zHalf],
      ankleR: [rx - 0.055, ry + anthro.footDrop, zHalf],
      toeL: [lx + 0.06, ly + 0.015, -zHalf],
      toeR: [rx + 0.06, ry + 0.015, zHalf],
    };
  }

  // Fixed moto / utility scooter pegs
  const pL = spec.pegLeft ?? [spec.seatAnchor[0] + 0.15, 0.28, -0.17];
  const pR = spec.pegRight ?? [spec.seatAnchor[0] + 0.15, 0.28, 0.17];
  return {
    ankleL: [pL[0] - 0.045, pL[1] + anthro.footDrop, pL[2]],
    ankleR: [pR[0] - 0.045, pR[1] + anthro.footDrop, pR[2]],
    toeL: [pL[0] + 0.075, pL[1] + 0.018, pL[2]],
    toeR: [pR[0] + 0.075, pR[1] + 0.018, pR[2]],
  };
}

/**
 * Solves full 3D anatomical rider skeleton pose on a bike at a given crank angle and optional live steered grips.
 */
export function solveRiderPose(
  rawSpec: BikeErgonomicSpec,
  measurements: RiderMeasurements = DEFAULT_RIDER_MEASUREMENTS,
  adjustments: FitAdjustments = DEFAULT_FIT_ADJUSTMENTS,
  crankAngleRad = 0,
  steerOverride?: { leftGrip: Vec3; rightGrip: Vec3 }
): RiderSkeletonPose {
  const spec = applyFitAdjustments(rawSpec, adjustments);
  const a = computeAnthropometrics(measurements);

  const gripL = steerOverride?.leftGrip ?? spec.barGripLeft;
  const gripR = steerOverride?.rightGrip ?? spec.barGripRight;
  const gripMid: Vec3 = [
    (gripL[0] + gripR[0]) * 0.5,
    (gripL[1] + gripR[1]) * 0.5,
    (gripL[2] + gripR[2]) * 0.5,
  ];

  // Pelvis hip-center sits slightly above saddle contact (or slightly forward/up in recumbent bucket)
  const pelvis: Vec3 =
    spec.postureStyle === 'recumbent'
      ? [spec.seatAnchor[0] + 0.03, spec.seatAnchor[1] + a.pelvisOffset * 0.72, spec.seatAnchor[2]]
      : [spec.seatAnchor[0], spec.seatAnchor[1] + a.pelvisOffset, spec.seatAnchor[2]];

  const maxArmReach = a.upperArmLen + a.forearmLen;

  // Choose biomechanically realistic torso lean angle (radians from +Y toward +X; negative = reclined)
  let leanRad: number;
  if (spec.postureStyle === 'recumbent' && spec.backrestTop) {
    const bx = spec.backrestTop[0] - pelvis[0];
    const by = Math.max(0.05, spec.backrestTop[1] - pelvis[1]);
    leanRad = Math.atan2(bx, by); // negative (reclined rearward ~ -30° to -38°)
  } else {
    // Baseline posture preference by vehicle class
    const preferredDeg: Record<PostureStyle, number> = {
      cruiser: 4,
      upright: 14,
      moto: 18,
      sport: 32,
      recumbent: -32,
    };
    let bestLean = (preferredDeg[spec.postureStyle] * Math.PI) / 180;
    const minLean = spec.postureStyle === 'cruiser' ? -0.14 : 0.04;
    const maxLean = spec.postureStyle === 'sport' ? 1.05 : 0.85;
    // Target ~84% arm reach (~140° comfortable elbow bend) without over-leaning unless needed
    const targetArmDist = maxArmReach * 0.84;

    let bestScore = Infinity;
    for (let deg = Math.round((minLean * 180) / Math.PI); deg <= Math.round((maxLean * 180) / Math.PI); deg += 1) {
      const rad = (deg * Math.PI) / 180;
      const sx = pelvis[0] + Math.sin(rad) * a.torsoLen;
      const sy = pelvis[1] + Math.cos(rad) * a.torsoLen;
      const shMid: Vec3 = [sx, sy, 0];
      const dL = len3(sub3(gripL, [shMid[0], shMid[1], -a.shoulderHalfW]));
      const dR = len3(sub3(gripR, [shMid[0], shMid[1], a.shoulderHalfW]));
      const dMax = Math.max(dL, dR);

      // Penalize unreachable / hyper-extended arms heavily, then bias gently toward preferred class lean
      const reachErr = Math.abs(dMax - targetArmDist);
      const overPenalty = dMax > maxArmReach * 0.94 ? (dMax - maxArmReach * 0.94) * 20 : 0;
      const postureBias = Math.abs(deg - preferredDeg[spec.postureStyle]) * 0.0045;
      const score = reachErr + overPenalty + postureBias;
      if (score < bestScore) {
        bestScore = score;
        bestLean = rad;
      }
    }
    leanRad = bestLean;
  }

  const spineDir: Vec3 = [Math.sin(leanRad), Math.cos(leanRad), 0];
  const lumbar = add3(pelvis, scale3(spineDir, a.torsoLen * 0.38));
  const chest = add3(pelvis, scale3(spineDir, a.torsoLen * 0.88));
  const shoulderMid = add3(pelvis, scale3(spineDir, a.torsoLen));

  // Neck stays slightly more upright than torso so rider looks forward at the road
  const neckLean = spec.postureStyle === 'recumbent' ? Math.max(-0.22, leanRad * 0.35) : leanRad * 0.45;
  const neckDir: Vec3 = [Math.sin(neckLean), Math.cos(neckLean), 0];
  const neck = add3(shoulderMid, scale3(neckDir, a.neckLen));
  const head = add3(neck, scale3(neckDir, a.headRadius * 1.15));

  const shoulderL: Vec3 = [shoulderMid[0], shoulderMid[1], -a.shoulderHalfW];
  const shoulderR: Vec3 = [shoulderMid[0], shoulderMid[1], a.shoulderHalfW];
  const hipL: Vec3 = [pelvis[0], pelvis[1], -a.hipHalfW];
  const hipR: Vec3 = [pelvis[0], pelvis[1], a.hipHalfW];

  // Solve 2-bone Arm IK (elbows bend downward and slightly outboard)
  const leftArmIK = solveTwoBoneIK(shoulderL, gripL, a.upperArmLen, a.forearmLen, [-0.15, -1.0, -0.35]);
  const rightArmIK = solveTwoBoneIK(shoulderR, gripR, a.upperArmLen, a.forearmLen, [-0.15, -1.0, 0.35]);

  // Solve 2-bone Leg IK (knees bend forward & upward on bikes; upward on recumbent)
  const { ankleL, ankleR, toeL, toeR } = computeFootTargets(spec, crankAngleRad, a);
  const kneePoleL: Vec3 =
    spec.postureStyle === 'recumbent' ? [0.15, 1.0, -0.08] : [1.0, 0.25, -0.14];
  const kneePoleR: Vec3 =
    spec.postureStyle === 'recumbent' ? [0.15, 1.0, 0.08] : [1.0, 0.25, 0.14];
  const leftLegIK = solveTwoBoneIK(hipL, ankleL, a.thighLen, a.shinLen, kneePoleL);
  const rightLegIK = solveTwoBoneIK(hipR, ankleR, a.thighLen, a.shinLen, kneePoleR);

  // Subtle torso yaw/follow not needed for static metrics; gripMid used for clarity
  void gripMid;

  return {
    pelvis,
    lumbar,
    chest,
    neck,
    head,
    shoulderL,
    shoulderR,
    elbowL: leftArmIK.mid,
    elbowR: rightArmIK.mid,
    handL: leftArmIK.end,
    handR: rightArmIK.end,
    hipL,
    hipR,
    kneeL: leftLegIK.mid,
    kneeR: rightLegIK.mid,
    ankleL: leftLegIK.end,
    ankleR: rightLegIK.end,
    toeL,
    toeR,
    torsoLeanDeg: round1((leanRad * 180) / Math.PI),
    leftArmIK,
    rightArmIK,
    leftLegIK,
    rightLegIK,
  };
}

/**
 * Evaluates full-cycle ergonomic fit for a bike model + rider measurements + fit adjustments.
 * Used both in the live Studio Rider Fit HUD AND inside headless `scripts/geometryAudit.ts`.
 */
export function evaluateRiderFit(
  rawSpec: BikeErgonomicSpec,
  measurements: RiderMeasurements = DEFAULT_RIDER_MEASUREMENTS,
  adjustments: FitAdjustments = DEFAULT_FIT_ADJUSTMENTS
): RiderFitEvaluation {
  const spec = applyFitAdjustments(rawSpec, adjustments);
  const angles =
    spec.footMode === 'pedals'
      ? [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75, Math.PI, Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75]
      : [0];

  let kneeMin = 180;
  let kneeMax = 0;
  let maxLegStretch = 0;
  let minKneeToBarClearanceM = Infinity;

  const basePose = solveRiderPose(rawSpec, measurements, adjustments, 0);
  const armReachRatio = Math.max(basePose.leftArmIK.stretchRatio, basePose.rightArmIK.stretchRatio);
  const elbowAngleDeg = Math.min(basePose.leftArmIK.angleDeg, basePose.rightArmIK.angleDeg);

  // Measure horizontal & vertical cockpit reach/rise
  const gripMidX = (spec.barGripLeft[0] + spec.barGripRight[0]) * 0.5;
  const gripMidY = (spec.barGripLeft[1] + spec.barGripRight[1]) * 0.5;
  const cockpitReachMm = Math.round((gripMidX - spec.seatAnchor[0]) * 1000);
  const cockpitDropRiseMm = Math.round((gripMidY - spec.seatAnchor[1]) * 1000);
  const standoverDeltaMm = Math.round(spec.seatAnchor[1] * 1000 - measurements.inseamCm * 10);

  // Check knee angles & knee-to-bar clearance across full crank rotation
  const gripHalfZ = Math.abs(spec.barGripRight[2]);
  for (const ang of angles) {
    const pose = solveRiderPose(rawSpec, measurements, adjustments, ang);
    for (const leg of [pose.leftLegIK, pose.rightLegIK]) {
      kneeMin = Math.min(kneeMin, leg.angleDeg);
      kneeMax = Math.max(kneeMax, leg.angleDeg);
      maxLegStretch = Math.max(maxLegStretch, leg.stretchRatio);
    }

    // Check clearance from knee cap (radius ~55mm) to handlebar tube/grip swept zone on upright/cruiser bikes
    if (spec.postureStyle !== 'recumbent') {
      for (const knee of [pose.kneeL, pose.kneeR]) {
        const kneeTopY = knee[1] + 0.055;
        const kneeFrontX = knee[0] + 0.055;
        // Handlebar sweep spans between stem clamp and grips; check if knee overlaps horizontally & laterally
        const barMinX = Math.min(spec.barGripLeft[0], spec.barClamp[0]) - 0.03;
        const barMaxX = Math.max(spec.barGripLeft[0], spec.barClamp[0]) + 0.03;
        const kneeWithinBarZ = Math.abs(knee[2]) <= gripHalfZ + 0.06;
        if (kneeWithinBarZ) {
          // Distance from knee front/top to grip-plane vertical height and bar sweep X
          const dxClear =
            kneeFrontX < barMinX
              ? barMinX - kneeFrontX
              : knee[0] - 0.055 > barMaxX
                ? knee[0] - 0.055 - barMaxX
                : 0;
          const dyClear = gripMidY - 0.022 - kneeTopY;
          const clearance =
            dxClear > 0 && dyClear < 0
              ? dxClear
              : dyClear < 0
                ? dyClear // negative = vertical penetration into bar plane!
                : Math.hypot(dxClear, dyClear);
          minKneeToBarClearanceM = Math.min(minKneeToBarClearanceM, clearance);
        }
      }
    }
  }

  if (!Number.isFinite(minKneeToBarClearanceM)) {
    minKneeToBarClearanceM = 0.25;
  }
  const kneeToBarClearanceMm = Math.round(minKneeToBarClearanceM * 1000);

  const issues: ErgonomicIssue[] = [];
  let penalty = 0;

  if (maxLegStretch > 0.99) {
    issues.push({
      severity: 'critical',
      code: 'pedal_unreachable',
      message: `Pedals/pegs unreachable for ${measurements.heightCm}cm rider (leg extension ${Math.round(maxLegStretch * 100)}% > 99%).`,
      suggestedFix:
        spec.postureStyle === 'recumbent'
          ? 'Retract the front crank boom closer to the seat bucket.'
          : 'Lower saddle height or move bottom bracket / footpegs closer to the seat.',
    });
    penalty += 45;
  } else if (maxLegStretch > 0.955 || kneeMax > 164) {
    issues.push({
      severity: 'warning',
      code: 'leg_overextended',
      message: `Leg nearly locked out at peak extension (max knee ${round1(kneeMax)}°, ${Math.round(maxLegStretch * 100)}% reach).`,
      suggestedFix: 'Reduce seat-to-pedal distance by 20–35 mm.',
    });
    penalty += 15;
  } else if (spec.footMode === 'pedals' && kneeMin < 48) {
    issues.push({
      severity: 'warning',
      code: 'leg_cramped',
      message: `Tight knee flexion at top of pedal stroke (${round1(kneeMin)}° < 48°).`,
      suggestedFix: 'Raise saddle or move crank slightly forward.',
    });
    penalty += 12;
  }

  if (armReachRatio > 0.985) {
    issues.push({
      severity: 'critical',
      code: 'bar_unreachable',
      message: `Handlebar grips exceed comfortable reach (${Math.round(armReachRatio * 100)}% arm length, cockpit reach ${cockpitReachMm} mm).`,
      suggestedFix: 'Pull handlebar grips rearward or raise stem pullback.',
    });
    penalty += 40;
  } else if (armReachRatio > 0.945 || elbowAngleDeg > 164) {
    issues.push({
      severity: 'warning',
      code: 'arm_overextended',
      message: `Arms nearly locked out at grips (elbow ${round1(elbowAngleDeg)}°, ${Math.round(armReachRatio * 100)}% reach).`,
      suggestedFix: 'Increase handlebar backsweep or shorten reach by 40–80 mm.',
    });
    penalty += 16;
  } else if (elbowAngleDeg < 80) {
    issues.push({
      severity: 'warning',
      code: 'arm_cramped',
      message: `Cockpit feels cramped (elbow ${round1(elbowAngleDeg)}° < 80°).`,
      suggestedFix: 'Push stem forward or widen handlebars.',
    });
    penalty += 10;
  }

  if (spec.postureStyle !== 'recumbent' && kneeToBarClearanceMm < 20) {
    issues.push({
      severity: 'critical',
      code: 'knee_bar_collision',
      message: `Rider knees collide with low/narrow handlebars at top of stroke (clearance ${kneeToBarClearanceMm} mm < 20 mm).`,
      suggestedFix: 'Raise handlebar height and/or widen grip stance to clear knee travel.',
    });
    penalty += 38;
  }

  const maxLeanByStyle: Record<PostureStyle, number> = {
    cruiser: 30,
    upright: 38,
    moto: 42,
    sport: 50,
    recumbent: 10,
  };
  if (spec.postureStyle !== 'recumbent' && basePose.torsoLeanDeg > maxLeanByStyle[spec.postureStyle]) {
    issues.push({
      severity: 'warning',
      code: 'torso_overlean',
      message: `Excessive forward torso lean (${basePose.torsoLeanDeg}°) for ${spec.postureStyle} ergonomics.`,
      suggestedFix: 'Pull handlebars closer or increase bar rise.',
    });
    penalty += 14;
  }

  if (spec.postureStyle === 'moto' && spec.footMode === 'pegs' && spec.pegRight) {
    const pegForwardMm = Math.round((spec.pegRight[0] - spec.seatAnchor[0]) * 1000);
    if (pegForwardMm > 260) {
      issues.push({
        severity: 'warning',
        code: 'moto_peg_forward',
        message: `MX/dirt-bike footpegs sit ${pegForwardMm} mm forward of hip center (prevents standing attack posture).`,
        suggestedFix: 'Relocate footpegs rearward beneath the rider saddle pocket.',
      });
      penalty += 18;
    }
  }

  if (spec.postureStyle !== 'recumbent' && standoverDeltaMm > 140) {
    issues.push({
      severity: 'warning',
      code: 'seat_too_high',
      message: `Saddle sits ${standoverDeltaMm} mm above rider inseam (difficult flat-foot stops).`,
      suggestedFix: 'Slim saddle foam profile or lower top rail height.',
    });
    penalty += 10;
  }

  const fitScore = clamp(Math.round(100 - penalty), 0, 100);
  const hasCritical = issues.some((i) => i.severity === 'critical');
  const status: 'optimal' | 'caution' | 'issue' = hasCritical
    ? 'issue'
    : issues.length > 0
      ? 'caution'
      : 'optimal';

  return {
    modelId: spec.modelId,
    postureStyle: spec.postureStyle,
    fitScore,
    status,
    torsoLeanDeg: basePose.torsoLeanDeg,
    elbowAngleDeg: round1(elbowAngleDeg),
    armReachRatio: round1(armReachRatio * 100) / 100,
    kneeMinAngleDeg: round1(kneeMin),
    kneeMaxAngleDeg: round1(kneeMax),
    legMaxReachRatio: round1(maxLegStretch * 100) / 100,
    kneeToBarClearanceMm,
    standoverDeltaMm,
    cockpitReachMm,
    cockpitDropRiseMm,
    issues,
  };
}
