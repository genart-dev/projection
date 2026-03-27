import { describe, expect, it } from "vitest";
import { createCamera } from "./camera.js";
import { project, projectMany, unproject } from "./project.js";
import {
  frustumContainsPoint,
  frustumContainsBox,
  isBackFace,
  scaleAtDepth,
  normalizedDepth,
  distanceTo,
  horizonScreenY,
  deriveVanishingPoints,
} from "./spatial.js";
import { depthSort, depthSortIndices } from "./sorting.js";
import {
  landscapeCamera,
  aerialCamera,
  streetCamera,
  wormEyeCamera,
  isometricCamera,
} from "./presets.js";
import { lerpCamera, orbitCamera, dollyCamera, panCamera } from "./interpolation.js";
import { vec3, distance } from "./vec3.js";
import type { Viewport } from "./types.js";

const viewport: Viewport = { x: 0, y: 0, width: 800, height: 600 };

describe("project", () => {
  it("projects a point in front of the camera to screen center area", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
      fov: 60,
    });
    const result = project(vec3(0, 0, 50), camera, viewport);
    expect(result.visible).toBe(true);
    // Should be roughly centered
    expect(result.x).toBeCloseTo(400, 0);
    expect(result.y).toBeCloseTo(300, 0);
    expect(result.depth).toBeGreaterThan(0);
    expect(result.depth).toBeLessThan(1);
    expect(result.scale).toBeGreaterThan(0);
    expect(result.distance).toBeCloseTo(50);
  });

  it("marks a point behind the camera as not visible", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const result = project(vec3(0, 0, -50), camera, viewport);
    expect(result.visible).toBe(false);
  });

  it("projects a point to the left of center when X is negative", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
      fov: 60,
    });
    const center = project(vec3(0, 0, 50), camera, viewport);
    const left = project(vec3(-10, 0, 50), camera, viewport);
    expect(left.x).toBeLessThan(center.x);
  });

  it("projects a point above center when Y is positive", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
      fov: 60,
    });
    const center = project(vec3(0, 0, 50), camera, viewport);
    const above = project(vec3(0, 10, 50), camera, viewport);
    // Screen Y is flipped, so above = lower Y value
    expect(above.y).toBeLessThan(center.y);
  });

  it("nearer points have larger scale", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const near = project(vec3(0, 0, 10), camera, viewport);
    const far = project(vec3(0, 0, 100), camera, viewport);
    expect(near.scale).toBeGreaterThan(far.scale);
  });

  it("nearer points have smaller depth value", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const near = project(vec3(0, 0, 10), camera, viewport);
    const far = project(vec3(0, 0, 100), camera, viewport);
    expect(near.depth).toBeLessThan(far.depth);
  });
});

describe("projectMany", () => {
  it("projects multiple points", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const points = [vec3(0, 0, 10), vec3(0, 0, 50), vec3(0, 0, 100)];
    const results = projectMany(points, camera, viewport);
    expect(results).toHaveLength(3);
    expect(results[0]!.depth).toBeLessThan(results[1]!.depth);
    expect(results[1]!.depth).toBeLessThan(results[2]!.depth);
  });
});

describe("unproject", () => {
  it("round-trips with project", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
      fov: 60,
    });
    const worldPoint = vec3(5, 3, 40);
    const projected = project(worldPoint, camera, viewport);
    const unprojected = unproject(
      projected.x,
      projected.y,
      projected.depth,
      camera,
      viewport,
    );
    expect(unprojected).not.toBeNull();
    expect(unprojected!.x).toBeCloseTo(worldPoint.x, 3);
    expect(unprojected!.y).toBeCloseTo(worldPoint.y, 3);
    expect(unprojected!.z).toBeCloseTo(worldPoint.z, 3);
  });
});

describe("frustumContainsPoint", () => {
  it("returns true for a point inside the frustum", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    expect(frustumContainsPoint(vec3(0, 0, 50), camera, viewport)).toBe(true);
  });

  it("returns false for a point behind the camera", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    expect(frustumContainsPoint(vec3(0, 0, -10), camera, viewport)).toBe(false);
  });

  it("returns false for a point far outside the frustum", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
      fov: 30,
    });
    expect(frustumContainsPoint(vec3(1000, 0, 10), camera, viewport)).toBe(false);
  });
});

