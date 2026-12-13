"use client";
import { apiFetch , siteUrl } from "@/lib/api-client";
import { motion } from "framer-motion";
import { Heart, Link2, MessageCircle, Newspaper, Send, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/misc";
import { toast } from "@/components/ui/toast";
import type { PostDTO } from "@/lib/community";
import { cn, formatDate } from "@/lib/utils";

/** Spec §8 PollPost: "Qaysi biri yaxshiroq?" with option images and live percentages. */
export function PollPost({ post, signedIn }: { post: PostDTO; signedIn: boolean }) {
  const [poll, setPoll] = useState(post.poll!);
  const [mine, setMine] = useState<number | null>(post.my_vote);
  const total = Object.values(poll.votes).reduce((a, b) => a + b, 0);
  async function vote(i: number) {
    if (!signedIn) return toast.info("Ovoz berish uchun kiring.");
    const res = await apiFetch(`/api/posts/${post.id}/poll-vote`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ option_idx: i }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(data.error?.message_uz ?? "Ovoz berilmadi");
    setPoll(data.poll);
    setMine(i);
  }
  return (
    <div className={cn("mt-3 grid gap-2", poll.options.length > 2 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2")} role="group" aria-label="So'rovnoma" data-testid="poll">
      {poll.options.map((o, i) => {
        const n = poll.votes[i] ?? 0;
        const pct = total ? Math.round((n / total) * 100) : 0;
        return (
          <button key={i} type="button" onClick={() => vote(i)} aria-pressed={mine === i} className={cn("pressable overflow-hidden rounded-[12px] border-2 bg-canvas text-left", mine === i ? "border-primary" : "border-transparent")}>
            {post.poll_images[i] && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={post.poll_images[i]!} alt={`Variant ${o.label}`} className="aspect-square w-full object-cover" />
            )}
            <span className="flex items-center justify-between bg-surface px-2 py-1.5 text-footnote">
              <span className="font-semibold">{o.label}</span>
              <span data-testid="poll-pct">{mine != null ? `${pct}%` : "Ovoz berish"}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Spec §8 PostCard: post / seeking partner / WIP poll / news; like, one-level comments, share, write. */
export function PostCard({ post, meId }: { post: PostDTO; meId: string | null }) {
  const router = useRouter();
  const [liked, setLiked] = useState(post.liked);
  const [likes, setLikes] = useState(post.like_count);
  const [comments, setComments] = useState<{ id: string; body_uz: string; author: { full_name: string; handle: string } | null }[] | null>(null);
  const [count, setCount] = useState(post.comment_count);
  const [draft, setDraft] = useState("");

  async function like() {
    if (!meId) return toast.info("Yoqtirish uchun kiring.");
    setLiked(!liked);
    setLikes((n) => n + (liked ? -1 : 1));
    const res = await apiFetch(`/api/posts/${post.id}/like`, { method: "POST" });
    if (res.ok) {
      const d = await res.json();
      setLiked(d.liked);
      setLikes(d.count);
    }
  }
  async function openComments() {
    if (comments) return setComments(null);
    const res = await apiFetch(`/api/posts/${post.id}/comments`);
    setComments(res.ok ? (await res.json()).comments : []);
  }
  async function comment(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    const res = await apiFetch(`/api/posts/${post.id}/comments`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ body_uz: draft }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(d.error?.message_uz ?? "Izoh qo'shilmadi");
    setComments((c) => [...(c ?? []), d.comment]);
    setCount((n) => n + 1);
    setDraft("");
  }
  async function write() {
    if (!meId) return router.push("/kirish?next=/hamjamiyat");
    const res = await apiFetch("/api/conversations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ kind: "direct", to_profile_id: post.author!.id }) });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) return toast.error(d.error?.message_uz ?? "Suhbat ochilmadi");
    router.push(`/xabarlar/${d.conversation.id}`);
  }

  return (
    <article className="rounded-card bg-surface p-5 shadow-card" data-testid="post">
      <header className="flex items-center gap-3">
        {post.kind === "news" ? (
          <span className="inline-flex size-10 items-center justify-center rounded-full bg-ink text-white" aria-hidden>
            <Newspaper className="size-5" strokeWidth={1.75} />
          </span>
        ) : (
          post.author && <Avatar name={post.author.full_name} src={post.author.avatar_url} size={40} />
        )}
        <div className="min-w-0 flex-1">
          {post.kind === "news" ? (
            <p className="text-subhead font-semibold">Moda yangiliklari</p>
          ) : (
            post.author && (
              <Link href={`/d/${post.author.handle}`} className="text-subhead font-semibold hover:underline">
                {post.author.full_name}
              </Link>
            )
          )}
          <p className="text-footnote text-muted">
            {post.author?.city ? `${post.author.city} · ` : ""}
            {formatDate(post.created_at)}
          </p>
        </div>
        {post.kind === "seeking_partner" && (
          <span className="inline-flex h-6 items-center gap-1 rounded-full bg-success-soft px-2.5 text-footnote font-medium text-success-text">
            <Users className="size-3.5" strokeWidth={1.75} aria-hidden /> Hamkor izlayapti
          </span>
        )}
        {post.kind === "wip_poll" && <span className="inline-flex h-6 items-center rounded-full bg-black/[0.06] px-2.5 text-footnote font-medium">Jarayondagi ish</span>}
      </header>
      {post.body_uz && <p className="mt-3 whitespace-pre-line text-body">{post.body_uz}</p>}
      {post.images.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          {post.images.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className="aspect-[4/3] w-full rounded-[12px] bg-canvas object-cover" />
          ))}
        </div>
      )}
      {post.works.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {post.works.map((w) => (
            <Link key={w.id} href={`/w/${w.slug}`} className="overflow-hidden rounded-[12px] bg-canvas" aria-label={w.title}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full object-cover" />
            </Link>
          ))}
        </div>
      )}
      {post.poll && <PollPost post={post} signedIn={!!meId} />}
      <footer className="mt-3 flex flex-wrap items-center gap-1 border-t border-separator/70 pt-2">
        <button type="button" onClick={like} aria-pressed={liked} aria-label={liked ? "Yoqtirishni bekor qilish" : "Yoqtirish"} className="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote hover:bg-black/[0.04]">
          <motion.span key={likes} initial={{ scale: 0.97 }} animate={{ scale: 1 }} className="inline-flex items-center gap-1.5">
            <Heart className={cn("size-4", liked && "fill-danger text-danger")} strokeWidth={1.75} aria-hidden /> {likes}
          </motion.span>
        </button>
        <button type="button" onClick={openComments} aria-expanded={!!comments} className="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote hover:bg-black/[0.04]">
          <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> {count} izoh
        </button>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard?.writeText(siteUrl(`/hamjamiyat#post-${post.id}`)).catch(() => undefined);
            toast.success("Havola nusxalandi");
          }}
          className="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote hover:bg-black/[0.04]"
        >
          <Link2 className="size-4" strokeWidth={1.75} aria-hidden /> Ulashish
        </button>
        {post.author && post.author.id !== meId && post.kind !== "news" && (
          <Button size="sm" variant={post.kind === "seeking_partner" ? "primary" : "secondary"} className="ml-auto" onClick={write}>
            <Send className="size-3.5" strokeWidth={1.75} aria-hidden /> Yozish
          </Button>
        )}
      </footer>
      {comments && (
        <div className="mt-2 space-y-2" data-testid="comments">
          {comments.map((c) => (
            <p key={c.id} className="rounded-[12px] bg-bg px-3 py-2 text-subhead">
              <span className="font-semibold">{c.author?.full_name}: </span>
              {c.body_uz}
            </p>
          ))}
          {meId && (
            <form onSubmit={comment} className="flex gap-2">
              <input aria-label="Izoh yozish" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Izoh yozing…" className="h-9 flex-1 rounded-input border border-border-input/50 bg-surface px-3 text-subhead focus:border-primary focus:outline-none" />
              <Button type="submit" size="sm" disabled={!draft.trim()}>
                Yuborish
              </Button>
            </form>
          )}
        </div>
      )}
    </article>
  );
}
