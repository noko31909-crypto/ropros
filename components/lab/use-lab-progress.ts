"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";

/** Per skill: mastery 0–1 and the question ids missed last time (asked first in the next round). */
export type SkillProgress = { p: number; missed: string[] };
type Store = Record<string, SkillProgress>;

const KEY = "ropros:lab";
const SKILL = /^[a-z0-9-]{3,40}$/;

function readLocal(): Store {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    if (!raw || typeof raw !== "object") return {};
    const out: Store = {};
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (!SKILL.test(k) || !v || typeof v !== "object") continue;
      const { p, missed } = v as { p?: unknown; missed?: unknown };
      if (typeof p !== "number" || !Number.isFinite(p)) continue;
      out[k] = { p: Math.min(1, Math.max(0, p)), missed: Array.isArray(missed) ? missed.filter((m): m is string => typeof m === "string").slice(0, 20) : [] };
    }
    return out;
  } catch { return {}; }
}

function writeLocal(s: Store) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode: keep it in memory */ }
}

/**
 * Lab progress: local storage for everyone, and public.lab_mastery for signed-in makers (written only through
 * save_lab_mastery). On sign-in the higher of the two values wins.
 */
export function useLabProgress() {
  const { ready, userId } = useAuth();
  const [store, setStore] = useState<Store>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!ready) return;
    const local = readLocal();
    setStore(local);
    setLoaded(true);
    if (!userId) return;
    let cancelled = false;
    void (async () => {
      try {
        const { data } = await getSupabaseBrowserClient().from("lab_mastery").select("skill, mastery");
        if (cancelled || !Array.isArray(data)) return;
        const merged: Store = { ...local };
        for (const r of data as { skill?: unknown; mastery?: unknown }[]) {
          if (typeof r.skill !== "string" || typeof r.mastery !== "number") continue;
          const p = r.mastery / 100;
          const cur = merged[r.skill];
          if (!cur || cur.p < p) merged[r.skill] = { p, missed: cur?.missed ?? [] };
        }
        writeLocal(merged);
        setStore(merged);
      } catch { /* the device copy still works */ }
    })();
    return () => { cancelled = true; };
  }, [ready, userId]);

  const save = useCallback((skill: string, next: SkillProgress) => {
    setStore((s) => {
      const updated = { ...s, [skill]: next };
      writeLocal(updated);
      return updated;
    });
    if (userId) {
      void getSupabaseBrowserClient().rpc("save_lab_mastery", { p_skill: skill, p_mastery: Math.round(next.p * 100) });
    }
  }, [userId]);

  return { loaded, signedIn: Boolean(userId), progress: store, save };
}
