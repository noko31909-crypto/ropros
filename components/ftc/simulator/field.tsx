import type { DriveKind, Pose } from "@/lib/ftc/sim/robot";
import { FIELD_M } from "@/lib/ftc/sim/robot";

const S = 100; // svg units per metre
const W = FIELD_M * S;
const TILES = 6;

/** Top-down practice field: a plain 6 × 6 tile grid, no game elements. */
export function FieldView({ pose, trail, drive, robotM, label }: { pose: Pose; trail: [number, number][]; drive: DriveKind; robotM: number; label: string }) {
  const r = (robotM * S) / 2;
  const deg = (-pose.theta * 180) / Math.PI;
  const wheels = drive === "tank"
    ? [[-r * 0.55, -r - 3], [-r * 0.55, r - 5], [r * 0.15, -r - 3], [r * 0.15, r - 5]]
    : [[-r * 0.85, -r - 3], [-r * 0.85, r - 5], [r * 0.35, -r - 3], [r * 0.35, r - 5]];
  return (
    <svg viewBox={`0 0 ${W} ${W}`} className="block aspect-square w-full" role="img" aria-label={label}>
      <rect x={0} y={0} width={W} height={W} rx={8} fill="#1b0e28" stroke="#432066" strokeWidth={3} />
      {Array.from({ length: TILES - 1 }, (_, i) => {
        const p = ((i + 1) * W) / TILES;
        return <g key={i} stroke="#351a4f" strokeWidth={1.5}><line x1={p} y1={0} x2={p} y2={W} /><line x1={0} y1={p} x2={W} y2={p} /></g>;
      })}
      {trail.length > 1 && (
        <polyline points={trail.map(([x, y]) => `${(x * S).toFixed(1)},${(W - y * S).toFixed(1)}`).join(" ")} fill="none" stroke="#2ee6c9" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
      )}
      <g transform={`translate(${pose.x * S} ${W - pose.y * S}) rotate(${deg})`}>
        {wheels.map(([x, y], i) => <rect key={i} x={x} y={y} width={drive === "tank" ? r * 0.7 : r * 0.5} height={8} rx={3} fill="#c4abd9" />)}
        <rect x={-r} y={-r} width={2 * r} height={2 * r} rx={6} fill="#2e1742" stroke="#ff169d" strokeWidth={3} />
        <path d={`M ${r - 4} 0 L ${r - 18} -10 L ${r - 18} 10 Z`} fill="#ff169d" />
        <circle cx={0} cy={0} r={4} fill="#fff9ff" />
      </g>
    </svg>
  );
}
