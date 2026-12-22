"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { buttonClass } from "@/components/ui/button";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { offlineMessages } from "@/lib/i18n/messages/offline";
import { editionMessages } from "@/lib/i18n/messages/edition";
import { MAKER } from "@/lib/edition";
import type { SavedEntry } from "@/lib/offline";
import { mb, offlineSupported, removePage, savedEntries } from "@/lib/offline-store";

export function SavedList() {
  const t = useMessages(offlineMessages);
  const maker = useMessages(editionMessages).offline;
  const { locale } = useLocale();
  const [entries, setEntries] = useState<SavedEntry[] | null>(null);
  const [usage, setUsage] = useState<{ used: number; quota: number } | null>(null);
  const [supported, setSupported] = useState(true);

  const load = useCallback(async () => {
    if (!offlineSupported()) { setSupported(false); setEntries([]); return; }
    setEntries(await savedEntries());
    const est = await navigator.storage?.estimate?.().catch(() => null);
    if (est?.usage != null && est.quota != null) setUsage({ used: est.usage, quota: est.quota });
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (!supported) return <p className="mt-4 text-fg-muted">{t.unsupported}</p>;
  if (entries === null) return <p className="mt-4 text-fg-subtle" aria-live="polite">…</p>;
  const date = (iso: string) => new Date(iso).toLocaleDateString(LOCALE_TAG[locale], { day: "numeric", month: "short", year: "numeric" });

  return (
    <div className="mt-4">
      {entries.length === 0 ? <p className="text-fg-muted">{MAKER ? maker.empty : t.empty}</p> : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {entries.map((e) => (
            <li key={e.path} className="flex items-start justify-between gap-3 rounded-[28px] border border-line bg-ink-850 p-4">
              <span className="min-w-0">
                <Link href={e.path} className="font-semibold text-fg hover:text-accent">{e.title}</Link>
                <span className="mt-1 block text-xs text-fg-subtle">
                  {t.savedOn(date(e.savedAt))} · {t.size(mb(e.bytes))}{e.files.some((f) => f.endsWith(".mp4")) ? ` · ${t.withVideos}` : ""}
                </span>
              </span>
              <button type="button" onClick={() => void removePage(e.path).then(load)} className={buttonClass("ghost", "sm")}>
                <Trash2 aria-hidden />{t.remove}
              </button>
            </li>
          ))}
        </ul>
      )}
      {usage && <p className="mt-4 text-xs text-fg-subtle">{t.storage(mb(usage.used), mb(usage.quota))}</p>}
    </div>
  );
}
