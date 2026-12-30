"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2 } from "lucide-react";
import { readLite } from "@/components/offline/offline-boot";

type Labels = { title: string; watch: string; play: string; pause: string };

/**
 * The film in the home hero: a silent loop of its fast part, and the whole minute with sound on request.
 * People who prefer reduced motion (and Lite mode) get the poster; nothing downloads until they press play.
 */
export function IntroVideo({ labels }: { labels: Labels }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [full, setFull] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (readLite() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }, []);

  const togglePlay = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) void v.play().then(() => setPlaying(true)).catch(() => {});
    else { v.pause(); setPlaying(false); }
  };

  // Set on the element inside the click itself: browsers allow sound only as a direct answer to it.
  const watch = () => {
    const v = ref.current;
    if (!v) return;
    v.src = "/intro/ropros-edit.mp4";
    v.loop = false;
    v.muted = false;
    v.controls = true;
    setFull(true);
    void v.play().catch(() => {});
    v.focus();
  };

  const btn = "inline-flex h-11 items-center justify-center gap-2 rounded-full border border-white/15 bg-ink-950/70 text-sm font-semibold text-fg backdrop-blur-md transition-colors hover:border-accent/60 hover:text-accent";
  return (
    // "film-full" lets the mascot next to it step aside: it would sit on the browser's own play button.
    <div className={`${full ? "film-full " : ""}relative aspect-video w-full overflow-hidden rounded-[28px] border border-line bg-ink-950 shadow-2xl shadow-black/60`}>
      <video
        ref={ref}
        className="h-full w-full object-cover"
        src="/intro/ropros-edit-loop.mp4"
        poster="/intro/ropros-edit-poster.jpg"
        muted
        loop
        playsInline
        preload="none"
        aria-label={labels.title}
      />
      {!full && (
        <div className="absolute bottom-3 right-3 flex gap-2">
          <button type="button" onClick={togglePlay} className={`${btn} w-11`} aria-label={playing ? labels.pause : labels.play}>
            {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
          </button>
          <button type="button" onClick={watch} className={`${btn} px-4`}>
            <Volume2 className="h-4 w-4" aria-hidden />{labels.watch}
          </button>
        </div>
      )}
    </div>
  );
}
