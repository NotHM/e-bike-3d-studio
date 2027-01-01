import type { BikePartMeta } from '../types/studio';

export interface SphericalCameraCoords {
  theta: number;
  phi: number;
  radius: number;
  target: [number, number, number];
}

export function clampPhi(phi: number): number {
  return Math.max(0.15, Math.min(Math.PI * 0.495, phi));
}

export function clampRadius(radius: number): number {
  return Math.max(1.2, Math.min(6.2, radius));
}

export function computeSphericalPosition(cam: SphericalCameraCoords): [number, number, number] {
  const sinPhi = Math.sin(cam.phi);
  return [
    cam.target[0] + cam.radius * sinPhi * Math.sin(cam.theta),
    cam.target[1] + cam.radius * Math.cos(cam.phi),
    cam.target[2] + cam.radius * sinPhi * Math.cos(cam.theta),
  ];
}

export function dampScalar(current: number, target: number, lambda: number, dt: number): number {
  if (dt <= 0) return current;
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export function computeExplodedPosition(
  basePos: [number, number, number],
  explodeVec: [number, number, number],
  explodeFactor: number
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, explodeFactor));
  return [
    basePos[0] + explodeVec[0] * clamped,
    basePos[1] + explodeVec[1] * clamped,
    basePos[2] + explodeVec[2] * clamped,
  ];
}

export function stepDriveSpeed(
  currentSpeed: number,
  driveActive: boolean,
  maxSpeed: number,
  dt: number
): number {
  const target = driveActive ? maxSpeed : 0;
  const next = dampScalar(currentSpeed, target, 2.8, dt);
  if (!driveActive && next < 0.03) return 0;
  return next;
}

export function computeWheelSpinDelta(speedMph: number, dt: number): {
  wheelDeltaRad: number;
  crankDeltaRad: number;
} {
  if (speedMph <= 0.05 || dt <= 0) {
    return { wheelDeltaRad: 0, crankDeltaRad: 0 };
  }
  // Normalized visual spin rate calibrated to 60fps baseline; 16T/48T matches chain velocity
  const wheelDeltaRad = -speedMph * 0.51 * dt;
  const crankDeltaRad = wheelDeltaRad * (16 / 48);
  return { wheelDeltaRad, crankDeltaRad };
}

export function filterParts(
  parts: BikePartMeta[],
  query: string,
  categoryFilter: string
): BikePartMeta[] {
  const q = query.trim().toLowerCase();
  return parts.filter((part) => {
    const matchesCat = categoryFilter === 'All' || part.category === categoryFilter;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      part.name.toLowerCase().includes(q) ||
      part.category.toLowerCase().includes(q) ||
      part.desc.toLowerCase().includes(q) ||
      part.subcomponents.some(
        (sub) =>
          sub.name.toLowerCase().includes(q) || sub.role.toLowerCase().includes(q)
      )
    );
  });
}
