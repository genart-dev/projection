import type { BoundingBox3D, Camera, Vec2, Vec3, Viewport } from "./types.js";
import { viewProjectionMatrix } from "./camera.js";
import { transformPointRaw } from "./mat4.js";
import { dot, normalize, sub, distance as vec3Distance } from "./vec3.js";

/**
 * Test if a point is inside the camera frustum (after projection, inside NDC cube).
 */
export function frustumContainsPoint(point: Vec3, camera: Camera, viewport: Viewport): boolean {
  const vp = viewProjectionMatrix(camera, viewport);
  const clip = transformPointRaw(vp, point);
  if (clip.w <= 0) return false;
  const ndcX = clip.x / clip.w;
  const ndcY = clip.y / clip.w;
  const ndcZ = clip.z / clip.w;
  return ndcX >= -1 && ndcX <= 1 && ndcY >= -1 && ndcY <= 1 && ndcZ >= -1 && ndcZ <= 1;
}

/**
 * Test a bounding box against the camera frustum.
 * Returns 'inside' if fully contained, 'intersect' if partially visible, 'outside' if not visible.
 *
 * Uses a conservative test: projects all 8 corners and checks NDC bounds.
 */
export function frustumContainsBox(
  box: BoundingBox3D,
  camera: Camera,
  viewport: Viewport,
): "inside" | "intersect" | "outside" {
  const vp = viewProjectionMatrix(camera, viewport);
  const corners: Vec3[] = [
    { x: box.min.x, y: box.min.y, z: box.min.z },
    { x: box.max.x, y: box.min.y, z: box.min.z },
    { x: box.min.x, y: box.max.y, z: box.min.z },
    { x: box.max.x, y: box.max.y, z: box.min.z },
    { x: box.min.x, y: box.min.y, z: box.max.z },
    { x: box.max.x, y: box.min.y, z: box.max.z },
    { x: box.min.x, y: box.max.y, z: box.max.z },
    { x: box.max.x, y: box.max.y, z: box.max.z },
  ];

  let allInside = true;
  let anyInside = false;

  for (const corner of corners) {
    const clip = transformPointRaw(vp, corner);
    if (clip.w <= 0) {
      allInside = false;
      continue;
    }
    const ndcX = clip.x / clip.w;
    const ndcY = clip.y / clip.w;
    const ndcZ = clip.z / clip.w;
    const inside =
      ndcX >= -1 && ndcX <= 1 && ndcY >= -1 && ndcY <= 1 && ndcZ >= -1 && ndcZ <= 1;
    if (inside) {
      anyInside = true;
    } else {
      allInside = false;
    }
  }

  if (allInside) return "inside";
  if (anyInside) return "intersect";

  // Even if no corners are inside, the box could still intersect the frustum
  // (e.g. a large box surrounding the camera). For a conservative test,
  // check if the projected AABB of all corners overlaps the NDC cube.
  let minNdcX = Infinity,
    maxNdcX = -Infinity;
  let minNdcY = Infinity,
    maxNdcY = -Infinity;
  let behindCount = 0;

  for (const corner of corners) {
    const clip = transformPointRaw(vp, corner);
    if (clip.w <= 0) {
      behindCount++;
      continue;
    }
    const ndcX = clip.x / clip.w;
    const ndcY = clip.y / clip.w;
    minNdcX = Math.min(minNdcX, ndcX);
    maxNdcX = Math.max(maxNdcX, ndcX);
    minNdcY = Math.min(minNdcY, ndcY);
    maxNdcY = Math.max(maxNdcY, ndcY);
  }

  // If some corners are behind and some in front, the box straddles the near plane
  if (behindCount > 0 && behindCount < 8) return "intersect";

  // All behind camera
  if (behindCount === 8) return "outside";

  // Check 2D overlap between projected AABB and NDC square
  if (maxNdcX < -1 || minNdcX > 1 || maxNdcY < -1 || minNdcY > 1) return "outside";
  return "intersect";
}

/**
 * Test if a face is a back face (facing away from the camera).
 * Uses the dot product between the face normal and the camera-to-face direction.
 */
export function isBackFace(faceNormal: Vec3, faceCenter: Vec3, camera: Camera): boolean {
  const toCamera = sub(camera.position, faceCenter);
  return dot(faceNormal, toCamera) <= 0;
}

