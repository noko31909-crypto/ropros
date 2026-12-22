import type { ReactNode } from "react";
import { clsx } from "clsx";
import { MAKER } from "@/lib/edition";

export type SwitchPose = "wave" | "think" | "trophy" | "wrench" | "laptop" | "px-ok" | "px-oops" | "px-cheer" | "px-win" | "px-fix";

/** The maker edition shows the pixel art instead: the 3D art carries the team number on its socket. */
const PIXEL: Partial<Record<SwitchPose, SwitchPose>> = { wave: "px-cheer", think: "px-ok", trophy: "px-win", wrench: "px-fix", laptop: "px-fix" };

/** Switch with a speech bubble. Images live in public/switch (cut from the Quattuor FTC #24881 brand sheet). */
export function SwitchSays({ pose: asked, alt, children, className, size = "md" }: { pose: SwitchPose; alt: string; children?: ReactNode; className?: string; size?: "sm" | "md" | "lg" }) {
  const pose = MAKER ? PIXEL[asked] ?? asked : asked;
  const px = pose.startsWith("px-");
  const w = size === "sm" ? "w-16" : size === "lg" ? "w-36 sm:w-44" : "w-24";
  return (
    <div className={clsx("flex items-end gap-3", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small static mascot art */}
      <img src={`/switch/${pose}.webp`} alt={alt} className={clsx(w, "h-auto shrink-0 drop-shadow-[0_10px_24px_rgba(167,139,250,.3)]", px && "[image-rendering:pixelated]")} />
      {children && (
        <div className="relative mb-3 rounded-2xl rounded-bl-sm border border-accent/30 bg-ink-850 px-4 py-3 text-sm leading-relaxed text-fg">
          {children}
        </div>
      )}
    </div>
  );
}
