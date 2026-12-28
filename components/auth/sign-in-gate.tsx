"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { hasClass } from "@/components/classes/session";
import { useMessages } from "@/components/i18n/locale-provider";
import { Button } from "@/components/ui/button";
import { gateMessages } from "@/lib/i18n/messages/gate";

/**
 * Opens the simulators and the 3D builds to signed-in makers, and to students of a class, who have no account by design.
 * It only decides what the page shows: nothing behind it is secret, so it must never guard data.
 */
export function SignInGate({ kind, poster, children }: { kind: "simulator" | "build"; poster?: string; children: ReactNode }) {
  const t = useMessages(gateMessages);
  const { ready, userId, openAuth } = useAuth();
  const [student, setStudent] = useState<boolean | null>(null);
  useEffect(() => { setStudent(hasClass()); }, []);

  if (userId || student) return <>{children}</>;
  if (!ready || student === null) {
    return <div role="status" className="mt-8 grid min-h-80 place-items-center rounded-[28px] border border-line bg-ink-850 text-sm text-fg-subtle">{t.checking}</div>;
  }
  const text = t[kind];
  return (
    <section aria-labelledby="gate-title" className="mt-8 overflow-hidden rounded-[28px] border border-line bg-ink-850">
      {/* eslint-disable-next-line @next/next/no-img-element -- static render of the 3D scene */}
      {poster && <img src={poster} alt="" className="max-h-96 w-full object-cover" />}
      <div className="flex flex-col items-center px-5 py-10 text-center sm:px-10">
        <Lock className="h-6 w-6 text-accent" aria-hidden />
        <h2 id="gate-title" className="mt-3 text-balance text-2xl font-semibold tracking-tight text-fg">{text.title}</h2>
        <p className="mt-2 max-w-xl text-fg-muted">{text.body}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Button onClick={() => openAuth(text.title, "register")}>{t.register}</Button>
          <Button variant="secondary" onClick={() => openAuth(text.title)}>{t.signIn}</Button>
        </div>
        <p className="mt-5 text-sm text-fg-subtle">{t.classBefore}<Link href="/class" className="text-accent hover:underline">{t.classLink}</Link>{t.classAfter}</p>
      </div>
    </section>
  );
}
