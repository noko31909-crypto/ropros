"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { clsx } from "clsx";
import { ArrowRight, Check, Clock, LogIn, Trophy } from "lucide-react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { useToast } from "@/components/ui/toast";
import { Cover, type CoverId } from "@/components/cards/covers";
import { PlatformPill } from "@/components/cards/project-card";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { common } from "@/lib/i18n/messages/common";
import { trackMessages } from "@/lib/i18n/messages/tracks";
import type { Board } from "@/lib/project-meta";

export type TrackStepView = { slug: string; title: string; board: Board; boardLabel?: string; hours: number; cover: CoverId; image?: string };
export type TrackView = { slug: string; title: string; summary: string; bonus: number; hours: number; steps: TrackStepView[] };

/** A maker's standing on one track, as my_track_progress() reports it. */
type Standing = { done: ReadonlySet<string>; claimed: boolean };
type ClaimStatus = "incomplete" | "claimed" | "awarded" | "capped";

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;
const CLAIM_STATUSES: readonly string[] = ["incomplete", "claimed", "awarded", "capped"];

/** Rows of my_track_progress(); anything malformed is dropped rather than trusted. */
function parseStanding(data: unknown): Record<string, Standing> {
  const out: Record<string, Standing> = {};
  if (!Array.isArray(data)) return out;
  for (const r of data) {
    if (!isRecord(r) || typeof r.slug !== "string" || typeof r.claimed !== "boolean" || !Array.isArray(r.done_guides)) continue;
    out[r.slug] = { done: new Set(r.done_guides.filter((g): g is string => typeof g === "string")), claimed: r.claimed };
  }
  return out;
}

/** The single row claim_track_bonus() returns, or null when it is not what the database promises. */
function parseClaim(data: unknown): { status: ClaimStatus; xp: number; level: number } | null {
  const r: unknown = Array.isArray(data) ? data[0] : data;
  if (!isRecord(r) || typeof r.status !== "string" || !CLAIM_STATUSES.includes(r.status)) return null;
  if (typeof r.xp !== "number" || typeof r.level !== "number") return null;
  return { status: r.status as ClaimStatus, xp: r.xp, level: r.level };
}

/**
 * Every track with the signed-in maker's progress. Progress comes from user_progress (written only by
 * record_progress), and the bonus is paid only by claim_track_bonus() in the database: the browser shows what
 * the database reports and never decides whether a track is finished.
 */
export function TrackList({ tracks }: { tracks: TrackView[] }) {
  const t = useMessages(trackMessages);
  const { ready, userId, openAuth, applyProgress } = useAuth();
  const toast = useToast();
  const [standing, setStanding] = useState<Record<string, Standing> | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async (uid: string | null) => {
    if (!uid) { setStanding(null); setLoadFailed(false); return; }
    try {
      const { data, error } = await getSupabaseBrowserClient().rpc("my_track_progress");
      if (error) throw error;
      setStanding(parseStanding(data));
      setLoadFailed(false);
    } catch {
      setStanding({});
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    setStanding(null);
    void load(userId);
  }, [ready, userId, load]);

  async function claim(track: TrackView) {
    if (!userId) { openAuth(t.signInReason); return; }
    setBusy(track.slug);
    try {
      const { data, error } = await getSupabaseBrowserClient().rpc("claim_track_bonus", { p_track: track.slug });
      const result = error ? null : parseClaim(data);
      if (!result) { toast(t.claimError); return; }
      if (result.status === "awarded" || result.status === "claimed") {
        setStanding((s) => {
          const cur = s?.[track.slug];
          return s && cur ? { ...s, [track.slug]: { ...cur, claimed: true } } : s;
        });
        applyProgress(result.xp, result.level);
        toast(result.status === "awarded" ? t.awarded(track.bonus) : t.alreadyClaimed);
      } else if (result.status === "capped") {
        toast(t.capped);
      } else {
        toast(t.incomplete);
        void load(userId);
      }
    } catch {
      toast(t.claimError);
    } finally {
      setBusy(null);
    }
  }

  const signedOut = ready && !userId;
  return (
    <div className="space-y-6 sm:space-y-8">
      {signedOut && (
        <div className="flex flex-col items-start gap-4 rounded-[28px] border border-line bg-gradient-to-br from-ink-850 to-ink-900 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <h2 className="text-lg font-semibold text-fg">{t.signInTitle}</h2>
            <p className="mt-1 max-w-2xl text-sm text-fg-muted">{t.signInBody}</p>
          </div>
          <button type="button" onClick={() => openAuth(t.signInReason)}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-ink-950 hover:bg-accent-hover">
            <LogIn className="h-4 w-4" aria-hidden />{t.signIn}
          </button>
        </div>
      )}
      {loadFailed && <p role="status" className="rounded-2xl border border-line bg-ink-900 px-4 py-3 text-sm text-fg-muted">{t.loadError}</p>}
      {tracks.map((track) => (
        <TrackCard key={track.slug} track={track} signedIn={Boolean(userId)} loading={!ready || (Boolean(userId) && standing === null)}
          standing={standing?.[track.slug]} busy={busy === track.slug} onClaim={() => void claim(track)} />
      ))}
    </div>
  );
}

