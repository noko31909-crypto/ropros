"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { RotateCw, Share2, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { LOCALE_TAG } from "@/lib/i18n/config";
import { turnMessages } from "@/lib/i18n/messages/turn";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { CRANK_R, VIEW, draw, loadSprites, type Sprites } from "@/lib/turn/draw";
import { GOAL, MAX_BATCH, PAIRS, angleStep, flag, helperSpeed, nextHelper, shaft, wheelTurns, yearsLeft } from "@/lib/turn/machine";
import { TurnStats, TurnStore } from "@/lib/turn/schema";

const KEY = "ropros:turn";
const SEND_EVERY = 5000, ASK_EVERY = 12_000, COOL_DOWN = 60_000, RETRY = 15_000;
type Ui = { total: number; mine: number; today: number; countries: TurnStats["countries"]; status: "ok" | "slow" | "offline"; ready: boolean; now: number };

const START: Ui = { total: 0, mine: 0, today: 0, countries: [], status: "ok", ready: false, now: 0 };

function readStore(): TurnStore {
  try {
    const parsed = TurnStore.safeParse(JSON.parse(localStorage.getItem(KEY) ?? "null"));
    if (parsed.success) return parsed.data;
  } catch { /* nothing saved, or private mode */ }
  return { mine: 0, unsent: 0 };
}

/** Everything that changes many times a second lives here, outside React. */
type Engine = {
  mine: number; unsent: number; flying: number; part: number; // whole turns, not yet confirmed, being sent, the fraction under way
  others: number; server: number; rate: number; askedAt: number; today: number; countries: TurnStats["countries"];
  crank: number; speed: number; queued: number; dragging: boolean; status: Ui["status"]; ready: boolean; waitUntil: number;
};

/** Short clicks and a small bell, made on the spot. Nothing plays before the first touch. */
function useSound(on: boolean) {
  const audio = useRef<AudioContext | null>(null);
  const live = useRef(on);
  useEffect(() => { live.current = on; }, [on]);
  useEffect(() => () => { void audio.current?.close(); }, []);
  const wake = useCallback(() => {
    if (!live.current) return;
    try { audio.current ??= new AudioContext(); void audio.current.resume(); } catch { /* no audio on this device */ }
  }, []);
  const tone = useCallback((f: number, length: number, volume: number, type: OscillatorType) => {
    const c = audio.current;
    if (!c || !live.current || c.state !== "running") return;
    const osc = c.createOscillator(), gain = c.createGain();
    osc.type = type; osc.frequency.value = f;
    gain.gain.setValueAtTime(volume, c.currentTime); gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + length);
    osc.connect(gain).connect(c.destination); osc.start(); osc.stop(c.currentTime + length);
  }, []);
  return { wake, tone };
}

