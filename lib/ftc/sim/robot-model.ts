/**
 * A robot body as a triangle mesh (for example exported from Onshape, Fusion or SolidWorks) placed on the field.
 * The model → field transform takes the CAD units, which axis is up, a turn about that axis and an origin offset.
 * The result is in robot space: metres, x forward, y left, z up, centred on the footprint, standing on z = 0.
 * Its bounding box in x/y is the footprint the arena uses for collisions.
 */
import type { Footprint } from "./arena.ts";
import { MESH_TRIANGLE_BUDGET, bounds, clusterDecimate, triangleCount, type Decimator, type Mesh, type V3 } from "./render3d.ts";

export type ModelUnits = "mm" | "in" | "m";
export type ModelTransform = { units: ModelUnits; up: "y" | "z"; rotationDeg: number; offset: V3 };
export const DEFAULT_TRANSFORM: ModelTransform = { units: "mm", up: "z", rotationDeg: 0, offset: [0, 0, 0] };
const UNIT_M: Record<ModelUnits, number> = { mm: 0.001, in: 0.0254, m: 1 };

export type RobotModel = { mesh: Mesh; footprint: Footprint; triangles: number; decimated: boolean };

/** Applies the transform, centres the footprint on the robot origin, drops the model onto the floor and fits the triangle budget. */
export function prepareRobotModel(source: Mesh, t: ModelTransform = DEFAULT_TRANSFORM, budget = MESH_TRIANGLE_BUDGET, decimate: Decimator = clusterDecimate): RobotModel {
  const k = UNIT_M[t.units];
  const a = (t.rotationDeg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const out: number[] = [];
  for (let i = 0; i + 2 < source.positions.length; i += 3) {
    const x0 = source.positions[i]! + t.offset[0], y0 = source.positions[i + 1]! + t.offset[1], z0 = source.positions[i + 2]! + t.offset[2];
    // Y-up (glTF convention: +z front, +x left) → z-up robot space by a rotation: (x, y, z) → (z, x, y).
    const [x, y, z] = t.up === "y" ? [z0, x0, y0] : [x0, y0, z0];
    out.push((x * c - y * s) * k, (x * s + y * c) * k, z * k);
  }
  const placed: Mesh = { positions: out, indices: source.indices, colors: source.colors, color: source.color };
  const { min, max } = bounds(placed);
  const cx = (min[0] + max[0]) / 2, cy = (min[1] + max[1]) / 2;
  for (let i = 0; i + 2 < out.length; i += 3) { out[i]! -= cx; out[i + 1]! -= cy; out[i + 2]! -= min[2]; }
  const fits = triangleCount(placed) <= budget;
  const mesh = fits ? placed : decimate(placed, budget);
  return {
    mesh,
    footprint: { halfX: (max[0] - min[0]) / 2, halfY: (max[1] - min[1]) / 2, height: max[2] - min[2] },
    triangles: triangleCount(mesh),
    decimated: !fits,
  };
}

/** Robot space → world, for a robot at `pose`. */
export const placeOnPose = (pose: { x: number; y: number; theta: number }) => {
  const c = Math.cos(pose.theta), s = Math.sin(pose.theta);
  return (p: V3): V3 => [pose.x + p[0] * c - p[1] * s, pose.y + p[0] * s + p[1] * c, p[2]];
};