/**
 * Get the world-to-screen scale factor at a given world point.
 * Returns how many screen pixels correspond to 1 world unit at that depth.
 */
export function scaleAtDepth(
  worldPoint: Vec3,
  camera: Camera,
  viewport: Viewport,
): number {
  const vp = viewProjectionMatrix(camera, viewport);
  const clip = transformPointRaw(vp, worldPoint);
  if (clip.w <= 0) return 0;

  if (camera.projection === "perspective") {
    const fovRad = (camera.fov * Math.PI) / 180;
    return (viewport.height / 2) * (1 / Math.tan(fovRad / 2)) / clip.w;
  }
  return viewport.height / (camera.orthoScale ?? 10);
}

/**
 * Get the normalized depth (0 = near plane, 1 = far plane) of a world point.
 */
export function normalizedDepth(point: Vec3, camera: Camera, viewport: Viewport): number {
  const vp = viewProjectionMatrix(camera, viewport);
  const clip = transformPointRaw(vp, point);
  if (clip.w <= 0) return -1;
  const ndcZ = clip.z / clip.w;
  return (ndcZ + 1) / 2;
}

/**
 * Get the world-unit distance from the camera to a point.
 */
export function distanceTo(point: Vec3, camera: Camera): number {
  return vec3Distance(point, camera.position);
}

/**
 * Compute the screen Y coordinate of the horizon line.
 * The horizon is where the camera's look direction intersects Y = camera.position.y
 * at infinite distance, projected to screen space.
 */
export function horizonScreenY(camera: Camera, viewport: Viewport): number {
  // The horizon is the projection of a point at eye level, infinitely far away.
  // We approximate by projecting a point very far along the horizontal
  // component of the look direction.
  const lookDir = normalize(sub(camera.target, camera.position));

  // Horizontal direction (project lookDir onto XZ plane)
  const horizDir = normalize({ x: lookDir.x, y: 0, z: lookDir.z });
  if (horizDir.x === 0 && horizDir.z === 0) {
    // Looking straight up or down — horizon is at screen center
    return viewport.y + viewport.height / 2;
  }

  const farPoint: Vec3 = {
    x: camera.position.x + horizDir.x * camera.far * 0.99,
    y: camera.position.y,
    z: camera.position.z + horizDir.z * camera.far * 0.99,
  };

  const vp = viewProjectionMatrix(camera, viewport);
  const clip = transformPointRaw(vp, farPoint);
  if (clip.w <= 0) return viewport.y + viewport.height / 2;

  const ndcY = clip.y / clip.w;
  return viewport.y + ((1 - ndcY) / 2) * viewport.height;
}

/**
 * Derive vanishing point screen positions from a camera.
 *
 * - `left`: VP for lines parallel to the world X axis (projects to screen position)
 * - `right`: VP for lines parallel to the world -X axis (same point, opposite direction)
 * - `vertical`: VP for lines parallel to the world Y axis (only meaningful for 3-point perspective)
 *
 * Returns undefined for a VP direction if it projects behind the camera.
 */
export function deriveVanishingPoints(
  camera: Camera,
  viewport: Viewport,
): { left?: Vec2; right?: Vec2; vertical?: Vec2 } {
  const vp = viewProjectionMatrix(camera, viewport);

  // A VP is where a world-space direction converges on screen.
  // Project a point very far along each axis from the camera.
  const far = camera.far * 0.99;

  const projectDir = (dir: Vec3): Vec2 | undefined => {
    const point: Vec3 = {
      x: camera.position.x + dir.x * far,
      y: camera.position.y + dir.y * far,
      z: camera.position.z + dir.z * far,
    };
    const clip = transformPointRaw(vp, point);
    if (clip.w <= 0) return undefined;
    const ndcX = clip.x / clip.w;
    const ndcY = clip.y / clip.w;
    return {
      x: viewport.x + ((ndcX + 1) / 2) * viewport.width,
      y: viewport.y + ((1 - ndcY) / 2) * viewport.height,
    };
  };

  return {
    left: projectDir({ x: 1, y: 0, z: 0 }),
    right: projectDir({ x: -1, y: 0, z: 0 }),
    vertical: projectDir({ x: 0, y: 1, z: 0 }),
  };
}