describe("frustumContainsBox", () => {
  it("returns inside for a small box in front of the camera", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const result = frustumContainsBox(
      { min: vec3(-1, -1, 49), max: vec3(1, 1, 51) },
      camera,
      viewport,
    );
    expect(result).toBe("inside");
  });

  it("returns outside for a box behind the camera", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const result = frustumContainsBox(
      { min: vec3(-1, -1, -20), max: vec3(1, 1, -10) },
      camera,
      viewport,
    );
    expect(result).toBe("outside");
  });

  it("returns intersect for a box partially in frustum", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
      fov: 30,
    });
    // A box that extends way out to the right, partially visible
    const result = frustumContainsBox(
      { min: vec3(0, -1, 10), max: vec3(1000, 1, 12) },
      camera,
      viewport,
    );
    expect(result).toBe("intersect");
  });
});

describe("isBackFace", () => {
  it("returns true for a face facing away from camera", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    // Face normal points toward -Z (toward camera), should be front face
    expect(isBackFace(vec3(0, 0, -1), vec3(0, 0, 50), camera)).toBe(false);
    // Face normal points toward +Z (away from camera), should be back face
    expect(isBackFace(vec3(0, 0, 1), vec3(0, 0, 50), camera)).toBe(true);
  });
});

describe("scaleAtDepth", () => {
  it("returns larger scale for nearer points", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const near = scaleAtDepth(vec3(0, 0, 10), camera, viewport);
    const far = scaleAtDepth(vec3(0, 0, 100), camera, viewport);
    expect(near).toBeGreaterThan(far);
    expect(near).toBeGreaterThan(0);
  });
});

describe("normalizedDepth", () => {
  it("returns depth between 0 and 1 for visible points", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const d = normalizedDepth(vec3(0, 0, 50), camera, viewport);
    expect(d).toBeGreaterThan(0);
    expect(d).toBeLessThan(1);
  });

  it("returns -1 for points behind the camera", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    expect(normalizedDepth(vec3(0, 0, -10), camera, viewport)).toBe(-1);
  });
});

describe("distanceTo", () => {
  it("returns world-unit distance from camera", () => {
    const camera = createCamera({ position: vec3(0, 0, 0) });
    expect(distanceTo(vec3(3, 4, 0), camera)).toBeCloseTo(5);
  });
});

describe("horizonScreenY", () => {
  it("returns a Y value within the viewport for a landscape camera", () => {
    const camera = landscapeCamera();
    const y = horizonScreenY(camera, viewport);
    expect(y).toBeGreaterThan(viewport.y);
    expect(y).toBeLessThan(viewport.y + viewport.height);
  });
});

describe("deriveVanishingPoints", () => {
  it("returns undefined VPs for a straight-on 1-point perspective camera", () => {
    // Looking straight along +Z: lines parallel to X don't converge
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const vps = deriveVanishingPoints(camera, viewport);
    expect(vps.left).toBeUndefined();
    expect(vps.right).toBeUndefined();
  });

  it("derives left VP for a rotated camera (2-point perspective)", () => {
    // Camera rotated slightly right — +X direction now has a view-Z component
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(30, 0, 100),
    });
    const vps = deriveVanishingPoints(camera, viewport);
    // +X VP should be visible (it's ahead-right of the camera)
    expect(vps.left).toBeDefined();
    // Should be to the right of screen center
    expect(vps.left!.x).toBeGreaterThan(400);
  });

  it("only shows one X-axis VP at a time (the other is behind the camera)", () => {
    // Camera rotated right — +X VP visible, -X VP behind
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(100, 0, 100),
    });
    const vps = deriveVanishingPoints(camera, viewport);
    expect(vps.left).toBeDefined(); // +X direction is ahead
    expect(vps.right).toBeUndefined(); // -X direction is behind
  });

  it("derives a vertical VP for a tilted camera (3-point perspective)", () => {
    // Camera tilted upward — vertical lines now converge
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 30, 100),
    });
    const vps = deriveVanishingPoints(camera, viewport);
    expect(vps.vertical).toBeDefined();
    // Vertical VP should be above center (lower screen Y)
    expect(vps.vertical!.y).toBeLessThan(300);
  });
});

describe("depthSort", () => {
  it("sorts items back-to-front (farthest first)", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const items = [
      { name: "near", pos: vec3(0, 0, 10) },
      { name: "far", pos: vec3(0, 0, 100) },
      { name: "mid", pos: vec3(0, 0, 50) },
    ];
    const sorted = depthSort(items, (i) => i.pos, camera);
    expect(sorted[0]!.name).toBe("far");
    expect(sorted[1]!.name).toBe("mid");
    expect(sorted[2]!.name).toBe("near");
  });
});

describe("depthSortIndices", () => {
  it("returns indices sorted back-to-front", () => {
    const camera = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const positions = [vec3(0, 0, 10), vec3(0, 0, 100), vec3(0, 0, 50)];
    const indices = depthSortIndices(positions, camera);
    expect(indices).toEqual([1, 2, 0]);
  });
});

