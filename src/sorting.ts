import type { Camera, Vec3 } from "./types.js";
import { distanceSq } from "./vec3.js";

/**
 * Sort items by depth (back-to-front by default: farthest first).
 * Uses squared distance to avoid sqrt per item.
 */
export function depthSort<T>(
  items: T[],
  positionFn: (item: T) => Vec3,
  camera: Camera,
): T[] {
  const camPos = camera.position;
  return [...items].sort((a, b) => {
    const da = distanceSq(positionFn(a), camPos);
    const db = distanceSq(positionFn(b), camPos);
    return db - da; // farthest first (painter's algorithm)
  });
}

/**
 * Return indices sorted by depth (back-to-front: farthest first).
 */
export function depthSortIndices(positions: Vec3[], camera: Camera): number[] {
  const camPos = camera.position;
  const indices = positions.map((_, i) => i);
  indices.sort((a, b) => {
    const pa = positions[a]!;
    const pb = positions[b]!;
    return distanceSq(pb, camPos) - distanceSq(pa, camPos);
  });
  return indices;
}
