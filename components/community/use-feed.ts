"use client";

import { useCallback, useEffect, useState } from "react";
import { getSupabaseBrowserClient } from "@/lib/supabaseClient";
import { useAuth } from "@/components/auth/auth-provider";
import type { FeedPost } from "./post-card";

type Row = Omit<FeedPost, "author" | "authorLevel" | "signedUrl" | "guide"> & { users: { name: string; level: number } | null; projects: { slug: string } | null };

/**
 * Community posts with signed photo URLs, and the viewer's likes: the whole feed, or one maker's builds (`authorId`).
 * Row Level Security decides what is visible (a hidden post only to its author and moderators); likes_count is kept
 * by a trigger, so a like here is only an optimistic display until the next load.
 */
export function useFeed({ authorId, initialPost, likeAuthReason }: { authorId?: string; initialPost?: string; likeAuthReason: string }) {
  const supabase = getSupabaseBrowserClient();
  const { userId, openAuth } = useAuth();
  const [posts, setPosts] = useState<FeedPost[] | null>(null);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    const feed = (extra: string, only?: string) => {
      let q = supabase
        .from("community_posts")
        .select(`id, user_id, title, status, image_url, likes_count,${extra} created_at, users!community_posts_user_id_fkey(name, level), projects!community_posts_project_id_fkey(slug)`);
      if (authorId) q = q.eq("user_id", authorId);
      return only ? q.eq("id", only) : q.order("created_at", { ascending: false }).limit(90);
    };
    // 42703: a column from a migration that has not run yet (hidden: 0004, comments_count: 0003). Keep the feed up without it.
    let extra = " comments_count, hidden,";
    let { data, error: err } = await feed(extra);
    if (err?.code === "42703") ({ data, error: err } = await feed((extra = " comments_count,")));
    if (err?.code === "42703") ({ data, error: err } = await feed((extra = "")));
    if (err) { setError(true); setPosts([]); return; }
    setError(false);
    const rows = (data ?? []) as unknown as Row[];
    // A post opened from a notification may be older than the latest 90.
    if (initialPost && !rows.some((r) => r.id === initialPost)) {
      const one = await feed(extra, initialPost);
      if (!one.error && one.data?.length) rows.unshift(...(one.data as unknown as Row[]));
    }
    const paths = rows.map((r) => r.image_url);
    const signed = paths.length ? (await supabase.storage.from("community").createSignedUrls(paths, 3600)).data ?? [] : [];
    const urlByPath = new Map(signed.map((s) => [s.path, s.signedUrl]));
    setPosts(rows.map(({ users, projects, ...r }) => ({ ...r, comments_count: r.comments_count ?? 0, author: users?.name ?? "maker", authorLevel: users?.level, signedUrl: urlByPath.get(r.image_url) ?? undefined, guide: projects?.slug })));
  }, [supabase, initialPost, authorId]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!userId) { setLiked(new Set()); return; }
    // RLS: post_likes rows are readable only by their owner.
    void supabase.from("post_likes").select("post_id").then(({ data }) => setLiked(new Set((data ?? []).map((r) => r.post_id as string))));
  }, [supabase, userId]);

  const toggleLike = async (post: FeedPost) => {
    if (!userId) { openAuth(likeAuthReason); return; }
    const isLiked = liked.has(post.id);
    // Optimistic UI; likes_count itself is maintained by the post_likes trigger.
    setLiked((s) => { const n = new Set(s); if (isLiked) n.delete(post.id); else n.add(post.id); return n; });
    setPosts((ps) => ps?.map((p) => (p.id === post.id ? { ...p, likes_count: Math.max(0, p.likes_count + (isLiked ? -1 : 1)) } : p)) ?? null);
    const { error: err } = isLiked
      ? await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", userId)
      : await supabase.from("post_likes").insert({ post_id: post.id, user_id: userId });
    if (err) {
      setLiked((s) => { const n = new Set(s); if (isLiked) n.add(post.id); else n.delete(post.id); return n; });
      void load();
    }
  };

  return { posts, setPosts, liked, error, load, toggleLike };
}
