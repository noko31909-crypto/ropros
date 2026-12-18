"use client";

import { useRef } from "react";
import { Play, X } from "lucide-react";
import { Cover } from "@/components/cards/covers";

type Props = { labels: { title: string; play: string; close: string }; image?: string; title: string };

export function IntroVideo({ labels, image, title }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  return (
    <>
      <button type="button" className="group relative aspect-[16/10] w-full overflow-hidden rounded-card bg-ink-800"
        aria-label={labels.play} onClick={() => {
          dialog.current?.showModal();
          video.current?.play().catch(() => {});
        }}>
        <Cover id="obstacle" image={image} title={title} priority className="absolute inset-0 h-full w-full" />
        <span className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-full bg-black/75 px-4 py-3 text-sm font-semibold text-white group-hover:bg-black">
          <Play className="size-4 fill-current" aria-hidden />{labels.play}
        </span>
      </button>
      <dialog ref={dialog} aria-label={labels.title} onClose={() => video.current?.pause()}
        className="fixed inset-0 m-auto rounded-card bg-black backdrop:bg-black/75">
        <video ref={video} className="max-h-[88dvh] max-w-[92vw]" controls playsInline preload="none"
          src="/intro/ropros-intro.mp4" aria-label={labels.title} />
        <form method="dialog" className="absolute right-2 top-2">
          <button className="grid size-11 place-items-center rounded-full bg-black/80 text-white" aria-label={labels.close}><X aria-hidden /></button>
        </form>
      </dialog>
    </>
  );
}
