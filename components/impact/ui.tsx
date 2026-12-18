"use client";

import type { ReactNode } from "react";
import { useMessages } from "@/components/i18n/locale-provider";
import { useAuth } from "@/components/auth/auth-provider";
import { impactMessages } from "@/lib/i18n/messages/impact";

export const field = "mt-1 w-full rounded-xl border border-line bg-ink-900 px-3 text-fg focus:border-accent focus:outline-none";
export const primaryBtn = "inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50";

export type SendState = "idle" | "sending" | "sent" | "error" | "limit";
export const stateOf = (code: string | undefined): SendState => (code === "54000" ? "limit" : "error");

/** Shows the form only to signed-in makers; others get the sign-in button. */
export function SignedIn({ children }: { children: ReactNode }) {
  const t = useMessages(impactMessages);
  const { ready, userId, openAuth } = useAuth();
  if (!ready) return null;
  if (!userId) return <button type="button" onClick={() => openAuth()} className={primaryBtn}>{t.signIn}</button>;
  return <>{children}</>;
}

export function SendStatus({ state, sent }: { state: SendState; sent?: string }) {
  const t = useMessages(impactMessages);
  return (
    <p aria-live="polite" className="text-sm">
      {state === "sent" && <span className="text-signal">{sent ?? t.sent}</span>}
      {state === "error" && <span className="text-accent">{t.error}</span>}
      {state === "limit" && <span className="text-accent">{t.limit}</span>}
    </p>
  );
}

export function Label({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return <label htmlFor={htmlFor} className="text-sm text-fg-muted">{children}</label>;
}
