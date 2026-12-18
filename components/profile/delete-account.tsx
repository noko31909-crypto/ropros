"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useToast } from "@/components/ui/toast";
import { useMessages } from "@/components/i18n/locale-provider";
import { profile as profileMsgs } from "@/lib/i18n/messages/profile";

/**
 * Deletes the signed-in maker's account. Photos go first through the Storage API (the bucket only lets you remove
 * your own folder), then delete_my_account() removes the sign-in and, through foreign keys, everything else (0004).
 * Typing the maker name confirms it.
 */
export function DeleteAccount({ userId, name }: { userId: string; name: string }) {
  const t = useMessages(profileMsgs).deleteAccount;
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const run = async () => {
    if (typed.trim() !== name) return;
    setBusy(true); setError(false);
    const supabase = getSupabaseBrowserClient();
    try {
      // At most 50 rounds of 100 photos; stop early if a round removes nothing, so this can never spin.
      for (let round = 0; round < 50; round++) {
        const { data, error: listError } = await supabase.storage.from("community").list(userId, { limit: 100 });
        if (listError) throw listError;
        const files = (data ?? []).filter((f) => f.id).map((f) => `${userId}/${f.name}`);
        if (!files.length) break;
        const { data: removed, error: removeError } = await supabase.storage.from("community").remove(files);
        if (removeError) throw removeError;
        if (!removed?.length) break;
      }
      const { error: deleteError } = await supabase.rpc("delete_my_account");
      if (deleteError) throw deleteError;
      await supabase.auth.signOut({ scope: "local" });
      toast(t.done);
      router.replace("/");
      router.refresh();
    } catch {
      setBusy(false);
      setError(true);
    }
  };

  return (
    <section aria-labelledby="delete-account" className="rounded-[28px] border border-line p-5 sm:p-6">
      <h2 id="delete-account" className="flex items-center gap-2 text-base font-semibold text-fg"><TriangleAlert className="h-4 w-4 text-accent" aria-hidden />{t.title}</h2>
      <p className="mt-2 max-w-2xl text-sm text-fg-muted">{t.body}</p>
      {!open ? (
        <button type="button" onClick={() => setOpen(true)} className="btn btn-danger mt-4">{t.start}</button>
      ) : (
        <div className="mt-4 max-w-md space-y-3">
          <label htmlFor="delete-confirm" className="block text-sm text-fg">{t.confirmLabel(name)}</label>
          <input id="delete-confirm" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" spellCheck={false} disabled={busy}
            className="h-11 w-full rounded-xl border border-line bg-ink-950/60 px-3.5 font-mono text-base text-fg focus:border-accent focus:outline-none sm:text-sm" />
          {error && <p className="text-sm text-accent" role="alert">{t.error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void run()} disabled={busy || typed.trim() !== name}
              className="btn btn-danger">{busy ? t.deleting : t.confirm}</button>
            <button type="button" onClick={() => { setOpen(false); setTyped(""); setError(false); }} disabled={busy}
              className="btn btn-secondary">{t.cancel}</button>
          </div>
        </div>
      )}
    </section>
  );
}
