"use client";

import { useEffect, useState } from "react";
import { Check, CloudDownload } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { buttonClass } from "@/components/ui/button";
import { offlineMessages } from "@/lib/i18n/messages/offline";
import { mb, offlineSupported, readIndex, savePages, sizeOf } from "@/lib/offline-store";

export type OfflineItem = { path: string; title: string; posters: string[]; videos: string[] };

/** "Save for offline" for one lesson or a whole level. Videos are opt-in, with their size shown. */
export function SaveOffline({ items, level = false }: { items: OfflineItem[]; level?: boolean }) {
  const t = useMessages(offlineMessages);
  const toast = useToast();
  const [supported, setSupported] = useState(true);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [withVideos, setWithVideos] = useState(false);
  const [videoBytes, setVideoBytes] = useState<number | null>(null);
  const videos = items.flatMap((i) => i.videos);
  const key = items.map((i) => i.path).join("|");

  useEffect(() => {
    if (!offlineSupported()) { setSupported(false); return; }
    const idx = readIndex();
    setSaved(key.split("|").every((p) => idx[p]));
    if (videos.length) void sizeOf(videos).then(setVideoBytes);
  }, [key]);

  if (!supported) return <p className="text-sm text-fg-subtle">{t.unsupported}</p>;

  const save = async () => {
    setBusy(true);
    try {
      await savePages(items.map((i) => ({ path: i.path, title: i.title, files: [...i.posters, ...(withVideos ? i.videos : [])] })));
      setSaved(true);
      toast(t.savedToast);
    } catch {
      toast(t.failed);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <button type="button" onClick={() => void save()} disabled={busy} className={buttonClass("secondary", "sm")} aria-live="polite">
        {saved && !busy ? <Check className="text-signal" aria-hidden /> : <CloudDownload className="text-accent" aria-hidden />}
        {busy ? t.saving : saved ? t.update : level ? t.saveLevel : t.save}
      </button>
      {videos.length > 0 && (
        <label className="inline-flex min-h-9 items-center gap-2 text-sm text-fg-muted">
          <input type="checkbox" checked={withVideos} onChange={(e) => setWithVideos(e.target.checked)} className="h-4 w-4 accent-[var(--color-accent)]" />
          {videoBytes ? t.includeVideos(mb(videoBytes)) : t.includeVideosUnknown}
        </label>
      )}
      {saved && !busy && <span className="text-xs text-signal">{t.saved}</span>}
    </div>
  );
}
