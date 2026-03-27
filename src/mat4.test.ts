import { describe, expect, it } from "vitest";
import {
  identity,
  lookAt,
  perspectiveMatrix,
  orthographicMatrix,
  multiply,
  invert,
  transformPoint,
  transformDirection,
} from "./mat4.js";
import { vec3 } from "./vec3.js";

function expectClose(actual: number, expected: number, tol = 1e-6) {
  expect(Math.abs(actual - expected)).toBeLessThan(tol);
}

describe("identity", () => {
  it("creates an identity matrix", () => {
    const m = identity();
    expect(m[0]).toBe(1);
    expect(m[5]).toBe(1);
    expect(m[10]).toBe(1);
    expect(m[15]).toBe(1);
    expect(m[1]).toBe(0);
    expect(m[4]).toBe(0);
  });
});

describe("multiply", () => {
  it("identity * identity = identity", () => {
    const i = identity();
    const r = multiply(i, i);
    for (let j = 0; j < 16; j++) {
      expectClose(r[j]!, i[j]!);
    }
  });

  it("identity * M = M", () => {
    const m = perspectiveMatrix(60, 1.5, 0.1, 100);
    const r = multiply(identity(), m);
    for (let j = 0; j < 16; j++) {
      expectClose(r[j]!, m[j]!);
    }
  });
});

describe("invert", () => {
  it("inverts identity to identity", () => {
    const inv = invert(identity());
    expect(inv).not.toBeNull();
    for (let j = 0; j < 16; j++) {
      expectClose(inv![j]!, identity()[j]!);
    }
  });

  it("M * M^-1 = identity", () => {
    const m = perspectiveMatrix(60, 1.5, 0.1, 100);
    const inv = invert(m);
    expect(inv).not.toBeNull();
    const result = multiply(m, inv!);
    const id = identity();
    for (let j = 0; j < 16; j++) {
      expectClose(result[j]!, id[j]!, 1e-5);
    }
  });

  it("returns null for singular matrix", () => {
    const m = new Float64Array(16); // all zeros = singular
    expect(invert(m)).toBeNull();
  });
});

describe("lookAt", () => {
  it("produces a valid view matrix for a camera looking along +Z", () => {
    const m = lookAt(vec3(0, 0, 0), vec3(0, 0, 10), vec3(0, 1, 0));
    // Transforming the target direction should yield -Z in view space
    const fwd = transformDirection(m, vec3(0, 0, 1));
    expectClose(fwd.x, 0);
    expectClose(fwd.y, 0);
    expectClose(fwd.z, -1);
  });

  it("maps the eye position to origin", () => {
    const eye = vec3(5, 3, 7);
    const m = lookAt(eye, vec3(5, 3, 17), vec3(0, 1, 0));
    const origin = transformPoint(m, eye);
    expectClose(origin.x, 0);
    expectClose(origin.y, 0);
    expectClose(origin.z, 0);
  });
});

describe("perspectiveMatrix", () => {
  it("maps near plane to -1 and far plane to +1 in NDC Z", () => {
    const m = perspectiveMatrix(90, 1, 1, 100);
    // A point at the near plane (0, 0, -near) in view space → NDC Z = -1
    // But we use column-major and the convention from our lookAt, so let's
    // check via transformPoint with a Z value on the near plane.
    // m[10] * z + m[14] should map correctly after w-divide.
    const nearZ = -1; // view space near
    const clipZ = m[10]! * nearZ + m[14]!;
    const clipW = m[11]! * nearZ;
    expectClose(clipZ / clipW, -1, 1e-4);

    const farZ = -100;
    const clipZ2 = m[10]! * farZ + m[14]!;
    const clipW2 = m[11]! * farZ;
    expectClose(clipZ2 / clipW2, 1, 1e-4);
  });
});

describe("orthographicMatrix", () => {
  it("maps boundaries correctly", () => {
    const m = orthographicMatrix(-10, 10, -5, 5, 0.1, 100);
    // Center of the ortho box should map to (0,0) in NDC
    const center = transformPoint(m, vec3(0, 0, -50.05));
    expectClose(center.x, 0, 1e-3);
    expectClose(center.y, 0, 1e-3);
  });
});

describe("transformPoint", () => {
  it("identity transform preserves point", () => {
    const p = vec3(3, 4, 5);
    const result = transformPoint(identity(), p);
    expectClose(result.x, 3);
    expectClose(result.y, 4);
    expectClose(result.z, 5);
  });
});
