import type { Camera, Mat4, Viewport } from "./types.js";
import { lookAt, multiply, orthographicMatrix, perspectiveMatrix } from "./mat4.js";

const DEFAULT_UP = { x: 0, y: 1, z: 0 } as const;

/** Create a camera with sensible defaults. */
export function createCamera(options?: Partial<Camera>): Camera {
  return {
    position: options?.position ?? { x: 0, y: 1.7, z: 0 },
    target: options?.target ?? { x: 0, y: 0.5, z: 100 },
    up: options?.up ?? DEFAULT_UP,
    fov: options?.fov ?? 60,
    near: options?.near ?? 0.1,
    far: options?.far ?? 10000,
    projection: options?.projection ?? "perspective",
    orthoScale: options?.orthoScale,
  };
}

/** Create a new camera with updated properties. */
export function updateCamera(camera: Camera, updates: Partial<Camera>): Camera {
  return { ...camera, ...updates };
}

/** Compute the combined view-projection matrix for a camera and viewport. */
export function viewProjectionMatrix(camera: Camera, viewport: Viewport): Mat4 {
  const view = lookAt(camera.position, camera.target, camera.up);
  const aspect = viewport.width / viewport.height;

  let proj: Mat4;
  if (camera.projection === "orthographic") {
    const scale = camera.orthoScale ?? 10;
    const halfH = scale / 2;
    const halfW = halfH * aspect;
    proj = orthographicMatrix(-halfW, halfW, -halfH, halfH, camera.near, camera.far);
  } else {
    proj = perspectiveMatrix(camera.fov, aspect, camera.near, camera.far);
  }

  return multiply(proj, view);
}
