"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-line px-5 font-semibold text-fg hover:border-accent/50 print:hidden">
      <Printer className="h-4 w-4 text-accent" aria-hidden />{label}
    </button>
  );
}
