import type { Camera } from "./types.js";
import { createCamera } from "./camera.js";

/**
 * Landscape camera — standing eye-height, looking toward distant horizon.
 * Default: 1.7m eye height, 60° FOV, looking slightly above horizon.
 */
export function landscapeCamera(options?: {
  eyeHeight?: number;
  lookDistance?: number;
  lookElevation?: number;
  fov?: number;
}): Camera {
  const eyeHeight = options?.eyeHeight ?? 1.7;
  const lookDistance = options?.lookDistance ?? 100;
  const lookElevation = options?.lookElevation ?? 0.3;
  return createCamera({
    position: { x: 0, y: eyeHeight, z: 0 },
    target: { x: 0, y: lookElevation, z: lookDistance },
    fov: options?.fov ?? 60,
  });
}

/**
 * Aerial camera — elevated position looking down at an angle.
 * Default: 200m altitude, 45° down, 50° FOV.
 */
export function aerialCamera(options?: {
  altitude?: number;
  lookAngle?: number;
  fov?: number;
}): Camera {
  const altitude = options?.altitude ?? 200;
  const angleDeg = options?.lookAngle ?? 45;
  const angleRad = (angleDeg * Math.PI) / 180;
  const lookDistance = altitude / Math.tan(angleRad);
  return createCamera({
    position: { x: 0, y: altitude, z: 0 },
    target: { x: 0, y: 0, z: lookDistance },
    fov: options?.fov ?? 50,
  });
}

/**
 * Street-level camera — eye-height, optionally rotated horizontally.
 * Default: 1.7m, straight ahead, 55° FOV (natural perspective).
 */
export function streetCamera(options?: {
  eyeHeight?: number;
  lookDirection?: number;
  fov?: number;
}): Camera {
  const eyeHeight = options?.eyeHeight ?? 1.7;
  const angleDeg = options?.lookDirection ?? 0;
  const angleRad = (angleDeg * Math.PI) / 180;
  const lookDist = 50;
  return createCamera({
    position: { x: 0, y: eyeHeight, z: 0 },
    target: {
      x: Math.sin(angleRad) * lookDist,
      y: eyeHeight * 0.8,
      z: Math.cos(angleRad) * lookDist,
    },
    fov: options?.fov ?? 55,
  });
}

/**
 * Worm's-eye camera — low position looking upward.
 * Default: 0.3m height, 60° tilt upward, 75° FOV (dramatic).
 */
export function wormEyeCamera(options?: {
  groundLevel?: number;
  tiltAngle?: number;
  fov?: number;
}): Camera {
  const groundLevel = options?.groundLevel ?? 0.3;
  const tiltDeg = options?.tiltAngle ?? 60;
  const tiltRad = (tiltDeg * Math.PI) / 180;
  const lookDist = 30;
  return createCamera({
    position: { x: 0, y: groundLevel, z: 0 },
    target: {
      x: 0,
      y: groundLevel + Math.sin(tiltRad) * lookDist,
      z: Math.cos(tiltRad) * lookDist,
    },
    fov: options?.fov ?? 75,
  });
}

/**
 * Isometric camera — orthographic projection at a fixed angle.
 * Default: 30° angle, 100 units visible vertically.
 */
export function isometricCamera(options?: {
  angle?: number;
  distance?: number;
  orthoScale?: number;
}): Camera {
  const angleDeg = options?.angle ?? 30;
  const angleRad = (angleDeg * Math.PI) / 180;
  const dist = options?.distance ?? 200;
  return createCamera({
    position: {
      x: -Math.cos(angleRad) * dist,
      y: Math.sin(angleRad) * dist + dist * 0.5,
      z: -Math.cos(angleRad) * dist,
    },
    target: { x: 0, y: 0, z: 0 },
    projection: "orthographic",
    orthoScale: options?.orthoScale ?? 100,
  });
}
