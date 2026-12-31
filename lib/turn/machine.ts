/**
 * The 10 billion turn machine (/turn), pure numbers without DOM: ten gear pairs, 9 teeth driving 90, so every wheel
 * turns ten times slower than the one before. All visitors turn the same machine; the database holds the total.
 */
export const PAIRS = 10;
export const GOAL = 10 ** PAIRS;
/** The most turns one call of add_turns() accepts (migration 0014). */
export const MAX_BATCH = 600;

/** Turns that wheel k (1 to 10) has made after `total` turns of the crank. Wheel 0 is the crank itself. */
export const wheelTurns = (total: number, k: number): number => total / 10 ** k;

/** Angle of shaft k in radians, clockwise positive. Meshing wheels turn against each other. */
export const shaftAngle = (total: number, k: number): number => (k % 2 ? -1 : 1) * 2 * Math.PI * (wheelTurns(total, k) % 1);

/** Shafts on a circle, 30 degrees apart, clockwise from the lower left. Unit: the radius of that circle; y points down. */
export const shaft = (k: number): { x: number; y: number } => {
  const a = -(2 * Math.PI) / 3 - (k * Math.PI) / 6;
  return { x: Math.cos(a), y: -Math.sin(a) };
};
/** Two neighbouring shafts are 2·sin(15°) apart, which is the big radius (90 teeth) plus the small one (9). */
export const WHEEL_R = (2 * Math.sin(Math.PI / 12) * 90) / 99;
export const PINION_R = WHEEL_R / 10;

/** Ducks that keep turning while the page is open, earned with your own turns. */
export const HELPERS = [{ at: 50, perSecond: 1 }, { at: 500, perSecond: 3 }, { at: 5000, perSecond: 10 }] as const;
export const helperSpeed = (mine: number): number => [...HELPERS].reverse().find((h) => mine >= h.at)?.perSecond ?? 0;
export const nextHelper = (mine: number): (typeof HELPERS)[number] | undefined => HELPERS.find((h) => mine < h.at);

/** Difference between two pointer angles, in (-PI, PI]. */
export function angleStep(from: number, to: number): number {
  const d = (to - from) % (2 * Math.PI);
  return d > Math.PI ? d - 2 * Math.PI : d <= -Math.PI ? d + 2 * Math.PI : d;
}

/** Years until the last wheel has made its turn at the speed of the current UTC day. Undefined while there is too little to go on. */
export function yearsLeft(total: number, today: number, secondsOfDay: number): number | undefined {
  if (today < 20 || secondsOfDay < 600) return undefined;
  const perDay = (today / secondsOfDay) * 86_400;
  return Math.max(0, GOAL - total) / perDay / 365.25;
}

/** Two regional indicator letters, which phones draw as a flag. Unknown countries get a globe. */
export const flag = (code: string): string =>
  /^[A-Z]{2}$/.test(code) && code !== "XX" ? String.fromCodePoint(...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65)) : "🌍";
