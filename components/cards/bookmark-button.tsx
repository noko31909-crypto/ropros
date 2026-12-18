"use client";

import { clsx } from "clsx";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { projects as projectsMsg } from "@/lib/i18n/messages/projects";
import { useMessages } from "@/components/i18n/locale-provider";
import { useSavedBuilds } from "@/components/saved/saved-provider";

export function BookmarkButton({ slug, title }: { slug: string; title: string }) {
  const t = useMessages(projectsMsg).card;
  const { isSaved, toggle } = useSavedBuilds();
  const saved = isSaved(slug);
  return (
    <button type="button" onClick={() => toggle(slug)} aria-pressed={saved} aria-label={saved ? t.unsave(title) : t.saveLabel(title)}
      className={clsx(
        "absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center sm:right-3 sm:top-3  rounded-full backdrop-blur-md transition-all focus-visible:translate-y-0 focus-visible:opacity-100",
        saved ? "bg-accent text-ink-950 opacity-100" : "bg-ink-850/95 text-fg hover:text-accent",
      )}>
      {saved ? <BookmarkCheck className="h-4 w-4" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}
    </button>
  );
}