function TrackCard({ track, signedIn, loading, standing, busy, onClaim }: {
  track: TrackView; signedIn: boolean; loading: boolean; standing: Standing | undefined; busy: boolean; onClaim: () => void;
}) {
  const t = useMessages(trackMessages);
  const c = useMessages(common);
  const total = track.steps.length;
  const done = standing ? track.steps.filter((s) => standing.done.has(s.slug)).length : 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = track.steps.find((s) => !standing?.done.has(s.slug));
  const finished = signedIn && Boolean(standing) && done === total;

  let action: ReactNode;
  if (loading) {
    action = <div aria-busy="true" aria-label={t.loading} className="h-11 animate-pulse rounded-xl bg-ink-800 motion-reduce:animate-none" />;
  } else if (standing?.claimed) {
    action = (
      <p className="inline-flex h-11 items-center gap-2 rounded-xl border border-line bg-ink-900 px-4 text-sm font-semibold text-fg-muted">
        <Check className="h-4 w-4 text-accent" aria-hidden />{t.claimed}
      </p>
    );
  } else if (finished) {
    action = (
      <button type="button" onClick={onClaim} disabled={busy}
        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-ink-950 hover:bg-accent-hover disabled:opacity-60">
        <Trophy className="h-4 w-4" aria-hidden />{busy ? t.claiming : t.claim(track.bonus)}
      </button>
    );
  } else if (next) {
    action = (
      <Link href={`/projects/${next.slug}`}
        className="inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-xl border border-ink-700 bg-ink-900 px-4 py-2 text-left text-sm font-semibold text-fg hover:border-fg-subtle">
        <span className="min-w-0">{done === 0 ? t.start : t.next(next.title)}</span>
        <ArrowRight className="h-4 w-4 shrink-0 text-accent" aria-hidden />
      </Link>
    );
  }

  return (
    <section id={track.slug} aria-labelledby={`${track.slug}-title`} className="scroll-mt-24 rounded-[28px] border border-line bg-ink-850 p-4 sm:p-8">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between lg:gap-10">
        <div className="min-w-0 px-1 sm:px-0">
          <h2 id={`${track.slug}-title`} className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{track.title}</h2>
          <p className="mt-2 max-w-2xl text-fg-muted">{track.summary}</p>
          <ul className="mt-4 flex flex-wrap gap-2 text-sm text-fg-muted">
            <li className="inline-flex items-center rounded-full border border-line bg-ink-900 px-3 py-1">{t.guides(total)}</li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink-900 px-3 py-1"><Clock className="h-3.5 w-3.5" aria-hidden />{c.hours(track.hours)}</li>
            <li className="inline-flex items-center gap-1.5 rounded-full border border-line bg-ink-900 px-3 py-1" title={t.bonusLabel(track.bonus)}>
              <Trophy className="h-3.5 w-3.5 text-accent" aria-hidden /><span aria-hidden>{t.bonus(track.bonus)}</span><span className="sr-only">{t.bonusLabel(track.bonus)}</span>
            </li>
          </ul>
        </div>
        <div className="w-full shrink-0 px-1 sm:px-0 lg:w-72">
          {signedIn && !loading && standing && (
            <>
              <p className="text-sm text-fg-muted">{t.progress(done, total)}</p>
              <div className="mb-4 mt-2 h-2.5 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-label={t.progressAria(track.title)}
                aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={t.progress(done, total)}>
                <div className="h-full rounded-full bg-gradient-to-r from-signal to-accent transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
              </div>
            </>
          )}
          {action}
        </div>
      </div>
      <ol className="mt-6 grid gap-2 sm:grid-cols-2 sm:gap-3 lg:grid-cols-5">
        {track.steps.map((s, i) => {
          const built = Boolean(standing?.done.has(s.slug));
          return (
            <li key={s.slug}>
              <Link href={`/projects/${s.slug}`} aria-label={t.stepAria(i + 1, s.title, built)}
                className="group flex h-full items-center gap-3 overflow-hidden rounded-2xl border border-line bg-ink-900 p-2 pr-3 transition-colors hover:border-accent/40 lg:flex-col lg:items-stretch lg:gap-0 lg:p-0">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl lg:aspect-[4/3] lg:h-auto lg:w-full lg:rounded-none">
                  <Cover id={s.cover} image={s.image} className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-[1.05] motion-reduce:group-hover:scale-100" />
                  <span aria-hidden className={clsx("absolute left-1.5 top-1.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full border px-1 font-mono text-[11px] font-semibold lg:left-2 lg:top-2 lg:h-7 lg:min-w-7",
                    built ? "border-accent bg-accent text-ink-950" : "border-line bg-ink-950/80 text-fg")}>
                    {built ? <Check className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-1.5 lg:p-3">
                  <PlatformPill board={s.board} label={s.boardLabel} />
                  <h3 className="text-sm font-semibold leading-snug text-fg transition-colors group-hover:text-accent">{s.title}</h3>
                  <span className="mt-auto inline-flex items-center gap-1.5 text-xs text-fg-muted"><Clock className="h-3.5 w-3.5" aria-hidden />{c.hours(s.hours)}</span>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
