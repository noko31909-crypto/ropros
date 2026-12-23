"use client";

import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { benchMessages } from "@/lib/i18n/messages/bench";
import { BOARDS, BOARD_LABEL } from "@/lib/project-meta";
import type { BuildCard } from "@/lib/workshop/bench/builds";

const PILL = { arduino: "text-signal", esp32: "text-[#ff9a4d]", pi: "text-[#ff7dbb]" } as const;

/** All 3D builds with a search box and board chips; the whole list is already on the page, so filtering is instant. */
export function BuildPicker({ builds }: { builds: BuildCard[] }) {
  const t = useMessages(benchMessages).list, [q, setQ] = useState(""), [board, setBoard] = useState<BuildCard["board"] | null>(null);
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean), list = builds.filter((b) => (!board || b.board === board) && words.every((w) => b.search.includes(w)));
  return (
    <div className="mt-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">{t.search}</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-fg-subtle" aria-hidden />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value.slice(0, 100))} placeholder={t.search} className="h-12 w-full rounded-xl border border-line bg-ink-900 pl-12 pr-4 text-fg placeholder:text-fg-subtle focus:border-accent focus:outline-none" />
        </label>
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          {([null, ...BOARDS] as const).map((b) => (
            <button key={b ?? "all"} type="button" aria-pressed={board === b} onClick={() => setBoard(b)} className={`inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium transition-colors ${board === b ? "border-accent bg-accent-soft text-fg" : "border-line bg-ink-850 text-fg-muted hover:text-fg"}`}>{b ? t.boards[b] : t.boards.all}</button>
          ))}
        </div>
        <p role="status" className="text-sm text-fg-subtle sm:ml-auto">{t.count(list.length)}</p>
      </div>
      {list.length === 0 && <p className="mt-10 text-center text-fg-muted">{t.none}</p>}
      <ul className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((b) => (
          <li key={b.slug}>
            <Link href={b.href} className="group block h-full overflow-hidden rounded-[28px] border border-line bg-ink-850 transition-colors hover:border-accent/50">
              {/* eslint-disable-next-line @next/next/no-img-element -- small static renders of the scenes */}
              <img src={b.image} alt="" width={480} height={360} loading="lazy" className="aspect-[4/3] w-full bg-[#e9e9ec] object-cover" />
              <span className="block p-3.5 sm:p-4">
                <span className={`font-mono text-[11px] ${PILL[b.board]}`}>{BOARD_LABEL[b.board]}</span>{b.special && <span className="ml-2 text-[11px] text-accent">{t.special}</span>}
                <span className="mt-1 line-clamp-3 text-sm font-semibold leading-snug text-fg sm:text-[15px]">{b.title}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
