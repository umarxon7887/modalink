import { Hash } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChatView } from "@/components/chat/chat-view";
import { AiMixer, JoinRoomButton, SharedProject } from "@/components/community/room-actions";
import { Card } from "@/components/ui/misc";
import { hydrateMessages } from "@/lib/chat-hydrate";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import { getCurrentProfile } from "@/lib/data/session";
import { supabaseEnabled } from "@/lib/supabase/env";

export async function generateMetadata({ params }: PageProps<"/hamjamiyat/xonalar/[slug]">): Promise<Metadata> {
  return { title: `# ${(await params).slug}` };
}

/** Spec §4.5b idea room: group chat (ChatView reused) + pinned moodboard, shared project, rules. */
export default async function RoomPage({ params }: PageProps<"/hamjamiyat/xonalar/[slug]">) {
  const { slug } = await params;
  const repo = getRepo();
  const room = await repo.getConversationBySlug(slug);
  if (!room || room.kind !== "room") notFound();
  const viewer = await getCurrentProfile().catch(() => null);
  const members = await repo.listConversationMembers(room.id);
  const joined = !!viewer && members.some((m) => m.user_id === viewer.id);
  const [messages, pinnedWorks, memberProfiles, myWorks] = await Promise.all([
    joined ? repo.listMessages(room.id, { limit: 50 }).then(hydrateMessages) : Promise.resolve([]),
    toWorkCards((await Promise.all((room.pinned?.work_ids ?? []).map((id) => repo.getWork(id)))).filter((w): w is NonNullable<typeof w> => !!w && w.status === "published")),
    repo.listProfiles(members.map((m) => m.user_id)),
    joined && viewer?.role === "designer" ? repo.listWorksByOwner(viewer.id, { publishedOnly: true }).then(toWorkCards) : Promise.resolve([]),
  ]);
  if (joined) await repo.markRead(room.id, viewer!.id);

  return (
    <div className="grid items-stretch gap-4 xl:grid-cols-[1fr_300px]">
      <section className="flex h-[calc(100dvh-140px)] min-h-[480px] flex-col overflow-hidden rounded-card bg-bg shadow-card" aria-labelledby="room-h">
        <header className="flex items-center gap-2 border-b border-separator bg-surface px-4 py-3">
          <Hash className="size-5 text-muted" strokeWidth={1.75} aria-hidden />
          <div className="min-w-0 flex-1">
            <h1 id="room-h" className="truncate text-headline">{slug}</h1>
            <p className="truncate text-footnote text-muted">{room.description_uz ?? room.title_uz}</p>
          </div>
          <span className="text-footnote text-muted">{members.length} a&apos;zo</span>
        </header>
        {joined ? (
          <ChatView conversationId={room.id} meId={viewer!.id} initial={JSON.parse(JSON.stringify(messages))} myWorks={myWorks.map((w) => ({ id: w.id, slug: w.slug, title: w.title, cover_url: w.cover_url }))} realtime={supabaseEnabled()} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <p className="text-subhead text-muted">Xona suhbatini o&apos;qish va yozish uchun qo&apos;shiling.</p>
            {viewer ? (
              <JoinRoomButton slug={slug} />
            ) : (
              <Link href={`/kirish?next=/hamjamiyat/xonalar/${slug}`} className="text-primary-text">
                Kirish
              </Link>
            )}
          </div>
        )}
      </section>
      <aside className="flex flex-col gap-4">
        <Card className="p-4">
          <h2 className="text-headline">Pin qilingan moodboard</h2>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {pinnedWorks.map((w) => (
              <Link key={w.id} href={`/w/${w.slug}`} aria-label={w.title} className="overflow-hidden rounded-[8px] bg-canvas">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={w.cover_url ?? ""} alt="" className="aspect-square w-full object-cover" />
              </Link>
            ))}
          </div>
          {(room.pinned?.palette ?? []).length > 0 && (
            <div className="mt-3 flex items-center gap-1.5">
              <span className="text-footnote text-ai">AI palitrasi:</span>
              {room.pinned!.palette!.map((h) => (
                <span key={h} title={h} className="size-5 rounded-full border border-black/10" style={{ background: h }} />
              ))}
            </div>
          )}
        </Card>
        {joined && (
          <Card className="p-4">
            <h2 className="text-headline">AI Mixer</h2>
            <p className="mb-3 mt-1 text-footnote text-muted">Ikki ishni aralashtiring: birinchisining silueti, ikkinchisining rangi va matosi. Natija suhbatda chiqadi.</p>
            <AiMixer
              slug={slug}
              works={[...pinnedWorks, ...myWorks.filter((w) => !pinnedWorks.some((p) => p.id === w.id))].slice(0, 9).map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url }))}
            />
          </Card>
        )}
        {joined && viewer?.role === "designer" && (
          <Card className="p-4">
            <h2 className="text-headline">Birgalikdagi loyiha</h2>
            <p className="mb-3 mt-1 text-footnote text-muted">Ikki dizayner uchun umumiy Studio ishi: hamkoringiz ko&apos;radi va o&apos;z versiyasini qo&apos;shadi.</p>
            <SharedProject slug={slug} members={memberProfiles.filter((p) => p.id !== viewer.id && p.role === "designer").map((p) => ({ id: p.id, full_name: p.full_name }))} />
          </Card>
        )}
        <Card className="flex-1 p-4">
          <h2 className="text-headline">Xona qoidalari</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-subhead">
            {(room.pinned?.rules_uz ?? ["Hurmat bilan yozing.", "Boshqalarning ishini ruxsatsiz ishlatmang.", "Reklama emas — fikr va ish ulashing."]).map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </Card>
      </aside>
    </div>
  );
}