describe("camera presets", () => {
  it("landscapeCamera creates a valid camera", () => {
    const cam = landscapeCamera();
    expect(cam.position.y).toBeCloseTo(1.7);
    expect(cam.fov).toBe(60);
    expect(cam.projection).toBe("perspective");
  });

  it("aerialCamera looks downward", () => {
    const cam = aerialCamera();
    expect(cam.position.y).toBe(200);
    expect(cam.target.y).toBe(0);
  });

  it("streetCamera can rotate horizontally", () => {
    const straight = streetCamera({ lookDirection: 0 });
    const turned = streetCamera({ lookDirection: 45 });
    expect(straight.target.x).toBeCloseTo(0, 0);
    expect(turned.target.x).toBeGreaterThan(0);
  });

  it("wormEyeCamera looks upward", () => {
    const cam = wormEyeCamera();
    expect(cam.position.y).toBeCloseTo(0.3);
    expect(cam.target.y).toBeGreaterThan(cam.position.y);
  });

  it("isometricCamera uses orthographic projection", () => {
    const cam = isometricCamera();
    expect(cam.projection).toBe("orthographic");
    expect(cam.orthoScale).toBe(100);
  });
});

describe("lerpCamera", () => {
  it("interpolates between two cameras at t=0 and t=1", () => {
    const a = createCamera({ position: vec3(0, 0, 0), fov: 60 });
    const b = createCamera({ position: vec3(10, 20, 30), fov: 90 });

    const at0 = lerpCamera(a, b, 0);
    expect(at0.position.x).toBeCloseTo(0);
    expect(at0.fov).toBeCloseTo(60);

    const at1 = lerpCamera(a, b, 1);
    expect(at1.position.x).toBeCloseTo(10);
    expect(at1.fov).toBeCloseTo(90);
  });

  it("interpolates at t=0.5", () => {
    const a = createCamera({ position: vec3(0, 0, 0), fov: 60 });
    const b = createCamera({ position: vec3(10, 0, 0), fov: 80 });
    const mid = lerpCamera(a, b, 0.5);
    expect(mid.position.x).toBeCloseTo(5);
    expect(mid.fov).toBeCloseTo(70);
  });
});

describe("orbitCamera", () => {
  it("orbiting by 0 degrees returns the same position", () => {
    const cam = createCamera({
      position: vec3(0, 0, -10),
      target: vec3(0, 0, 0),
    });
    const orbited = orbitCamera(cam, 0, 0);
    expect(orbited.position.x).toBeCloseTo(cam.position.x);
    expect(orbited.position.y).toBeCloseTo(cam.position.y);
    expect(orbited.position.z).toBeCloseTo(cam.position.z);
  });

  it("orbiting by PI changes position", () => {
    const cam = createCamera({
      position: vec3(10, 0, 0),
      target: vec3(0, 0, 0),
    });
    const orbited = orbitCamera(cam, Math.PI, 0);
    expect(orbited.position.x).toBeCloseTo(-10, 0);
    expect(orbited.position.z).toBeCloseTo(0, 0);
  });
});

describe("dollyCamera", () => {
  it("moves camera and target forward", () => {
    const cam = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const dollied = dollyCamera(cam, 10);
    expect(dollied.position.z).toBeCloseTo(10);
    expect(dollied.target.z).toBeCloseTo(110);
  });

  it("negative distance moves backward", () => {
    const cam = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const dollied = dollyCamera(cam, -10);
    expect(dollied.position.z).toBeCloseTo(-10);
  });
});

describe("panCamera", () => {
  it("pans right when dx is positive", () => {
    const cam = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const panned = panCamera(cam, 5, 0);
    expect(panned.position.x).toBeCloseTo(5);
    expect(panned.target.x).toBeCloseTo(5);
    // Z should stay the same
    expect(panned.position.z).toBeCloseTo(0);
  });

  it("pans up when dy is positive", () => {
    const cam = createCamera({
      position: vec3(0, 0, 0),
      target: vec3(0, 0, 100),
    });
    const panned = panCamera(cam, 0, 5);
    expect(panned.position.y).toBeCloseTo(5);
    expect(panned.target.y).toBeCloseTo(5);
  });
});

describe("orthographic projection", () => {
  it("projects points without perspective distortion", () => {
    const camera = createCamera({
      position: vec3(0, 0, -10),
      target: vec3(0, 0, 0),
      projection: "orthographic",
      orthoScale: 20,
    });
    const p1 = project(vec3(5, 0, 10), camera, viewport);
    const p2 = project(vec3(5, 0, 100), camera, viewport);
    // In orthographic, X position on screen should be the same regardless of Z
    expect(p1.x).toBeCloseTo(p2.x, 0);
  });
});
