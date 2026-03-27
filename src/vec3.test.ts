import { describe, expect, it } from "vitest";
import {
  vec3,
  add,
  sub,
  scale,
  dot,
  cross,
  length,
  lengthSq,
  normalize,
  negate,
  lerp,
  distance,
  distanceSq,
} from "./vec3.js";

describe("vec3", () => {
  it("creates a vector", () => {
    const v = vec3(1, 2, 3);
    expect(v).toEqual({ x: 1, y: 2, z: 3 });
  });

  it("adds two vectors", () => {
    expect(add(vec3(1, 2, 3), vec3(4, 5, 6))).toEqual({ x: 5, y: 7, z: 9 });
  });

  it("subtracts two vectors", () => {
    expect(sub(vec3(5, 7, 9), vec3(4, 5, 6))).toEqual({ x: 1, y: 2, z: 3 });
  });

  it("scales a vector", () => {
    expect(scale(vec3(1, 2, 3), 2)).toEqual({ x: 2, y: 4, z: 6 });
  });

  it("computes dot product", () => {
    expect(dot(vec3(1, 0, 0), vec3(0, 1, 0))).toBe(0);
    expect(dot(vec3(1, 0, 0), vec3(1, 0, 0))).toBe(1);
    expect(dot(vec3(1, 2, 3), vec3(4, 5, 6))).toBe(32);
  });

  it("computes cross product", () => {
    // X cross Y = Z
    expect(cross(vec3(1, 0, 0), vec3(0, 1, 0))).toEqual({ x: 0, y: 0, z: 1 });
    // Y cross X = -Z
    expect(cross(vec3(0, 1, 0), vec3(1, 0, 0))).toEqual({ x: 0, y: 0, z: -1 });
  });

  it("computes length", () => {
    expect(length(vec3(3, 4, 0))).toBe(5);
    expect(length(vec3(0, 0, 0))).toBe(0);
  });

  it("computes squared length", () => {
    expect(lengthSq(vec3(3, 4, 0))).toBe(25);
  });

  it("normalizes a vector", () => {
    const n = normalize(vec3(3, 0, 0));
    expect(n.x).toBeCloseTo(1);
    expect(n.y).toBeCloseTo(0);
    expect(n.z).toBeCloseTo(0);
  });

  it("normalizes zero vector to zero", () => {
    expect(normalize(vec3(0, 0, 0))).toEqual({ x: 0, y: 0, z: 0 });
  });

  it("negates a vector", () => {
    expect(negate(vec3(1, -2, 3))).toEqual({ x: -1, y: 2, z: -3 });
  });

  it("linearly interpolates", () => {
    const result = lerp(vec3(0, 0, 0), vec3(10, 20, 30), 0.5);
    expect(result).toEqual({ x: 5, y: 10, z: 15 });
  });

  it("computes distance", () => {
    expect(distance(vec3(0, 0, 0), vec3(3, 4, 0))).toBe(5);
  });

  it("computes squared distance", () => {
    expect(distanceSq(vec3(0, 0, 0), vec3(3, 4, 0))).toBe(25);
  });
});
