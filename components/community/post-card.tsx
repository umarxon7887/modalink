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
import { Media } from "@/components/ui/ml";
import { cn, timeAgoUz } from "@/lib/utils";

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
  const textOnly = poll.options.every((_, i) => !post.poll_images[i]);
  if (textOnly)
    return (
      <div className="mt-3 space-y-2" role="group" aria-label="So'rovnoma" data-testid="poll">
        {poll.options.map((o, i) => {
          const n = poll.votes[i] ?? 0;
          const pct = total ? Math.round((n / total) * 100) : 0;
          return (
            <button key={i} type="button" onClick={() => vote(i)} aria-pressed={mine === i} className={cn("relative flex h-11 w-full items-center justify-between overflow-hidden rounded-[11px] border px-3.5 text-left text-[13.5px] transition-colors", mine === i ? "border-violet" : "border-line hover:border-line-2")}>
              {mine != null && <span className={cn("bar-grow absolute inset-y-0 left-0", mine === i ? "bg-violet-soft" : "bg-ivory")} style={{ width: `${pct}%` }} aria-hidden />}
              <span className={cn("relative", mine === i && "font-bold")}>{o.label}</span>
              <span className="relative font-bold" data-testid="poll-pct">{mine != null ? `${pct}%` : ""}</span>
            </button>
          );
        })}
        <p className="text-[12px] text-grey-1">{total} ovoz{mine == null ? " · ovoz bering, natija ko'rinadi" : ""}</p>
      </div>
    );
  return (
    <div className={cn("mt-3 grid gap-2", poll.options.length > 2 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-2")} role="group" aria-label="So'rovnoma" data-testid="poll">
      {poll.options.map((o, i) => {
        const n = poll.votes[i] ?? 0;
        const pct = total ? Math.round((n / total) * 100) : 0;
        return (
          <button key={i} type="button" onClick={() => vote(i)} aria-pressed={mine === i} className={cn("pressable overflow-hidden rounded-[12px] border-2 bg-ivory-2 text-left", mine === i ? "border-violet" : "border-transparent")}>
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
    <article className="ml-card p-5" data-testid="post">
      <header className="flex items-center gap-3">
        {post.kind === "news" ? (
          <span className="inline-flex size-11 items-center justify-center rounded-full bg-obsidian text-white" aria-hidden>
            <Newspaper className="size-5" strokeWidth={1.75} />
          </span>
        ) : (
          post.author && <Avatar name={post.author.full_name} src={post.author.avatar_url} size={44} />
        )}
        <div className="min-w-0 flex-1">
          {post.kind === "news" ? (
            <p className="text-subhead font-semibold">Moda yangiliklari</p>
          ) : (
            post.author && (
              <Link href={`/d/${post.author.handle}`} className="text-[14.5px] font-bold hover:underline">
                {post.author.full_name}
              </Link>
            )
          )}
          <p className="text-[12.5px] text-grey-1">
            {post.kind === "news" ? "ModaLink" : "Moda dizayneri"}
            {post.author?.city ? ` · ${post.author.city}` : ""} · {timeAgoUz(post.created_at)}
          </p>
        </div>
        {post.kind === "seeking_partner" && (
          <span className="inline-flex h-[26px] items-center gap-1 rounded-pill bg-sage-soft px-2.5 text-[12px] font-bold text-sage-2">
            <Users className="size-3.5" strokeWidth={1.75} aria-hidden /> Hamkor izlayapti
          </span>
        )}
        {post.kind === "wip_poll" && <span className="inline-flex h-[26px] items-center rounded-pill bg-violet-soft px-2.5 text-[12px] font-bold text-violet-2">So&apos;rovnoma</span>}
      </header>
      {post.body_uz && <p className="mt-3 whitespace-pre-line text-[14.5px] leading-relaxed">{post.body_uz}</p>}
      {post.images.length > 0 &&
        (post.images.length >= 3 ? (
          <div className="mt-3 grid h-[320px] grid-cols-[2fr_1fr] grid-rows-2 gap-2">
            <Media src={post.images[0]} alt="" className="zoom-img row-span-2 rounded-[14px]" />
            <Media src={post.images[1]} alt="" className="zoom-img rounded-[14px]" />
            <div className="relative overflow-hidden rounded-[14px]">
              <Media src={post.images[2]} alt="" className="absolute inset-0" />
              {post.images.length > 3 && <span className="serif absolute inset-0 grid place-items-center bg-black/35 text-[26px] text-white">+{post.images.length - 3}</span>}
            </div>
          </div>
        ) : (
          <div className="mt-3 grid grid-cols-2 gap-2">
            {post.images.map((src) => (
              <Media key={src} src={src} alt="" className="zoom-img aspect-[4/3] rounded-[14px]" />
            ))}
          </div>
        ))}
      {post.works.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {post.works.map((w) => (
            <Link key={w.id} href={`/w/${w.slug}`} className="zoom-img block overflow-hidden rounded-[14px]" aria-label={w.title}>
              <Media src={w.cover_url} alt="" className="aspect-[4/5]" sizes="200px" position="center 25%" />
            </Link>
          ))}
        </div>
      )}
      {post.poll && <PollPost post={post} signedIn={!!meId} />}
      <footer className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-2">
        <button type="button" onClick={like} aria-pressed={liked} aria-label={liked ? "Yoqtirishni bekor qilish" : "Yoqtirish"} className="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote hover:bg-ivory">
          <motion.span key={likes} initial={{ scale: 0.97 }} animate={{ scale: 1 }} className="inline-flex items-center gap-1.5">
            <Heart className={cn("size-4", liked ? "fill-terracotta text-terracotta" : "text-terracotta")} strokeWidth={1.75} aria-hidden /> <span className="text-terracotta-2">{likes}</span>
          </motion.span>
        </button>
        <button type="button" onClick={openComments} aria-expanded={!!comments} className="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote hover:bg-ivory">
          <MessageCircle className="size-4" strokeWidth={1.75} aria-hidden /> {count} izoh
        </button>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard?.writeText(siteUrl(`/hamjamiyat#post-${post.id}`)).catch(() => undefined);
            toast.success("Havola nusxalandi");
          }}
          className="pressable inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-footnote hover:bg-ivory"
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
            <p key={c.id} className="rounded-[12px] bg-ivory px-3.5 py-2.5 text-[13.5px]">
              <span className="font-semibold">{c.author?.full_name}: </span>
              {c.body_uz}
            </p>
          ))}
          {meId && (
            <form onSubmit={comment} className="flex gap-2">
              <input aria-label="Izoh yozish" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Izoh yozing…" className="h-10 flex-1 rounded-input border border-line bg-white px-3 text-[13.5px] focus:border-violet-line focus:outline-none" />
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
