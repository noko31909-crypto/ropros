"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { guideMessages } from "@/lib/i18n/messages/guide";

/** Plain-text code view with a copy button (no HTML injection). */
export function FtcCodeBlock({ source, lang }: { source: string; lang: "java" | "text" }) {
  const t = useMessages(guideMessages).code;
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(source); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked */ }
  };
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-[#06090d]">
      <div className="flex items-center justify-between border-b border-line bg-ink-900 px-4 py-2">
        <span className="font-mono text-xs text-fg-subtle">{lang === "java" ? "Java" : "text"}</span>
        <button type="button" onClick={copy} className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-xs text-fg-muted hover:text-fg">
          {copied ? <Check className="h-3.5 w-3.5 text-signal" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}{copied ? t.copied : t.copy}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-fg sm:text-sm"><code>{source}</code></pre>
    </div>
  );
}
