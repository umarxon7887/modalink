import "server-only";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import type { Message } from "@/lib/data/types";

/** Messages with sender names and attached work cards. */
export async function hydrateMessages(messages: Message[]) {
  const repo = getRepo();
  const senders = new Map((await repo.listProfiles([...new Set(messages.map((m) => m.sender_id).filter((x): x is string => !!x))])).map((p) => [p.id, p]));
  const ids = [...new Set(messages.flatMap((m) => m.work_ids ?? []))];
  const works = await toWorkCards((await Promise.all(ids.map((id) => repo.getWork(id)))).filter((w): w is NonNullable<typeof w> => !!w && w.status === "published"));
  const wmap = new Map(works.map((w) => [w.id, { id: w.id, slug: w.slug, title: w.title, cover_url: w.cover_url }]));
  const mixPath = (m: Message) => (m.kind === "ai" ? ((m.payload?.mix as { image_path?: string } | undefined)?.image_path ?? null) : null);
  const mixUrls = await repo.fileUrls(messages.map(mixPath).filter((x): x is string => !!x));
  return messages.map((m) => {
    const s = m.sender_id ? senders.get(m.sender_id) : null;
    const mp = mixPath(m);
    return {
      ...m,
      sender: s ? { id: s.id, full_name: s.full_name, avatar_url: s.avatar_url, handle: s.handle } : null,
      works: (m.work_ids ?? []).map((id) => wmap.get(id)).filter(Boolean),
      mix_url: mp ? (mixUrls[mp] ?? null) : null,
    };
  });
}

