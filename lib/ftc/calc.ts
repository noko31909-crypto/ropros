/** Pure engineering calculators for FTC Academy. Every function validates its inputs and returns an error key instead of NaN. */

export type CalcResult<T> = { ok: true; value: T } | { ok: false; error: "positive" | "range" };

const pos = (...xs: number[]) => xs.every((x) => Number.isFinite(x) && x > 0);

/**
 * Gear train: total ratio is the product of driven/driving teeth per stage.
 * Output speed = input RPM / ratio, output torque = input torque × ratio × efficiency.
 */
export function gearTrain(input: { rpm: number; torqueNm: number; stages: { driving: number; driven: number }[]; efficiency: number }):
  CalcResult<{ ratio: number; rpm: number; torqueNm: number }> {
  const { rpm, torqueNm, stages, efficiency } = input;
  if (!pos(rpm, torqueNm) || stages.length === 0 || !stages.every((s) => pos(s.driving, s.driven))) return { ok: false, error: "positive" };
  if (!(efficiency > 0 && efficiency <= 1)) return { ok: false, error: "range" };
  const ratio = stages.reduce((r, s) => r * (s.driven / s.driving), 1);
  return { ok: true, value: { ratio, rpm: rpm / ratio, torqueNm: torqueNm * ratio * efficiency } };
}

/**
 * Drivetrain top speed: v = RPM / 60 × π × d. `derate` (0–1] covers losses, load and battery sag.
 * Time to cross a distance ignores acceleration, so it is a lower bound.
 */
export function driveSpeed(input: { wheelRpm: number; wheelDiameterMm: number; derate: number; distanceM: number }):
  CalcResult<{ idealMs: number; realMs: number; seconds: number }> {
  const { wheelRpm, wheelDiameterMm, derate, distanceM } = input;
  if (!pos(wheelRpm, wheelDiameterMm, distanceM)) return { ok: false, error: "positive" };
  if (!(derate > 0 && derate <= 1)) return { ok: false, error: "range" };
  const idealMs = (wheelRpm / 60) * Math.PI * (wheelDiameterMm / 1000);
  const realMs = idealMs * derate;
  return { ok: true, value: { idealMs, realMs, seconds: distanceM / realMs } };
}

/** Encoder distance: distance = ticks / ticks-per-wheel-revolution × π × d, and the reverse. */
export function encoderDistance(input: { ticksPerRev: number; wheelDiameterMm: number; ticks?: number; distanceMm?: number }):
  CalcResult<{ circumferenceMm: number; mmPerTick: number; distanceMm: number; ticks: number }> {
  const { ticksPerRev, wheelDiameterMm } = input;
  if (!pos(ticksPerRev, wheelDiameterMm)) return { ok: false, error: "positive" };
  const circumferenceMm = Math.PI * wheelDiameterMm;
  const mmPerTick = circumferenceMm / ticksPerRev;
  if (input.distanceMm !== undefined) {
    if (!Number.isFinite(input.distanceMm)) return { ok: false, error: "positive" };
    return { ok: true, value: { circumferenceMm, mmPerTick, distanceMm: input.distanceMm, ticks: Math.round(input.distanceMm / mmPerTick) } };
  }
  const ticks = input.ticks ?? 0;
  if (!Number.isFinite(ticks)) return { ok: false, error: "positive" };
  return { ok: true, value: { circumferenceMm, mmPerTick, distanceMm: ticks * mmPerTick, ticks } };
}

/**
 * Arm holding torque: required = m × g × r × safety (arm horizontal, the worst case).
 * Available = motor stall torque × gear ratio. Stall torque is not a torque a motor can hold for long.
 */
export function armTorque(input: { massKg: number; distanceM: number; motorStallNm: number; gearRatio: number; safety: number }):
  CalcResult<{ requiredNm: number; availableNm: number; ok: boolean; margin: number }> {
  const { massKg, distanceM, motorStallNm, gearRatio, safety } = input;
  if (!pos(massKg, distanceM, motorStallNm, gearRatio)) return { ok: false, error: "positive" };
  if (!(Number.isFinite(safety) && safety >= 1 && safety <= 10)) return { ok: false, error: "range" };
  const requiredNm = massKg * 9.81 * distanceM * safety;
  const availableNm = motorStallNm * gearRatio;
  return { ok: true, value: { requiredNm, availableNm, ok: availableNm >= requiredNm, margin: availableNm / requiredNm } };
}

/** Battery runtime: minutes = capacity (Ah) × usable share / average current (A) × 60. Real current varies a lot during a match. */
export function batteryRuntime(input: { capacityAh: number; avgCurrentA: number; usable: number }): CalcResult<{ minutes: number }> {
  const { capacityAh, avgCurrentA, usable } = input;
  if (!pos(capacityAh, avgCurrentA)) return { ok: false, error: "positive" };
  if (!(usable > 0 && usable <= 1)) return { ok: false, error: "range" };
  return { ok: true, value: { minutes: (capacityAh * usable / avgCurrentA) * 60 } };
}
