"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Search } from "lucide-react";
import { z } from "zod";
import { useMessages } from "@/components/i18n/locale-provider";
import { officialTeamsMessages } from "@/lib/i18n/messages/official-teams";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { searchPattern } from "@/lib/team/official-search";

/** A row of FIRST's public team list (official_ftc_teams, 0012; readable by everyone). */
const RowSchema = z.object({
  team_number: z.number().int().min(1).max(99999),
  name_short: z.string().max(120).nullable(),
  name_full: z.string().max(300).nullable(),
  city: z.string().max(80).nullable(),
});
export type OfficialPick = { number: number; name: string; city: string };

const COLS = "team_number, name_short, name_full, city";
const LIMIT = 8;

/** Search-as-you-type over FIRST's team list by name, number or city; picking fills the team form. */
export function OfficialTeamPicker({ onPick }: { onPick: (p: OfficialPick) => void }) {
  const t = useMessages(officialTeamsMessages).hub.picker;
  const id = useId();
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<z.infer<typeof RowSchema>[]>([]);
  const [state, setState] = useState<"idle" | "searching" | "done" | "empty-list">("idle");
  const [picked, setPicked] = useState<number | null>(null);
  const season = useRef<number | null | undefined>(undefined);
  const seq = useRef(0);

  useEffect(() => {
    const pattern = searchPattern(q);
    if (!pattern) { setRows([]); setState("idle"); return; }
    const mine = ++seq.current;
    setState("searching");
    const timer = setTimeout(async () => {
      const sb = getSupabaseBrowserClient();
      if (season.current === undefined) {
        const { data } = await sb.from("official_ftc_teams").select("season").order("season", { ascending: false }).limit(1);
        const s = data?.[0]?.season;
        season.current = typeof s === "number" ? s : null;
      }
      if (mine !== seq.current) return;
      if (season.current === null) { setRows([]); setState("empty-list"); return; }
      const base = () => sb.from("official_ftc_teams").select(COLS).eq("season", season.current as number);
      const digits = q.trim();
      const queries = [
        base().ilike("name_short", pattern).limit(LIMIT),
        base().ilike("name_full", pattern).limit(LIMIT),
        base().ilike("city", pattern).limit(LIMIT),
      ];
      if (/^\d{1,5}$/.test(digits)) queries.unshift(base().eq("team_number", Number(digits)).limit(1));
      const results = await Promise.all(queries);
      if (mine !== seq.current) return;
      const seen = new Map<number, z.infer<typeof RowSchema>>();
      for (const r of results) for (const raw of r.data ?? []) {
        const p = RowSchema.safeParse(raw);
        if (p.success && !seen.has(p.data.team_number)) seen.set(p.data.team_number, p.data);
      }
      setRows([...seen.values()].slice(0, LIMIT));
      setState("done");
    }, 250);
    return () => clearTimeout(timer);
  }, [q]);

  const pick = (r: z.infer<typeof RowSchema>) => {
    const name = (r.name_short || r.name_full || "").slice(0, 80);
    onPick({ number: r.team_number, name, city: (r.city ?? "").slice(0, 80) });
    setPicked(r.team_number); setQ(""); setRows([]); setState("idle");
  };

  return (
    <div className="rounded-2xl border border-line bg-ink-900/60 p-3">
      <label htmlFor={id} className="text-sm font-medium text-fg">{t.label}</label>
      <div className="mt-2 flex h-11 items-center gap-2 rounded-xl border border-line bg-ink-950 px-3 focus-within:border-accent/60">
        <Search className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
        <input id={id} type="search" value={q} maxLength={60} autoComplete="off" placeholder={t.placeholder}
          aria-describedby={`${id}-hint`} onChange={(e) => { setQ(e.target.value); setPicked(null); }}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-fg placeholder:text-fg-subtle focus:outline-none" />
      </div>
      <p id={`${id}-hint`} className="mt-1 text-xs text-fg-subtle">{t.hint}</p>
      <div aria-live="polite" className="mt-2 text-sm">
        {state === "searching" && <p className="text-fg-subtle">{t.searching}</p>}
        {state === "empty-list" && <p className="text-fg-muted">{t.empty}</p>}
        {state === "done" && rows.length === 0 && <p className="text-fg-muted">{t.none}</p>}
        {picked !== null && <p className="text-signal">{t.picked(picked)}</p>}
      </div>
      {rows.length > 0 && (
        <ul className="mt-1 divide-y divide-line overflow-hidden rounded-xl border border-line">
          {rows.map((r) => (
            <li key={r.team_number}>
              <button type="button" onClick={() => pick(r)} aria-label={t.pick(r.team_number, r.name_short ?? r.name_full ?? "")}
                className="flex min-h-11 w-full items-center gap-3 bg-ink-900 px-3 py-2 text-left hover:bg-ink-800 focus-visible:bg-ink-800">
                <span className="shrink-0 font-mono text-sm text-accent">#{r.team_number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-fg">{r.name_short ?? r.name_full}</span>
                  {r.city && <span className="block truncate text-xs text-fg-subtle">{r.city}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
