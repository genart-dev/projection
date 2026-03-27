// Types
export type {
  Vec2,
  Vec3,
  Mat4,
  Camera,
  Viewport,
  ProjectedPoint,
  BoundingBox3D,
} from "./types.js";

// Vec3 operations
export {
  vec3,
  add,
  sub,
  scale as scaleVec3,
  dot,
  cross,
  length,
  lengthSq,
  normalize,
  negate,
  lerp as lerpVec3,
  distance,
  distanceSq,
} from "./vec3.js";

// Mat4 operations
export {
  identity,
  lookAt,
  perspectiveMatrix,
  orthographicMatrix,
  multiply,
  invert,
  transformPoint,
  transformDirection,
  transformPointRaw,
} from "./mat4.js";

// Camera
export { createCamera, updateCamera, viewProjectionMatrix } from "./camera.js";

// Projection
export {
  project,
  projectWithMatrix,
  projectMany,
  unproject,
} from "./project.js";

// Spatial queries
export {
  frustumContainsPoint,
  frustumContainsBox,
  isBackFace,
  scaleAtDepth,
  normalizedDepth,
  distanceTo,
  horizonScreenY,
  deriveVanishingPoints,
} from "./spatial.js";

// Depth sorting
export { depthSort, depthSortIndices } from "./sorting.js";

// Camera presets
export {
  landscapeCamera,
  aerialCamera,
  streetCamera,
  wormEyeCamera,
  isometricCamera,
} from "./presets.js";

// Camera interpolation
export {
  lerpCamera,
  orbitCamera,
  dollyCamera,
  panCamera,
} from "./interpolation.js";
