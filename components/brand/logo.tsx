import Link from "next/link";
import { clsx } from "clsx";

/** Switch, the keycap mascot, as the "o" of the wordmark: lavender keycap, white plus, one eye and a wink. */
export function RobotMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path d="M14 22 Q15 12 25 11 H39 Q49 12 50 22 L56 50 Q57 58 49 58 H15 Q7 58 8 50 Z" fill="#a43ade" />
      <path d="M17 27 H47 L51 50 Q52 54 47 54 H17 Q12 54 13 50 Z" fill="#d993ff" />
      <path d="M29 13 h6 v4 h4 v5 h-4 v4 h-6 v-4 h-4 v-5 h4 Z" fill="#fff9ff" />
      <ellipse cx="25" cy="38" rx="3.2" ry="4.4" fill="#241132" />
      <path d="M36 35 l6 3 -6 3" stroke="#241132" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27 45 q5 5 10 0 z" fill="#ff169d" stroke="#241132" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

/** Wordmark: r + robot "o" + pros, lowercase, in the display serif with the brand gradient. */
export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link href={href} aria-label="ropros home" className={clsx("group inline-flex shrink-0 items-end gap-[0.04em] leading-none", className)}>
      <span className="font-display text-[1.65rem] text-brand-gradient">r</span>
      <RobotMark className="mb-[0.08em] h-[1.35rem] w-[1.35rem] transition-transform duration-300 group-hover:-rotate-6" />
      <span className="font-display text-[1.65rem] text-brand-gradient">pros</span>
    </Link>
  );
}
