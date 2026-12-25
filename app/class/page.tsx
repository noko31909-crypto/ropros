import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { StudentClass } from "@/components/classes/student-class";
import { getLocale } from "@/lib/i18n/server";
import { classMessages } from "@/lib/i18n/messages/classes";

export async function generateMetadata(): Promise<Metadata> {
  const t = classMessages[await getLocale()];
  return { title: t.joinTitle, description: t.joinLead, robots: { index: false } };
}

export default async function ClassPage() {
  const t = classMessages[await getLocale()];
  return (
    <>
      <PageHeader title={t.joinTitle} lead={t.joinLead} note={t.note} />
      <Container className="space-y-8 py-10 sm:py-14">
        <StudentClass />
        <Link href="/classes" className="inline-flex min-h-10 items-center gap-1 text-sm text-fg-muted hover:text-accent">{t.teacher}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </Container>
    </>
  );
}
