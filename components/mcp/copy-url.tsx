"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { mcpMessages } from "@/lib/i18n/messages/mcp";

/** The server address with a copy button. */
export function CopyUrl({ url }: { url: string }) {
  const t = useMessages(mcpMessages);
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* clipboard blocked: the address is on screen */ }
  };
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-line bg-ink-900 p-3 sm:flex-row sm:items-center">
      <code className="min-w-0 flex-1 break-all px-2 font-mono text-sm text-fg">{url}</code>
      <button type="button" onClick={copy} className="btn btn-primary">
        {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        <span aria-live="polite">{copied ? t.copied : t.copy}</span>
      </button>
    </div>
  );
}
