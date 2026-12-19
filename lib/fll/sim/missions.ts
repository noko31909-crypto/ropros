/**
 * Simplified mission models for practice. Each is a schematic block at its position on the rulebook mat figure.
 * - push: the front of the robot touches the model.
 * - arm: the front of the robot is at the model and the attachment motor (port C) turns at least 90°.
 * - avoid: checked when the run ends; done if the robot never touched the models.
 * Practice points = missions completed, not the official scoring.
 */
import { DOCKS, TABLE, fromFigure, sampleAt, type MatSample, type XY } from "./field.ts";

export type MissionKind = "push" | "arm" | "avoid";
export type Action = "lift" | "drop" | "flip" | "extend" | "raise" | "release";
export type Block = { c: XY; half: XY; h: number; color: [number, number, number] };
export type MissionDef = { id: number; kind: MissionKind; action: Action; blocks: Block[]; solid: boolean; dock?: keyof typeof DOCKS };

const BACK = TABLE.h - 0.065;
const at = (px: number, py: number, maxY = BACK): XY => { const p = fromFigure(px, py); return [p[0], Math.min(p[1], maxY)]; };
const blk = (c: XY, hx: number, hy: number, h: number, color: [number, number, number]): Block => ({ c, half: [hx, hy], h, color });

/* LEGO-like colours, plain shapes only. */
const C = { yellow: [250, 200, 30], red: [214, 40, 52], blue: [30, 110, 200], green: [60, 160, 70], lime: [160, 205, 40], tan: [222, 196, 140], brown: [120, 78, 44], grey: [150, 152, 158], white: [240, 240, 236], orange: [240, 130, 30], purple: [140, 80, 170], azure: [80, 180, 230] } as const satisfies Record<string, [number, number, number]>;

export const MISSIONS: MissionDef[] = [
  { id: 1, kind: "push", action: "lift", solid: true, blocks: [blk(at(562, 672), 0.05, 0.035, 0.09, C.grey)] },
  { id: 2, kind: "push", action: "release", solid: true, blocks: [blk(at(415, 397), 0.035, 0.035, 0.15, C.lime)] },
  { id: 3, kind: "push", action: "flip", solid: true, blocks: [blk(at(88, 320), 0.05, 0.045, 0.07, C.grey)] },
  { id: 4, kind: "arm", action: "lift", solid: true, blocks: [blk(at(127, 130), 0.05, 0.045, 0.08, C.green)] },
  { id: 5, kind: "push", action: "extend", solid: true, blocks: [blk(at(272, 88), 0.04, 0.04, 0.11, C.brown)] },
  { id: 6, kind: "push", action: "release", solid: true, blocks: [blk(at(940, 88), 0.045, 0.04, 0.09, C.red)] },
  { id: 7, kind: "push", action: "extend", solid: true, blocks: [blk(at(1018, 88), 0.04, 0.04, 0.08, C.tan)] },
  { id: 8, kind: "push", action: "drop", solid: true, blocks: [blk(at(357, 88), 0.04, 0.04, 0.16, C.green)] },
  { id: 9, kind: "arm", action: "raise", solid: true, blocks: [blk(at(430, 88), 0.045, 0.04, 0.17, C.brown)] },
  { id: 10, kind: "avoid", action: "flip", solid: true, blocks: [blk(at(505, 107), 0.03, 0.03, 0.06, C.purple), blk(at(688, 262), 0.03, 0.03, 0.06, C.azure)] },
  { id: 11, kind: "push", action: "drop", solid: true, blocks: [blk(at(877, 362), 0.045, 0.04, 0.1, C.brown)] },
  { id: 12, kind: "arm", action: "raise", solid: true, blocks: [blk(at(1188, 267), 0.04, 0.05, 0.18, C.brown)] },
  { id: 13, kind: "arm", action: "raise", solid: true, dock: "farm", blocks: [blk(DOCKS.farm, 0.04, 0.04, 0.09, C.green)] },
  { id: 14, kind: "arm", action: "release", solid: false, dock: "city", blocks: [blk(DOCKS.city, 0.04, 0.04, 0.025, C.yellow)] },
  { id: 15, kind: "arm", action: "raise", solid: true, dock: "mine", blocks: [blk(DOCKS.mine, 0.04, 0.04, 0.1, C.orange)] },
];

/** How far in front of a model the robot's front counts as "at" it, for arm missions. */
export const ARM_REACH = 0.07;
export const ARM_TURN_DEG = 90;

/** Mission number chips printed on the mat, in front of each model (the colour sensor sees them too). */
export const CHIP_HALF = 0.022;
export const CHIPS: { id: number; c: XY }[] = MISSIONS.map((m) => {
  const b = m.blocks[0]!;
  return { id: m.id, c: [b.c[0], b.c[1] < 0.25 ? b.c[1] + b.half[1] + 0.04 : b.c[1] - b.half[1] - 0.04] };
});
const CHIP: MatSample = { region: "arcRed", color: 9, reflection: 40, rgb: [214, 40, 52] };

/** What the colour sensor reads at a point: the mat, including the number chips. */
export function sensorAt(x: number, y: number): MatSample {
  for (const ch of CHIPS) if (Math.abs(x - ch.c[0]) <= CHIP_HALF && Math.abs(y - ch.c[1]) <= CHIP_HALF) return CHIP;
  return sampleAt(x, y);
}
