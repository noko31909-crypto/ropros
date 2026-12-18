"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";

/** Best quiz score per FTC Academy lesson, percent. */
export type FtcScores = Record<string, number>;

const KEY = "ropros:ftc";
const LESSON = /^l[1-5]-[a-z0-9-]{2,40}$/;

function readLocal(): FtcScores {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!raw || typeof raw !== "object") return {};
    const out: FtcScores = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (LESSON.test(k) && typeof v === "number" && Number.isFinite(v)) out[k] = Math.min(100, Math.max(0, Math.round(v)));
    }
    return out;
  } catch { return {}; }
}

function writeLocal(s: FtcScores) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: keep it in memory */ }
}

/**
 * FTC Academy progress: a device copy for guests, and public.ftc_progress (save_ftc_progress, 0007) for signed-in
 * makers, which is the record that counts. On sign-in the best score of the two wins and is saved to the account.
 */
export function useFtcProgress() {
  const { ready, userId } = useAuth();
  const [scores, setScores] = useState<FtcScores>({});

  useEffect(() => {
    if (!ready) return;
    const local = readLocal();
    setScores(local);
    if (!userId) return;
    let cancelled = false;
    void (async () => {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data } = await supabase.from("ftc_progress").select("lesson, score");
        if (cancelled || !Array.isArray(data)) return;
        const remote: FtcScores = {};
        for (const r of data as { lesson?: unknown; score?: unknown }[]) {
          if (typeof r.lesson === "string" && typeof r.score === "number") remote[r.lesson] = r.score;
        }
        const merged: FtcScores = { ...remote };
        for (const [k, v] of Object.entries(local)) {
          if ((remote[k] ?? -1) < v) {
            merged[k] = v;
            void supabase.rpc("save_ftc_progress", { p_lesson: k, p_score: v });
          }
        }
        writeLocal(merged);
        setScores(merged);
      } catch { /* the device copy still works */ }
    })();
    return () => { cancelled = true; };
  }, [ready, userId]);

  const save = useCallback((lesson: string, score: number) => {
    if (!LESSON.test(lesson)) return;
    const s = Math.min(100, Math.max(0, Math.round(score)));
    setScores((cur) => {
      if ((cur[lesson] ?? -1) >= s) return cur;
      const next = { ...cur, [lesson]: s };
      writeLocal(next);
      return next;
    });
    if (userId) void getSupabaseBrowserClient().rpc("save_ftc_progress", { p_lesson: lesson, p_score: s });
  }, [userId]);

  return { signedIn: Boolean(userId), scores, save };
}
