"use client";

import { useEffect, useState } from "react";
import { Feather } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { offlineMessages } from "@/lib/i18n/messages/offline";
import { LITE_KEY } from "@/lib/offline";
import { applyLite, readLite } from "@/components/offline/offline-boot";

export function LiteToggle() {
  const t = useMessages(offlineMessages);
  const [on, setOn] = useState(false);
  const [auto, setAuto] = useState(false);
  useEffect(() => {
    const lite = readLite();
    let stored: string | null = null;
    try { stored = localStorage.getItem(LITE_KEY); } catch { /* storage blocked */ }
    setOn(lite);
    setAuto(lite && stored === null);
  }, []);
  const toggle = () => {
    const next = !on;
    try { localStorage.setItem(LITE_KEY, next ? "1" : "0"); } catch { /* storage blocked */ }
    applyLite(next);
    setOn(next);
    setAuto(false);
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} title={on ? t.liteOn : t.liteOff}
      className="-my-2 inline-flex min-h-8 items-center gap-1.5 hover:text-fg">
      <Feather className={`h-3.5 w-3.5 ${on ? "text-signal" : ""}`} aria-hidden />
      {t.lite}: {t.liteState(on)}{auto ? ` (${t.liteAuto})` : ""}
    </button>
  );
}
