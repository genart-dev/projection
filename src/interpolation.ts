import type { Camera, Vec3 } from "./types.js";
import { add, cross, normalize, scale, sub } from "./vec3.js";
import { lerp as lerpVec3 } from "./vec3.js";

/** Linear interpolation between two cameras. */
export function lerpCamera(a: Camera, b: Camera, t: number): Camera {
  return {
    position: lerpVec3(a.position, b.position, t),
    target: lerpVec3(a.target, b.target, t),
    up: normalize(lerpVec3(a.up, b.up, t)),
    fov: a.fov + (b.fov - a.fov) * t,
    near: a.near + (b.near - a.near) * t,
    far: a.far + (b.far - a.far) * t,
    projection: t < 0.5 ? a.projection : b.projection,
    orthoScale:
      a.orthoScale != null && b.orthoScale != null
        ? a.orthoScale + (b.orthoScale - a.orthoScale) * t
        : (t < 0.5 ? a.orthoScale : b.orthoScale),
  };
}

/**
 * Orbit the camera around a center point.
 *
 * @param camera - Current camera
 * @param angleX - Horizontal rotation in radians (positive = rotate right)
 * @param angleY - Vertical rotation in radians (positive = rotate up)
 * @param center - Orbit center (defaults to camera target)
 */
export function orbitCamera(
  camera: Camera,
  angleX: number,
  angleY: number,
  center?: Vec3,
): Camera {
  const pivot = center ?? camera.target;
  const offset = sub(camera.position, pivot);

  // Horizontal rotation (around world Y axis)
  const cosX = Math.cos(angleX);
  const sinX = Math.sin(angleX);
  let rotated: Vec3 = {
    x: offset.x * cosX + offset.z * sinX,
    y: offset.y,
    z: -offset.x * sinX + offset.z * cosX,
  };

  // Vertical rotation (around the camera's right vector)
  const forward = normalize(sub(pivot, add(pivot, rotated)));
  const right = normalize(cross(camera.up, forward));
  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);

  // Rodrigues rotation around `right` axis
  const dotRR = right.x * rotated.x + right.y * rotated.y + right.z * rotated.z;
  const crossRR = cross(right, rotated);
  rotated = {
    x: rotated.x * cosY + crossRR.x * sinY + right.x * dotRR * (1 - cosY),
    y: rotated.y * cosY + crossRR.y * sinY + right.y * dotRR * (1 - cosY),
    z: rotated.z * cosY + crossRR.z * sinY + right.z * dotRR * (1 - cosY),
  };

  return {
    ...camera,
    position: add(pivot, rotated),
  };
}

/**
 * Dolly the camera forward/backward along its look direction.
 *
 * @param camera - Current camera
 * @param distance - Positive = move toward target, negative = move away
 */
export function dollyCamera(camera: Camera, distance: number): Camera {
  const dir = normalize(sub(camera.target, camera.position));
  const move = scale(dir, distance);
  return {
    ...camera,
    position: add(camera.position, move),
    target: add(camera.target, move),
  };
}

/**
 * Pan the camera (shift left/right/up/down) without changing the look direction.
 *
 * @param camera - Current camera
 * @param dx - World units to move right (negative = left)
 * @param dy - World units to move up (negative = down)
 */
export function panCamera(camera: Camera, dx: number, dy: number): Camera {
  const forward = normalize(sub(camera.target, camera.position));
  const right = normalize(cross(camera.up, forward));
  const up = cross(forward, right);
  const offset = add(scale(right, dx), scale(up, dy));
  return {
    ...camera,
    position: add(camera.position, offset),
    target: add(camera.target, offset),
  };
}
