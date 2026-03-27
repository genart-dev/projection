import type { Camera, Mat4, ProjectedPoint, Vec3, Viewport } from "./types.js";
import { transformPointRaw } from "./mat4.js";
import { viewProjectionMatrix } from "./camera.js";
import { distance as vec3Distance } from "./vec3.js";
import { invert } from "./mat4.js";

/**
 * Project a world-space point to screen coordinates.
 *
 * Screen coordinates: (0,0) = top-left of viewport, (width, height) = bottom-right.
 * Depth: 0 = near plane, 1 = far plane.
 */
export function project(
  point: Vec3,
  camera: Camera,
  viewport: Viewport,
): ProjectedPoint {
  const vp = viewProjectionMatrix(camera, viewport);
  return projectWithMatrix(point, vp, camera, viewport);
}

/**
 * Project a world-space point using a precomputed view-projection matrix.
 * Use this when projecting many points with the same camera to avoid
 * recomputing the matrix for each point.
 */
export function projectWithMatrix(
  point: Vec3,
  vpMatrix: Mat4,
  camera: Camera,
  viewport: Viewport,
): ProjectedPoint {
  const clip = transformPointRaw(vpMatrix, point);

  // Behind the camera
  if (clip.w <= 0) {
    return {
      x: 0,
      y: 0,
      depth: -1,
      scale: 0,
      visible: false,
      distance: vec3Distance(point, camera.position),
    };
  }

  // NDC: -1 to +1
  const ndcX = clip.x / clip.w;
  const ndcY = clip.y / clip.w;
  const ndcZ = clip.z / clip.w;

  // Screen coordinates (Y flipped: NDC +Y is up, screen +Y is down)
  const screenX = viewport.x + ((ndcX + 1) / 2) * viewport.width;
  const screenY = viewport.y + ((1 - ndcY) / 2) * viewport.height;

  // Normalized depth 0..1
  const depth = (ndcZ + 1) / 2;

  // Visibility: inside NDC cube
  const visible =
    ndcX >= -1 && ndcX <= 1 && ndcY >= -1 && ndcY <= 1 && ndcZ >= -1 && ndcZ <= 1;

  // Scale factor: how many screen pixels per world unit at this depth.
  // For perspective, scale = (viewport.height / 2) * projectionMatrix[5] / clip.w
  // This gives us the vertical scale; we use it as a general scale factor.
  const fovRad = (camera.fov * Math.PI) / 180;
  const projScale =
    camera.projection === "perspective"
      ? (viewport.height / 2) * (1 / Math.tan(fovRad / 2)) / clip.w
      : (viewport.height / (camera.orthoScale ?? 10));

  return {
    x: screenX,
    y: screenY,
    depth,
    scale: projScale,
    visible,
    distance: vec3Distance(point, camera.position),
  };
}

/**
 * Project many points efficiently using a single precomputed matrix.
 */
export function projectMany(
  points: Vec3[],
  camera: Camera,
  viewport: Viewport,
): ProjectedPoint[] {
  const vp = viewProjectionMatrix(camera, viewport);
  return points.map((p) => projectWithMatrix(p, vp, camera, viewport));
}

/**
 * Unproject a screen point back to world space.
 *
 * @param screenX - Screen X coordinate
 * @param screenY - Screen Y coordinate
 * @param depth - Normalized depth 0 (near) to 1 (far)
 * @param camera - Camera
 * @param viewport - Viewport
 * @returns World-space position, or null if the matrix is singular
 */
export function unproject(
  screenX: number,
  screenY: number,
  depth: number,
  camera: Camera,
  viewport: Viewport,
): Vec3 | null {
  const vp = viewProjectionMatrix(camera, viewport);
  const inv = invert(vp);
  if (!inv) return null;

  // Screen to NDC
  const ndcX = ((screenX - viewport.x) / viewport.width) * 2 - 1;
  const ndcY = 1 - ((screenY - viewport.y) / viewport.height) * 2;
  const ndcZ = depth * 2 - 1;

  const clip = transformPointRaw(inv, { x: ndcX, y: ndcY, z: ndcZ });
  if (Math.abs(clip.w) < 1e-12) return null;

  return {
    x: clip.x / clip.w,
    y: clip.y / clip.w,
    z: clip.z / clip.w,
  };
}
