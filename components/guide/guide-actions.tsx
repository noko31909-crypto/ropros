"use client";

import type { ReactNode } from "react";
import { Bookmark, BookmarkCheck } from "lucide-react";
import { guideMessages } from "@/lib/i18n/messages/guide";
import { useMessages } from "@/components/i18n/locale-provider";
import { useToast } from "@/components/ui/toast";
import { useSavedBuilds } from "@/components/saved/saved-provider";

/** "Save guide": a bookmark kept in the account when signed in, else on this device. */
export function GuideActions({ slug, children }: { slug: string; children?: ReactNode }) {
  const t = useMessages(guideMessages);
  const toast = useToast();
  const { isSaved, toggle: toggleSaved, where } = useSavedBuilds();
  const saved = isSaved(slug);

  const toggle = () => {
    if (toggleSaved(slug)) toast(where === "account" ? t.savedToastAccount : t.savedToast);
  };

  return (
    <div className="mt-8 flex flex-wrap gap-3">
      <button type="button" onClick={toggle} aria-pressed={saved}
        className="btn btn-primary">
        {saved ? <BookmarkCheck className="h-4 w-4" aria-hidden /> : <Bookmark className="h-4 w-4" aria-hidden />}{saved ? t.saved : t.save}
      </button>
      {children}
    </div>
  );
}