export function TurnMachine() {
  const t = useMessages(turnMessages);
  const { locale } = useLocale();
  const toast = useToast();
  const [ui, setUi] = useState<Ui>(START);
  const [touched, setTouched] = useState(false);
  const [sound, setSound] = useState(true);
  const [duck, setDuck] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const counter = useRef<HTMLSpanElement>(null);
  const duckOn = useRef(true);
  const calm = useRef(false);
  const angle = useRef(0);
  const { wake, tone } = useSound(sound);
  const engine = useRef<Engine>({ mine: 0, unsent: 0, flying: 0, part: 0, others: 0, server: 0, rate: 0, askedAt: 0, today: 0, countries: [], crank: 0, speed: 0, queued: 0, dragging: false, status: "ok", ready: false, waitUntil: 0 });
  const fmt = useMemo(() => new Intl.NumberFormat(LOCALE_TAG[locale], { maximumFractionDigits: 0 }), [locale]);
  const regions = useMemo(() => { try { return new Intl.DisplayNames([LOCALE_TAG[locale]], { type: "region" }); } catch { return null; } }, [locale]);

  useEffect(() => { duckOn.current = duck; }, [duck]);
  useEffect(() => {
    calm.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm.current) setDuck(false);
    const saved = readStore(), e = engine.current;
    e.mine = saved.mine; e.unsent = saved.unsent;
  }, []);

  /** Adds a piece of a turn. Whole turns are counted, clicked and sent. */
  const advance = useCallback((turns: number) => {
    const e = engine.current, third = Math.floor(e.crank * 3);
    e.crank += turns; e.part += turns;
    if (Math.floor(e.crank * 3) !== third) tone(1500, 0.03, 0.025, "square");
    while (e.part >= 1) {
      e.part -= 1; e.mine += 1; e.unsent += 1;
      if (e.mine % 100 === 0) { tone(1568, 0.9, 0.09, "sine"); tone(2349, 0.7, 0.05, "sine"); }
      if (e.dragging) navigator.vibrate?.(8);
    }
  }, [tone]);

  // Talking to the database: whole turns every few seconds, otherwise just the news from everybody else.
  useEffect(() => {
    let stop = false;
    const e = engine.current;
    const take = (raw: unknown, own: number): boolean => {
      const r = TurnStats.safeParse(raw);
      if (!r.success) return false;
      const now = performance.now(), gone = (now - e.askedAt) / 1000;
      if (e.ready && gone > 1) e.rate = Math.max(0, (r.data.total - e.server - own) / gone);
      e.server = r.data.total; e.askedAt = now; e.today = r.data.today; e.countries = r.data.countries;
      if (!e.ready) { e.others = r.data.total; e.ready = true; }
      return true;
    };
    const talk = async () => {
      if (stop || e.flying || performance.now() < e.waitUntil) return;
      const own = Math.min(e.unsent, MAX_BATCH);
      const news = performance.now() - e.askedAt > ASK_EVERY || !e.ready;
      if (!own && (!news || document.hidden)) return;
      e.flying = own; e.unsent -= own;
      try {
        const db = getSupabaseBrowserClient();
        const { data, error } = own ? await db.rpc("add_turns", { p_turns: own }) : await db.rpc("turn_stats");
        if (error) throw error;
        const refused = own > 0 && (data as { counted?: unknown } | null)?.counted === 0;
        if (!take(data, refused ? 0 : own)) throw new Error("unexpected answer");
        if (refused) { e.unsent += own; e.status = "slow"; e.waitUntil = performance.now() + COOL_DOWN; }
        else { e.others += own; e.status = "ok"; }
      } catch {
        e.unsent += own; e.status = "offline"; e.waitUntil = performance.now() + RETRY;
      }
      e.flying = 0;
    };
    const save = () => {
      try { localStorage.setItem(KEY, JSON.stringify({ mine: e.mine, unsent: Math.min(100_000, e.unsent + e.flying) } satisfies TurnStore)); } catch { /* private mode */ }
    };
    const hide = () => { if (document.hidden) { void talk(); save(); } };
    void talk();
    const a = setInterval(() => { void talk(); save(); }, SEND_EVERY);
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", save);
    return () => { stop = true; clearInterval(a); save(); document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", save); };
  }, []);

  // The picture and the numbers.
  useEffect(() => {
    const el = canvas.current, ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const e = engine.current;
    let raf = 0, last = performance.now(), told = 0, sprites: Sprites | null = null, stop = false, visible = true;
    const fit = () => {
      const w = Math.round(el.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      if (w && el.width !== w) { el.width = w; el.height = Math.round((w * VIEW.h) / VIEW.w); }
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (document.hidden) return;
      if (!e.dragging) {
        if (e.queued > 0) { const d = Math.min(e.queued, 2.6 * dt); e.queued -= d; advance(d); }
        else if (Math.abs(e.speed) > 0.02) { advance(Math.max(0, e.speed) * dt); e.speed *= Math.exp(-dt / 0.7); }
        else if (duckOn.current) advance(helperSpeed(e.mine) * dt);
      }
      // Others: follow the last answer and their recent speed, never backwards.
      const goal = e.server + e.rate * 0.8 * Math.min(20, (now - e.askedAt) / 1000);
      if (goal > e.others) e.others += (goal - e.others) * (1 - Math.exp(-dt * 0.9));
      const total = e.others + e.unsent + e.flying + e.part;
      if (sprites && visible) { fit(); draw(ctx, sprites, el.width / VIEW.w, total, e.crank); }
      if (counter.current && e.ready) {
        const text = fmt.format(Math.floor(total));
        if (counter.current.textContent !== text) { counter.current.textContent = text; counter.current.style.fontSize = `${Math.min(8, 56 / text.length)}cqw`; }
      }
      if (now - told > 300) {
        told = now;
        const waiting = e.unsent + e.flying;
        setUi({ total: Math.floor(total), mine: e.mine, today: e.today + waiting, countries: e.countries, status: e.status, ready: e.ready, now: Date.now() });
      }
    };
    void loadSprites().then((s) => { if (!stop) sprites = s; }, () => undefined);
    const seen = new IntersectionObserver(([x]) => { visible = x?.isIntersecting ?? true; });
    seen.observe(el);
    raf = requestAnimationFrame(frame);
    return () => { stop = true; cancelAnimationFrame(raf); seen.disconnect(); };
  }, [advance, fmt]);

  const pointer = (ev: ReactPointerEvent<HTMLDivElement>) => {
    const b = ev.currentTarget.getBoundingClientRect();
    return Math.atan2(ev.clientY - b.top - b.height / 2, ev.clientX - b.left - b.width / 2);
  };
  const lastMove = useRef(0);
  const down = (ev: ReactPointerEvent<HTMLDivElement>) => {
    ev.currentTarget.setPointerCapture(ev.pointerId);
    wake(); setTouched(true);
    angle.current = pointer(ev); lastMove.current = ev.timeStamp;
    Object.assign(engine.current, { dragging: true, speed: 0, queued: 0 });
  };
  const move = (ev: ReactPointerEvent<HTMLDivElement>) => {
    const e = engine.current;
    if (!e.dragging) return;
    const a = pointer(ev), step = angleStep(angle.current, a) / (2 * Math.PI), dt = Math.max(0.004, (ev.timeStamp - lastMove.current) / 1000);
    angle.current = a; lastMove.current = ev.timeStamp;
    if (step <= 0) { e.speed = 0; return; } // a ratchet: it only turns forward
    const d = Math.min(step, 0.3);
    e.speed = e.speed * 0.7 + Math.min(4, d / dt) * 0.3;
    advance(d);
  };
  const up = (ev: ReactPointerEvent<HTMLDivElement>) => {
    const e = engine.current;
    if (calm.current || ev.timeStamp - lastMove.current > 120) e.speed = 0;
    e.dragging = false;
  };
  const once = () => { wake(); setTouched(true); engine.current.queued += 1; };
  const share = async () => {
    const url = `${window.location.origin}/turn`, text = t.shareText(fmt.format(ui.mine), fmt.format(Math.max(0, GOAL - ui.total)));
    try {
      if (navigator.share) await navigator.share({ title: t.title, text, url });
      else { await navigator.clipboard.writeText(`${text} ${url}`); toast(t.copied); }
    } catch { /* closed without sharing */ }
  };

  const speed = helperSpeed(ui.mine), next = nextHelper(ui.mine);
  const second = ui.now ? (ui.now / 1000) % 86_400 : 0;
  const years = ui.ready ? yearsLeft(ui.total, ui.today, second) : undefined;
  const eta = years === undefined ? "" : years < 900 ? t.eta(String(new Date(ui.now).getUTCFullYear() + Math.round(years))) : t.etaFar(fmt.format(Math.round(years / 10) * 10));
  const most = ui.countries[0]?.n ?? 1;
  const place = (c: string) => { if (c === "XX") return t.unknown; try { return regions?.of(c) ?? c; } catch { return c; } };
  const small = useMemo(() => new Intl.NumberFormat(LOCALE_TAG[locale], { maximumSignificantDigits: 4, maximumFractionDigits: 12 }), [locale]);
  const o = shaft(0), hit = 2 * (CRANK_R + 0.26);

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start lg:gap-12">
      <div className="relative mx-auto w-full max-w-[600px] select-none [container-type:inline-size]">
        <canvas ref={canvas} width={600} height={632} role="img" aria-label={t.canvas} className="block w-full" style={{ aspectRatio: `${VIEW.w} / ${VIEW.h}` }} />
        <div className="pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center" style={{ left: "50%", top: `${((VIEW.cy - 0.1) / VIEW.h) * 100}%`, width: "35%" }}>
          <span ref={counter} className="font-mono font-bold leading-none text-fg tabular-nums" style={{ fontSize: "8cqw" }}>{ui.ready ? "" : "…"}</span>
          <span className="mt-1.5 text-[clamp(10px,2.7cqw,14px)] leading-tight text-fg-muted">{t.counter}</span>
        </div>
        <div onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-hidden
          className="absolute -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full active:cursor-grabbing"
          style={{ left: `${((VIEW.cx + o.x) / VIEW.w) * 100}%`, top: `${((VIEW.cy + o.y) / VIEW.h) * 100}%`, width: `${(hit / VIEW.w) * 100}%`, aspectRatio: "1" }} />
        {!touched && (
          <p className="pointer-events-none absolute left-[46%] top-[96%] whitespace-nowrap rounded-full bg-[#ffd21f] px-3.5 py-1.5 text-sm font-bold text-[#17131f] motion-safe:animate-pulse">{t.grab}</p>
        )}
      </div>

      <div className="space-y-6">
        <div className="flex flex-wrap gap-2.5">
          <Button size="lg" onClick={once}><RotateCw className="h-4 w-4" aria-hidden />{t.turnOnce}</Button>
          <Button size="lg" variant="secondary" onClick={() => void share()}><Share2 className="h-4 w-4 text-accent" aria-hidden />{t.share}</Button>
          <Button size="lg" variant="ghost" aria-pressed={sound} onClick={() => setSound((v) => !v)}>
            {sound ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}{sound ? t.soundOn : t.soundOff}
          </Button>
          {speed > 0 && <Button size="lg" variant="ghost" aria-pressed={duck} onClick={() => setDuck((v) => !v)}>{duck ? t.duckOn : t.duckOff}</Button>}
        </div>
        <dl className="grid grid-cols-[1fr_1fr_1.7fr] gap-2.5 sm:grid-cols-3 sm:gap-3">
          {([[t.you, ui.mine], [t.today, ui.today], [t.left, ui.ready ? Math.max(0, GOAL - ui.total) : null]] as const).map(([label, n]) => (
            <div key={label} className="rounded-2xl border border-line bg-ink-850 p-3.5 sm:p-4">
              <dt className="text-sm text-fg-muted">{label}</dt>
              <dd className="mt-1 break-all font-mono text-sm font-semibold leading-tight text-fg tabular-nums sm:text-lg">{n === null ? "…" : fmt.format(n)}</dd>
            </div>
          ))}
        </dl>
        <div className="min-h-12 space-y-1.5 text-fg-muted" aria-live="polite">
          {ui.status === "slow" && <p className="text-fg">{t.slow}</p>}
          {ui.status === "offline" && <p className="text-fg">{t.offline}</p>}
          <p>{speed > 0 && duck ? t.helper(speed) : next ? t.nextHelper(fmt.format(next.at - ui.mine), next.perSecond) : null}</p>
          {eta && <p>{eta}</p>}
        </div>
        <section aria-labelledby="turn-countries">
          <h2 id="turn-countries" className="text-xl font-semibold text-fg">{t.countries}</h2>
          {ui.ready && ui.countries.length === 0 && <p className="mt-3 text-fg-muted">{t.noCountries}</p>}
          <ol className="mt-3 space-y-2">
            {ui.countries.map(({ c, n }) => (
              <li key={c} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-line bg-ink-900 px-3.5 py-2.5">
                <span className="absolute inset-y-0 left-0 bg-accent/15" style={{ width: `${Math.max(2, (n / most) * 100)}%` }} aria-hidden />
                <span className="relative flex min-w-0 items-center gap-2.5 text-fg"><span aria-hidden>{flag(c)}</span><span className="truncate">{place(c)}</span></span>
                <span className="relative font-mono text-sm text-fg tabular-nums">{fmt.format(n)}</span>
              </li>
            ))}
          </ol>
        </section>
        <details className="group rounded-2xl border border-line bg-ink-900 p-4">
          <summary className="cursor-pointer font-semibold text-fg">{t.wheels}</summary>
          <table className="mt-3 w-full text-sm">
            <tbody>
              {Array.from({ length: PAIRS }, (_, i) => i + 1).map((k) => (
                <tr key={k} className="border-t border-line">
                  <th scope="row" className="py-2 text-left font-normal text-fg-muted">{t.wheel(k)}</th>
                  <td className="py-2 text-right font-mono text-fg tabular-nums">{small.format(wheelTurns(ui.total, k))} <span className="font-sans text-fg-muted">{t.turns}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </div>
    </div>
  );
}
