import { test } from "node:test";
import assert from "node:assert/strict";
import { fitShadowCamera, frustumPlanes, identity, lookAt, mul, perspective, rotZ, sphereVisible, transformPoint, translate } from "../lib/ftc/sim/gl/math.ts";
import { crowdSeats, foamTexture, tagBits, tagGrid } from "../lib/ftc/sim/gl/textures.ts";
import { MeshBuilder, STRIDE, splitTriangles } from "../lib/ftc/sim/gl/mesh.ts";
import { cameraFor } from "../lib/ftc/sim/scene.ts";
import type { V3 } from "../lib/ftc/sim/render3d.ts";

const near = (a: number, b: number, e = 1e-5) => assert.ok(Math.abs(a - b) < e, `${a} ≈ ${b}`);

test("matrix multiply, translate and rotate compose like column-major GL matrices", () => {
  const m = mul(translate(1, 2, 3), rotZ(Math.PI / 2));
  const p = transformPoint(m, [1, 0, 0]);
  near(p[0], 1); near(p[1], 3); near(p[2], 3);
  assert.deepEqual([...mul(identity(), m)], [...m]);
});

test("lookAt puts the target straight ahead on the -z axis", () => {
  const v = lookAt([0, -5, 2], [0, 0, 0]);
  const q = transformPoint(v, [0, 0, 0]);
  near(q[0], 0); near(q[1], 0); near(q[2], -Math.hypot(5, 2));
  const top = lookAt([1, 1, 4], [1, 1, 0], [0, 0, 1]);
  assert.ok([...top].every(Number.isFinite));
});

test("frustum culling keeps what is in front and drops what is behind", () => {
  const vp = mul(perspective(1, 16 / 10, 0.05, 40), lookAt([0, -5, 2], [0, 0, 0]));
  const planes = frustumPlanes(vp);
  assert.equal(planes.length, 6);
  assert.ok(sphereVisible(planes, [0, 0, 0], 0.1));
  assert.ok(!sphereVisible(planes, [0, -12, 2], 0.5));
  assert.ok(!sphereVisible(planes, [60, 0, 0], 1));
  assert.ok(sphereVisible(planes, [0, -5.2, 2], 0.5));
});

test("shadow camera fit contains every point in the clip cube", () => {
  const pts: V3[] = [];
  for (const x of [-0.25, 3.9]) for (const y of [-0.25, 3.9]) for (const z of [0, 1.35]) pts.push([x, y, z]);
  for (const dir of [[0.42, -0.5, 0.76], [0, 0, 1], [-0.3, 0.2, 0.9]] as V3[]) {
    const { vp, texelWorld } = fitShadowCamera(dir, pts, 0.05);
    for (const p of pts) {
      const q = transformPoint(vp, p);
      for (const v of q) assert.ok(v >= -1 && v <= 1, `${q}`);
    }
    assert.ok(texelWorld(2048) < 0.004);
  }
});

test("procedural textures are deterministic", () => {
  assert.deepEqual(foamTexture(64, 5), foamTexture(64, 5));
  assert.notDeepEqual(foamTexture(64, 5), foamTexture(64, 6));
  assert.equal(foamTexture(32).length, 32 * 32 * 4);
  assert.deepEqual(tagBits(31), tagBits(31));
  const seen = new Set<string>();
  for (let id = 30; id <= 45; id++) {
    const g = tagGrid(id);
    assert.equal(g.length, 100);
    assert.equal(g[0], 1); assert.equal(g[11], 0);
    seen.add(tagBits(id).join(""));
  }
  assert.equal(seen.size, 16);
  assert.deepEqual(crowdSeats(3, 10, 7), crowdSeats(3, 10, 7));
});

test("mesh builder writes whole triangles with the vertex stride", () => {
  const b = new MeshBuilder();
  b.box([0, 0, 0], [1, 1, 1], [255, 0, 0], [0, 0, 0, 0], true);
  assert.equal(b.count, 36);
  assert.equal(b.data.length, 36 * STRIDE);
  assert.equal(splitTriangles(b.data).length, 12);
  b.cylinder([0, 0, 0], [0, 1, 0], 0.5, 8, [0, 0, 0], [0, 0, 0, 0]);
  assert.equal(b.count % 3, 0);
});

test("broadcast camera stays fixed under reduced motion", () => {
  const pose = { x: 1, y: 1, theta: 0 }, orbit = { yaw: 0, pitch: 0.5, dist: 5 };
  assert.deepEqual(cameraFor("broadcast", pose, orbit, 0, true), cameraFor("broadcast", { x: 3, y: 2, theta: 1 }, orbit, 99, true));
  assert.notDeepEqual(cameraFor("broadcast", pose, orbit, 0), cameraFor("broadcast", pose, orbit, 20));
});
