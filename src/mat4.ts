import type { Mat4, Vec3 } from "./types.js";
import { cross, dot, normalize, sub } from "./vec3.js";

/** Create an identity matrix. */
export function identity(): Mat4 {
  const m = new Float64Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

/**
 * Build a view matrix (world-to-camera transform).
 * Uses right-handed convention: camera looks along -Z in view space.
 */
export function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
  const f = normalize(sub(target, eye)); // forward (toward target)
  const s = normalize(cross(up, f)); // right (+X when looking along +Z)
  const u = cross(f, s); // recalculated up

  const m = new Float64Array(16);
  m[0] = s.x;
  m[1] = u.x;
  m[2] = -f.x;
  m[3] = 0;
  m[4] = s.y;
  m[5] = u.y;
  m[6] = -f.y;
  m[7] = 0;
  m[8] = s.z;
  m[9] = u.z;
  m[10] = -f.z;
  m[11] = 0;
  m[12] = -dot(s, eye);
  m[13] = -dot(u, eye);
  m[14] = dot(f, eye);
  m[15] = 1;
  return m;
}

/** Build a perspective projection matrix. */
export function perspectiveMatrix(
  fovDegrees: number,
  aspect: number,
  near: number,
  far: number,
): Mat4 {
  const fovRad = (fovDegrees * Math.PI) / 180;
  const f = 1 / Math.tan(fovRad / 2);
  const rangeInv = 1 / (near - far);

  const m = new Float64Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * rangeInv;
  m[11] = -1;
  m[14] = 2 * far * near * rangeInv;
  return m;
}

/** Build an orthographic projection matrix. */
export function orthographicMatrix(
  left: number,
  right: number,
  bottom: number,
  top: number,
  near: number,
  far: number,
): Mat4 {
  const m = new Float64Array(16);
  m[0] = 2 / (right - left);
  m[5] = 2 / (top - bottom);
  m[10] = -2 / (far - near);
  m[12] = -(right + left) / (right - left);
  m[13] = -(top + bottom) / (top - bottom);
  m[14] = -(far + near) / (far - near);
  m[15] = 1;
  return m;
}

/** Multiply two 4x4 matrices: result = a * b. */
export function multiply(a: Mat4, b: Mat4): Mat4 {
  const r = new Float64Array(16);
  for (let col = 0; col < 4; col++) {
    const c0 = b[col * 4]!;
    const c1 = b[col * 4 + 1]!;
    const c2 = b[col * 4 + 2]!;
    const c3 = b[col * 4 + 3]!;
    for (let row = 0; row < 4; row++) {
      r[col * 4 + row] =
        a[row]! * c0 +
        a[4 + row]! * c1 +
        a[8 + row]! * c2 +
        a[12 + row]! * c3;
    }
  }
  return r;
}

/**
 * Invert a 4x4 matrix. Returns null if the matrix is singular.
 * Uses cofactor expansion.
 */
export function invert(m: Mat4): Mat4 | null {
  const a00 = m[0]!,
    a01 = m[1]!,
    a02 = m[2]!,
    a03 = m[3]!;
  const a10 = m[4]!,
    a11 = m[5]!,
    a12 = m[6]!,
    a13 = m[7]!;
  const a20 = m[8]!,
    a21 = m[9]!,
    a22 = m[10]!,
    a23 = m[11]!;
  const a30 = m[12]!,
    a31 = m[13]!,
    a32 = m[14]!,
    a33 = m[15]!;

  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;

  const det =
    b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) return null;

  const invDet = 1 / det;
  const r = new Float64Array(16);
  r[0] = (a11 * b11 - a12 * b10 + a13 * b09) * invDet;
  r[1] = (a02 * b10 - a01 * b11 - a03 * b09) * invDet;
  r[2] = (a31 * b05 - a32 * b04 + a33 * b03) * invDet;
  r[3] = (a22 * b04 - a21 * b05 - a23 * b03) * invDet;
  r[4] = (a12 * b08 - a10 * b11 - a13 * b07) * invDet;
  r[5] = (a00 * b11 - a02 * b08 + a03 * b07) * invDet;
  r[6] = (a32 * b02 - a30 * b05 - a33 * b01) * invDet;
  r[7] = (a20 * b05 - a22 * b02 + a23 * b01) * invDet;
  r[8] = (a10 * b10 - a11 * b08 + a13 * b06) * invDet;
  r[9] = (a01 * b08 - a00 * b10 - a03 * b06) * invDet;
  r[10] = (a30 * b04 - a31 * b02 + a33 * b00) * invDet;
  r[11] = (a21 * b02 - a20 * b04 - a23 * b00) * invDet;
  r[12] = (a11 * b07 - a10 * b09 - a12 * b06) * invDet;
  r[13] = (a00 * b09 - a01 * b07 + a02 * b06) * invDet;
  r[14] = (a31 * b01 - a30 * b03 - a32 * b00) * invDet;
  r[15] = (a20 * b03 - a21 * b01 + a22 * b00) * invDet;
  return r;
}

/** Transform a Vec3 by a Mat4 as a point (w=1). Returns the projected Vec3 after w-divide. */
export function transformPoint(m: Mat4, v: Vec3): Vec3 {
  const w = m[3]! * v.x + m[7]! * v.y + m[11]! * v.z + m[15]!;
  return {
    x: (m[0]! * v.x + m[4]! * v.y + m[8]! * v.z + m[12]!) / w,
    y: (m[1]! * v.x + m[5]! * v.y + m[9]! * v.z + m[13]!) / w,
    z: (m[2]! * v.x + m[6]! * v.y + m[10]! * v.z + m[14]!) / w,
  };
}

/** Transform a Vec3 by a Mat4 as a direction (w=0). No w-divide. */
export function transformDirection(m: Mat4, v: Vec3): Vec3 {
  return {
    x: m[0]! * v.x + m[4]! * v.y + m[8]! * v.z,
    y: m[1]! * v.x + m[5]! * v.y + m[9]! * v.z,
    z: m[2]! * v.x + m[6]! * v.y + m[10]! * v.z,
  };
}

/**
 * Transform a Vec3 by a Mat4 and return the raw clip-space coordinates
 * (x, y, z, w) before w-divide. Used by projection.
 */
export function transformPointRaw(
  m: Mat4,
  v: Vec3,
): { x: number; y: number; z: number; w: number } {
  return {
    x: m[0]! * v.x + m[4]! * v.y + m[8]! * v.z + m[12]!,
    y: m[1]! * v.x + m[5]! * v.y + m[9]! * v.z + m[13]!,
    z: m[2]! * v.x + m[6]! * v.y + m[10]! * v.z + m[14]!,
    w: m[3]! * v.x + m[7]! * v.y + m[11]! * v.z + m[15]!,
  };
}
