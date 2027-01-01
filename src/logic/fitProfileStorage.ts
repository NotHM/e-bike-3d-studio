import type { BikeModelId } from '../types/studio';
import {
  DEFAULT_FIT_ADJUSTMENTS,
  DEFAULT_RIDER_MEASUREMENTS,
  type FitAdjustments,
  type RiderMeasurements,
} from './riderErgonomics';

export type VehicleModelId = Exclude<BikeModelId, 'wheel_00'>;

export interface SavedFitProfile {
  version: 1;
  riderMeasurements: RiderMeasurements;
  posture01: number;
  passengerHeightCm: number;
  perModelAdjustments: Partial<Record<VehicleModelId, FitAdjustments>>;
}

export const FIT_PROFILE_STORAGE_KEY = 'sparky.bikeFit.v1';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function asFinite(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

function sanitizeMeasurements(raw: unknown): RiderMeasurements {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const heightCm = clamp(asFinite(obj.heightCm, DEFAULT_RIDER_MEASUREMENTS.heightCm), 150, 205);
  return {
    heightCm,
    inseamCm: clamp(asFinite(obj.inseamCm, Math.round(heightCm * 0.468)), 68, 98),
    torsoRatio: clamp(asFinite(obj.torsoRatio, DEFAULT_RIDER_MEASUREMENTS.torsoRatio), 0.9, 1.1),
    armRatio: clamp(asFinite(obj.armRatio, DEFAULT_RIDER_MEASUREMENTS.armRatio), 0.9, 1.1),
  };
}

function sanitizeAdjustments(raw: unknown): FitAdjustments {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    seatHeightMm: clamp(asFinite(obj.seatHeightMm, 0), -60, 240),
    barReachMm: clamp(asFinite(obj.barReachMm, 0), -80, 80),
    barRiseMm: clamp(asFinite(obj.barRiseMm, 0), -60, 140),
    barWidthMm: clamp(asFinite(obj.barWidthMm, 0), -100, 100),
    saddleForeAftMm: clamp(asFinite(obj.saddleForeAftMm, 0), -40, 40),
    boomLengthMm: clamp(asFinite(obj.boomLengthMm, 0), -120, 120),
    passengerHeightCm: clamp(asFinite(obj.passengerHeightCm, 170), 140, 205),
  };
}

export function createDefaultFitProfile(): SavedFitProfile {
  return {
    version: 1,
    riderMeasurements: { ...DEFAULT_RIDER_MEASUREMENTS },
    posture01: 0.5,
    passengerHeightCm: 170,
    perModelAdjustments: {},
  };
}

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadFitProfile(
  storage: Pick<Storage, 'getItem'> | null | undefined = getDefaultStorage()
): SavedFitProfile {
  if (!storage) return createDefaultFitProfile();
  try {
    const raw = storage.getItem(FIT_PROFILE_STORAGE_KEY);
    if (!raw) return createDefaultFitProfile();
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return createDefaultFitProfile();

    const perModelAdjustments: Partial<Record<VehicleModelId, FitAdjustments>> = {};
    const rawModels = parsed.perModelAdjustments;
    if (rawModels && typeof rawModels === 'object') {
      for (const [k, v] of Object.entries(rawModels as Record<string, unknown>)) {
        perModelAdjustments[k as VehicleModelId] = sanitizeAdjustments(v);
      }
    }

    return {
      version: 1,
      riderMeasurements: sanitizeMeasurements(parsed.riderMeasurements),
      posture01: clamp(asFinite(parsed.posture01, 0.5), 0, 1),
      passengerHeightCm: clamp(asFinite(parsed.passengerHeightCm, 170), 140, 205),
      perModelAdjustments,
    };
  } catch {
    return createDefaultFitProfile();
  }
}

export function saveFitProfile(
  profile: SavedFitProfile,
  storage: Pick<Storage, 'setItem'> | null | undefined = getDefaultStorage()
): boolean {
  if (!storage) return false;
  try {
    const sanitized: SavedFitProfile = {
      version: 1,
      riderMeasurements: sanitizeMeasurements(profile.riderMeasurements),
      posture01: clamp(asFinite(profile.posture01, 0.5), 0, 1),
      passengerHeightCm: clamp(asFinite(profile.passengerHeightCm, 170), 140, 205),
      perModelAdjustments: Object.fromEntries(
        Object.entries(profile.perModelAdjustments).map(([k, v]) => [k, sanitizeAdjustments(v)])
      ) as Partial<Record<VehicleModelId, FitAdjustments>>,
    };
    storage.setItem(FIT_PROFILE_STORAGE_KEY, JSON.stringify(sanitized));
    return true;
  } catch {
    return false;
  }
}

export function clearFitProfile(
  storage: Pick<Storage, 'removeItem'> | null | undefined = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(FIT_PROFILE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getModelAdjustments(
  profile: SavedFitProfile,
  modelId: VehicleModelId
): FitAdjustments {
  const existing = profile.perModelAdjustments[modelId];
  return existing ? sanitizeAdjustments(existing) : { ...DEFAULT_FIT_ADJUSTMENTS };
}

export function withModelAdjustments(
  profile: SavedFitProfile,
  modelId: VehicleModelId,
  adj: FitAdjustments
): SavedFitProfile {
  return {
    ...profile,
    perModelAdjustments: {
      ...profile.perModelAdjustments,
      [modelId]: sanitizeAdjustments(adj),
    },
  };
}
