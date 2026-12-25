import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { PageHeader } from "@/components/impact/page-header";
import { TeacherClasses } from "@/components/classes/teacher-classes";
import { getLocale } from "@/lib/i18n/server";
import { classMessages } from "@/lib/i18n/messages/classes";

export async function generateMetadata(): Promise<Metadata> {
  const t = classMessages[await getLocale()];
  return { title: t.title, description: t.lead };
}

export default async function ClassesPage() {
  const t = classMessages[await getLocale()];
  return (
    <>
      <PageHeader title={t.title} lead={t.lead} note={t.note} />
      <Container className="space-y-8 py-10 sm:py-14">
        <TeacherClasses />
        <Link href="/class" className="inline-flex min-h-10 items-center gap-1 text-sm text-fg-muted hover:text-accent">{t.student}<ArrowRight className="h-4 w-4" aria-hidden /></Link>
      </Container>
    </>
  );
}
