import {
  DEFAULT_FIT_ADJUSTMENTS,
  evaluateRiderFit,
  solveRiderPose,
  type BikeErgonomicSpec,
  type FitAdjustments,
  type RiderFitEvaluation,
  type RiderMeasurements,
} from './riderErgonomics';

export interface AutoFitResult {
  adjustments: FitAdjustments;
  evaluation: RiderFitEvaluation;
  changesSummary: string[];
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function roundStep(v: number, step = 5): number {
  return Math.round(v / step) * step;
}

/**
 * Computes a deterministic, biomechanically constrained bike-fit solution for a rider profile
 * and comfort/aero posture slider (0 = Upright Comfort, 0.5 = Neutral, 1 = Aero Sport).
 */
export function computeOptimalFitForRider(
  spec: BikeErgonomicSpec,
  measurements: RiderMeasurements,
  posture01 = 0.5
): AutoFitResult {
  const p = clamp(posture01, 0, 1);
  const adj: FitAdjustments = {
    ...DEFAULT_FIT_ADJUSTMENTS,
    passengerHeightCm: measurements.heightCm,
  };

  // 1. Solve seat height (upright/cruiser/moto) or telescoping crank boom (recumbent)
  if (spec.postureStyle === 'recumbent') {
    if (spec.footMode === 'pedals' && spec.bbPos) {
      let bestBoom = 0;
      let bestErr = Infinity;
      const targetKnee = 146; // Ideal recumbent BDC peak knee angle (deg)
      for (let boomMm = -120; boomMm <= 120; boomMm += 5) {
        const testAdj: FitAdjustments = { ...adj, boomLengthMm: boomMm };
        const ev = evaluateRiderFit(spec, measurements, testAdj);
        const err =
          Math.abs(ev.kneeMaxAngleDeg - targetKnee) +
          (ev.legMaxReachRatio > 0.965 ? (ev.legMaxReachRatio - 0.965) * 600 : 0);
        if (err < bestErr) {
          bestErr = err;
          bestBoom = boomMm;
        }
      }
      adj.boomLengthMm = bestBoom;
    }
  } else if (spec.footMode === 'pedals' && spec.bbPos) {
    // Target Holmes / LeMond window (142°–148° peak knee angle) while avoiding overextension
    const targetKnee = 145;
    let bestSeat = 0;
    let bestErr = Infinity;
    for (let seatMm = -60; seatMm <= 240; seatMm += 5) {
      const testAdj: FitAdjustments = { ...adj, seatHeightMm: seatMm };
      const ev = evaluateRiderFit(spec, measurements, testAdj);
      const overPen = ev.legMaxReachRatio > 0.97 ? (ev.legMaxReachRatio - 0.97) * 900 : 0;
      const standPen = Math.max(0, ev.standoverDeltaMm - 240) * 0.2;
      const err = Math.abs(ev.kneeMaxAngleDeg - targetKnee) + overPen + standPen;
      if (err < bestErr) {
        bestErr = err;
        bestSeat = seatMm;
      }
    }
    adj.seatHeightMm = bestSeat;
  } else {
    // Fixed footpeg moto/utility bike: tune seat height gently for comfortable knee bend & standover
    const scaleSeat = (measurements.inseamCm - 82) * 4.5;
    adj.seatHeightMm = clamp(roundStep(scaleSeat, 5), -50, 60);
  }

  // 2. Saddle fore-aft offset (KOPS bias toward aero forward / comfort rearward)
  if (spec.postureStyle !== 'recumbent') {
    const kopsBias = (p - 0.5) * 30;
    let bestForeAft = 0;
    let bestScore = Infinity;
    for (let faMm = -40; faMm <= 40; faMm += 5) {
      const testAdj: FitAdjustments = { ...adj, saddleForeAftMm: faMm };
      const pose = solveRiderPose(spec, measurements, testAdj, Math.PI * 0.5);
      // Forward pedal spindle at 3 o'clock
      const pedalX = spec.bbPos ? spec.bbPos[0] + (spec.crankRadius ?? 0.153) : pose.ankleR[0] + 0.055;
      const kneeDeltaMm = (pose.kneeR[0] - pedalX) * 1000;
      const err = Math.abs(kneeDeltaMm - kopsBias) + Math.abs(faMm) * 0.25;
      if (err < bestScore) {
        bestScore = err;
        bestForeAft = faMm;
      }
    }
    adj.saddleForeAftMm = spec.footMode === 'pedals' ? bestForeAft : clamp(roundStep(kopsBias, 5), -20, 20);
  }

  // 3. Handlebar reach / rise / width to hit posture01 torso lean, elbow comfort & knee clearance
  const baseLeanByStyle: Record<BikeErgonomicSpec['postureStyle'], [number, number]> = {
    cruiser: [-2, 16],
    upright: [8, 28],
    moto: [12, 34],
    sport: [24, 46],
    recumbent: [-38, -32],
    aero_tt: [66, 80],
  };
  const [leanComfort, leanAero] = baseLeanByStyle[spec.postureStyle];
  const targetLean = leanComfort + (leanAero - leanComfort) * p;
  const targetElbow = 152 - p * 18; // 152° relaxed upright -> 134° athletic aero bend
  const targetWidthDelta = clamp(roundStep((measurements.heightCm - 175) * 2.5, 10), -60, 60);
  adj.barWidthMm = targetWidthDelta;

  if (spec.postureStyle === 'recumbent') {
    // Only gentle reach/rise adjustment for side-stick joysticks or USS handles
    let bestReach = 0;
    let bestRise = 0;
    let bestErr = Infinity;
    for (let dx = -50; dx <= 50; dx += 10) {
      for (let dy = -30; dy <= 50; dy += 10) {
        const testAdj: FitAdjustments = { ...adj, barReachMm: dx, barRiseMm: dy };
        const ev = evaluateRiderFit(spec, measurements, testAdj);
        const reachPen = ev.armReachRatio > 0.9 ? (ev.armReachRatio - 0.9) * 500 : 0;
        const err = Math.abs(ev.elbowAngleDeg - targetElbow) + reachPen + (Math.abs(dx) + Math.abs(dy)) * 0.08;
        if (err < bestErr) {
          bestErr = err;
          bestReach = dx;
          bestRise = dy;
        }
      }
    }
    adj.barReachMm = bestReach;
    adj.barRiseMm = bestRise;
  } else {
    let bestReach = 0;
    let bestRise = 0;
    let bestErr = Infinity;
    for (let dx = -80; dx <= 80; dx += 10) {
      for (let dy = -60; dy <= 140; dy += 10) {
        const testAdj: FitAdjustments = { ...adj, barReachMm: dx, barRiseMm: dy };
        const ev = evaluateRiderFit(spec, measurements, testAdj);
        const issuePen = ev.issues.reduce((s, i) => s + (i.severity === 'critical' ? 500 : 80), 0);
        const kneeClearPen = ev.kneeToBarClearanceMm < 35 ? (35 - ev.kneeToBarClearanceMm) * 8 : 0;
        const reachPen = ev.armReachRatio > 0.89 ? (ev.armReachRatio - 0.89) * 450 : 0;
        const leanErr = Math.abs(ev.torsoLeanDeg - targetLean) * 1.4;
        const elbowErr = Math.abs(ev.elbowAngleDeg - targetElbow) * 0.6;
        const reg = (Math.abs(dx) + Math.abs(dy)) * 0.05;
        const err = issuePen + kneeClearPen + reachPen + leanErr + elbowErr + reg;
        if (err < bestErr) {
          bestErr = err;
          bestReach = dx;
          bestRise = dy;
        }
      }
    }
    adj.barReachMm = bestReach;
    adj.barRiseMm = bestRise;
  }

  const evaluation = evaluateRiderFit(spec, measurements, adj);
  const changesSummary: string[] = [];
  if (adj.seatHeightMm !== 0) {
    changesSummary.push(`Seat ${adj.seatHeightMm > 0 ? '+' : ''}${adj.seatHeightMm} mm`);
  }
  if ((adj.saddleForeAftMm ?? 0) !== 0) {
    changesSummary.push(`Saddle ${adj.saddleForeAftMm! > 0 ? '+' : ''}${adj.saddleForeAftMm} mm fore/aft`);
  }
  if ((adj.boomLengthMm ?? 0) !== 0) {
    changesSummary.push(`Boom ${adj.boomLengthMm! > 0 ? '+' : ''}${adj.boomLengthMm} mm`);
  }
  if (adj.barRiseMm !== 0) {
    changesSummary.push(`Bar rise ${adj.barRiseMm > 0 ? '+' : ''}${adj.barRiseMm} mm`);
  }
  if (adj.barReachMm !== 0) {
    changesSummary.push(`Reach ${adj.barReachMm > 0 ? '+' : ''}${adj.barReachMm} mm`);
  }
  if (adj.barWidthMm !== 0) {
    changesSummary.push(`Width ${adj.barWidthMm > 0 ? '+' : ''}${adj.barWidthMm} mm`);
  }
  if (changesSummary.length === 0) {
    changesSummary.push('Factory stock setup already matches your profile');
  }

  return {
    adjustments: adj,
    evaluation,
    changesSummary,
  };
}
