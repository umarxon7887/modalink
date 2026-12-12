import { Hash, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Composer, MeetButton } from "@/components/community/composer";
import { PostCard } from "@/components/community/post-card";
import { Avatar, Card } from "@/components/ui/misc";
import { collaboratorSuggestions, feed, type FeedFilter, hydratePosts, roomsOverview } from "@/lib/community";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { getCurrentProfile } from "@/lib/data/session";
import { withOrgs } from "@/lib/offers";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Hamjamiyat" };

const FILTERS: { key: FeedFilter; label: string }[] = [
  { key: "all", label: "Hammasi" },
  { key: "following", label: "Kuzatayotganlarim" },
  { key: "seeking", label: "Hamkor izlayapti" },
  { key: "wip", label: "Jarayondagi ishlar" },
];

/** Spec §4.5a "Hamjamiyat — lenta". */
export default async function FeedPage({ searchParams }: PageProps<"/hamjamiyat">) {
  const sp = await searchParams;
  const viewer = await getCurrentProfile().catch(() => null);
  const repo = getRepo();
  const news = sp.filter === "news";
  const filter = (FILTERS.find((f) => f.key === sp.filter)?.key ?? "all") as FeedFilter;
  const posts = news ? await hydratePosts(viewer, await repo.listPosts({ kinds: ["news"], limit: 30 })) : await feed(viewer, filter);
  const [rooms, contests, suggestions, myWorks] = await Promise.all([
    roomsOverview(viewer),
    withOrgs(await repo.listOffers({ type: "contest", status: ["open"] })),
    viewer?.role === "designer" ? collaboratorSuggestions(viewer) : Promise.resolve([]),
    viewer?.role === "designer" ? repo.listWorksByOwner(viewer.id, { publishedOnly: true }).then(toWorkCards) : Promise.resolve([]),
  ]);
  const contest = contests[0];

  return (
    <div className="grid items-start gap-6 xl:grid-cols-[1fr_320px]">
      <section aria-labelledby="feed-h" className="space-y-4">
        <h1 id="feed-h" className="text-title">{news ? "Moda yangiliklari" : "Lenta"}</h1>
        {!news && (
          <nav aria-label="Lenta filtri" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <Link
                key={f.key}
                href={f.key === "all" ? "/hamjamiyat" : `/hamjamiyat?filter=${f.key}`}
                aria-current={filter === f.key ? "page" : undefined}
                className={cn("inline-flex h-8 items-center rounded-full border px-3 text-footnote font-medium", filter === f.key ? "border-ink bg-ink text-white" : "border-separator bg-surface hover:bg-bg")}
              >
                {f.label}
              </Link>
            ))}
          </nav>
        )}
        {viewer && !news && <Composer works={myWorks.map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url }))} />}
        {posts.length ? (
          posts.map((p) => (
            <div key={p.id} id={`post-${p.id}`}>
              <PostCard post={JSON.parse(JSON.stringify(p))} meId={viewer?.id ?? null} />
            </div>
          ))
        ) : (
          <Card className="p-10 text-center text-subhead text-muted">Bu yerda hali post yo&apos;q.</Card>
        )}
      </section>

      <aside className="flex flex-col gap-4">
        {suggestions.length > 0 && (
          <Card className="border border-ai/40 p-5" data-testid="collab-suggestions">
            <h2 className="flex items-center gap-1.5 text-headline text-ai">
              <Sparkles className="size-4" strokeWidth={1.75} aria-hidden /> AI hamkor tavsiyasi
            </h2>
            <ul className="mt-3 space-y-3">
              {suggestions.map((s) => (
                <li key={s.id} className="flex items-start gap-3">
                  <Avatar name={s.profile.full_name} src={s.profile.avatar_url} size={36} />
                  <div className="min-w-0 flex-1">
                    <Link href={`/d/${s.profile.handle}`} className="text-subhead font-semibold hover:underline">
                      {s.profile.full_name}
                    </Link>
                    <p className="text-footnote">{s.why_uz}</p>
                  </div>
                  <MeetButton profileId={s.id} name={s.profile.full_name} />
                </li>
              ))}
            </ul>
          </Card>
        )}
        <Card className="p-5">
          <h2 className="text-headline">Eng faol g&apos;oya xonalari</h2>
          <ul className="mt-2 space-y-1">
            {rooms.slice(0, 4).map((r) => (
              <li key={r.id}>
                <Link href={`/hamjamiyat/xonalar/${r.slug}`} className="flex items-center gap-2 rounded-[8px] px-2 py-1.5 text-subhead hover:bg-black/[0.04]">
                  <Hash className="size-4 text-muted" strokeWidth={1.75} aria-hidden />
                  <span className="flex-1 truncate">{r.slug}</span>
                  <span className="text-footnote text-muted">{r.members} a&apos;zo</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        {contest && (
          <Link href={`/hamjamiyat/tanlovlar/${contest.id}`} className="block rounded-card bg-ink p-5 text-white shadow-card" data-testid="contest-banner">
            <p className="text-footnote text-white/85">Faol tanlov · {contest.org?.name}</p>
            <p className="mt-1 text-headline">{contest.title_uz}</p>
            {contest.prize_uz && <p className="mt-1 text-footnote text-white/85">Sovrin: {contest.prize_uz}</p>}
          </Link>
        )}
      </aside>
    </div>
  );
}
