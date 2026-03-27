/** 2D vector. */
export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

/** 3D vector. Y-up, right-handed coordinate system. */
export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * 4x4 matrix stored as a 16-element Float64Array in column-major order.
 *
 * Column-major layout (OpenGL convention):
 * ```
 * | m[0]  m[4]  m[8]   m[12] |
 * | m[1]  m[5]  m[9]   m[13] |
 * | m[2]  m[6]  m[10]  m[14] |
 * | m[3]  m[7]  m[11]  m[15] |
 * ```
 */
export type Mat4 = Float64Array;

/** Camera definition. Perspective or orthographic projection. */
export interface Camera {
  /** Camera position in world space. */
  readonly position: Vec3;
  /** Look-at target in world space. */
  readonly target: Vec3;
  /** Up vector. Default (0, 1, 0). */
  readonly up: Vec3;
  /** Vertical field of view in degrees (perspective mode). */
  readonly fov: number;
  /** Near clip distance. */
  readonly near: number;
  /** Far clip distance. */
  readonly far: number;
  /** Projection type. */
  readonly projection: "perspective" | "orthographic";
  /** World units visible vertically (orthographic mode only). */
  readonly orthoScale?: number;
}

/** Screen viewport rectangle. */
export interface Viewport {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Result of projecting a 3D point to screen space. */
export interface ProjectedPoint {
  /** Screen X coordinate. */
  readonly x: number;
  /** Screen Y coordinate. */
  readonly y: number;
  /** Normalized depth: 0 (near) to 1 (far). For sorting and atmosphere. */
  readonly depth: number;
  /** World-to-screen scale factor at this depth. */
  readonly scale: number;
  /** Whether the point is within the camera frustum. */
  readonly visible: boolean;
  /** World-unit distance from camera position. */
  readonly distance: number;
}

/** Axis-aligned bounding box in 3D. */
export interface BoundingBox3D {
  readonly min: Vec3;
  readonly max: Vec3;
}
