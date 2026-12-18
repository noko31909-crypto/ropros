"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Camera, Plus, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { useLocale, useMessages } from "@/components/i18n/locale-provider";
import { PostCard } from "@/components/community/post-card";
import { PostDialog } from "@/components/community/post-dialog";
import { useFeed } from "@/components/community/use-feed";
import { GUIDE_SLUGS, PROJECT_TITLES } from "@/lib/finder/projects-data";
import { community } from "@/lib/i18n/messages/community";
import { makerMessages } from "@/lib/i18n/messages/makers";

/** One maker's builds, with likes and comments as in the community feed. RLS hides hidden posts from everyone else. */
export function MakerBuilds({ makerId }: { makerId: string }) {
  const t = useMessages(makerMessages);
  const c = useMessages(community);
  const { locale } = useLocale();
  const { userId } = useAuth();
  const { posts, setPosts, liked, error, toggleLike } = useFeed({ authorId: makerId, likeAuthReason: c.authLike });
  const [openPost, setOpenPost] = useState<string | null>(null);
  const closePost = useCallback(() => setOpenPost(null), []);
  const countComments = useCallback((delta: number) => {
    setPosts((ps) => ps?.map((p) => (p.id === openPost ? { ...p, comments_count: Math.max(0, p.comments_count + delta) } : p)) ?? null);
  }, [openPost, setPosts]);
  const own = Boolean(userId) && userId === makerId;
  const current = openPost ? posts?.find((p) => p.id === openPost) : undefined;

  if (error) return <p role="alert" className="mt-6 text-sm text-accent">{t.loadError}</p>;
  if (posts === null) {
    return <div aria-busy="true" aria-label={t.loading} className="mt-6 h-64 animate-pulse rounded-[28px] border border-line bg-ink-900 motion-reduce:animate-none" />;
  }
  if (!posts.length) {
    return (
      <div className="mt-6 rounded-[28px] border border-line bg-gradient-to-b from-ink-850 to-ink-900 px-6 py-12 text-center sm:py-16">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-line bg-ink-900 text-fg-muted"><Camera className="h-6 w-6" aria-hidden /></span>
        <p className="mx-auto mt-5 max-w-md text-fg-muted">{own ? t.emptyOwn : t.empty}</p>
        {own && (
          <Link href="/community" className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-accent px-5 text-sm font-semibold text-ink-950 hover:bg-accent-hover">
            <Plus className="h-4 w-4" aria-hidden />{t.share}
          </Link>
        )}
      </div>
    );
  }
  const guideTitle = current?.guide && GUIDE_SLUGS.has(current.guide) ? PROJECT_TITLES.get(current.guide)?.[locale] : undefined;
  return (
    <>
      <div className="mt-6 columns-2 gap-3 sm:gap-6 lg:columns-3 2xl:columns-4">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} liked={liked.has(p.id)} mine={own} onLike={() => void toggleLike(p)}
            onDeleted={(id) => setPosts((ps) => ps?.filter((x) => x.id !== id) ?? null)} onOpen={() => setOpenPost(p.id)} />
        ))}
      </div>
      {current && <PostDialog post={current} guideTitle={guideTitle} onClose={closePost} onCountChange={countComments} />}
    </>
  );
}

/** Tells makers looking at their own public page that this is what others see, with a way back to the profile. */
export function OwnPageNote({ makerId }: { makerId: string }) {
  const t = useMessages(makerMessages);
  const { userId } = useAuth();
  if (!userId || userId !== makerId) return null;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-ink-900 px-4 py-3 text-sm text-fg-muted">
      <UserRound className="h-4 w-4 shrink-0 text-fg-subtle" aria-hidden />
      <p className="flex-1">{t.own}</p>
      <Link href="/profile" className="inline-flex h-9 shrink-0 items-center rounded-lg border border-line px-3 text-sm font-semibold text-fg hover:border-fg-subtle">{t.openProfile}</Link>
    </div>
  );
}
