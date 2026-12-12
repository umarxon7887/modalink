import "server-only";
import { randomUUID } from "node:crypto";
import { suggestCollaborators } from "@/lib/ai/claude";
import { MODELS } from "@/lib/ai/config";
import { demoSuggestCollaborators } from "@/lib/ai/demo";
import { runAiJob } from "@/lib/ai/run";
import { ApiError } from "@/lib/api-error";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import type { Post, Profile, WorkCardDTO } from "@/lib/data/types";
import { TtlCache } from "@/lib/rate-limit";

export type FeedFilter = "all" | "following" | "seeking" | "wip";

export interface PostDTO extends Omit<Post, "image_paths"> {
  author: Pick<Profile, "id" | "handle" | "full_name" | "avatar_url" | "city"> | null;
  images: string[];
  works: WorkCardDTO[];
  poll_images: (string | null)[];
  liked: boolean;
  my_vote: number | null;
}

export async function hydratePosts(viewer: Profile | null, posts: Post[]): Promise<PostDTO[]> {
  const repo = getRepo();
  const authors = new Map((await repo.listProfiles([...new Set(posts.map((p) => p.author_id).filter((x): x is string => !!x))])).map((a) => [a.id, a]));
  const workIds = [...new Set(posts.flatMap((p) => p.work_ids))];
  const works = await toWorkCards((await Promise.all(workIds.map((id) => repo.getWork(id)))).filter((w): w is NonNullable<typeof w> => !!w && w.status === "published"));
  const wmap = new Map(works.map((w) => [w.id, w]));
  const paths = posts.flatMap((p) => [...p.image_paths, ...(p.poll?.options.map((o) => o.image_path).filter((x): x is string => !!x) ?? [])]);
  const urls = await repo.fileUrls(paths);
  const ids = posts.map((p) => p.id);
  const [liked, votes] = viewer ? await Promise.all([repo.likedPostIds(viewer.id, ids), repo.myPollVotes(viewer.id, ids)]) : [new Set<string>(), new Map<string, number>()];
  return posts.map(({ image_paths, ...p }) => {
    const a = p.author_id ? authors.get(p.author_id) : null;
    return {
      ...p,
      author: a ? { id: a.id, handle: a.handle, full_name: a.full_name, avatar_url: a.avatar_url, city: a.city } : null,
      images: image_paths.map((x) => urls[x]).filter(Boolean),
      works: p.work_ids.map((id) => wmap.get(id)).filter((w): w is WorkCardDTO => !!w),
      poll_images: p.poll?.options.map((o) => (o.image_path ? (urls[o.image_path] ?? null) : null)) ?? [],
      liked: liked.has(p.id),
      my_vote: votes.get(p.id) ?? null,
    };
  });
}

export async function feed(viewer: Profile | null, filter: FeedFilter): Promise<PostDTO[]> {
  const repo = getRepo();
  let posts: Post[];
  if (filter === "following") {
    if (!viewer) return [];
    const ids = (await repo.listFollows({ followerId: viewer.id })).map((f) => f.target_profile_id).filter((x): x is string => !!x);
    posts = await repo.listPosts({ authorIds: ids, limit: 50 });
  } else posts = await repo.listPosts({ kinds: filter === "seeking" ? ["seeking_partner"] : filter === "wip" ? ["wip_poll"] : undefined, limit: 50 });
  return hydratePosts(viewer, posts);
}

/** Studio "Hamjamiyatdan so'rash": 2–4 variants of a work become a poll post (images copied to a public path). */
export async function pollFromVariants(viewer: Profile, workId: string, versionIds: string[], question: string): Promise<Post> {
  const repo = getRepo();
  const work = await repo.getWork(workId);
  if (!work || (work.owner_id !== viewer.id && !(work.collaborators ?? []).includes(viewer.id))) throw new ApiError("forbidden", "Bu ish sizga tegishli emas.");
  if (versionIds.length < 2 || versionIds.length > 4) throw new ApiError("validation", "2–4 ta variant tanlang.");
  const versions = await repo.listVersionsByIds(versionIds);
  if (versions.length !== versionIds.length || versions.some((v) => v.work_id !== workId)) throw new ApiError("validation", "Variantlar bu ishga tegishli emas.");
  const postId = randomUUID();
  const options = [];
  for (const [i, vid] of versionIds.entries()) {
    const v = versions.find((x) => x.id === vid)!;
    const file = await repo.readFile(v.image_path);
    if (!file) throw new ApiError("not_found", "Rasm topilmadi.");
    const path = `public/posts/${postId}/${i}.png`;
    await repo.putFile(path, file.bytes, "image/png");
    options.push({ version_id: vid, label: String.fromCharCode(65 + i), image_path: path });
  }
  return repo.createPost({ author_id: viewer.id, kind: "wip_poll", body_uz: question, image_paths: [], work_ids: [], poll: { options, votes: {} } });
}

const suggestCache = new TtlCache<{ id: string; why_uz: string }[]>(10 * 60_000);

/** Right column "AI hamkor tavsiyasi" (spec §4.5a): 2 complementary designers. */
export async function collaboratorSuggestions(viewer: Profile) {
  const repo = getRepo();
  let items = suggestCache.get(viewer.id);
  if (!items) {
    const designers = (await repo.listDesigners(60)).filter((d) => d.id !== viewer.id && d.style_summary?.styles.length);
    const top = (p: Profile) => p.style_summary?.styles[0]?.name?.toLowerCase() ?? null;
    try {
      items = (
        await runAiJob({ profile: viewer, work: null, task: "collaborators", cost: 0 }, async (demo) =>
          demo
            ? { value: await demoSuggestCollaborators({ top: top(viewer) }, designers.map((d) => ({ id: d.id, top: top(d) }))), model: "demo" }
            : {
                value: await suggestCollaborators(
                  { style_summary: viewer.style_summary, city: viewer.city },
                  designers.slice(0, 20).map((d) => ({ id: d.id, city: d.city, style_summary: d.style_summary })),
                ),
                model: MODELS.claude,
              },
        )
      ).value.slice(0, 2);
    } catch {
      items = [];
    }
    suggestCache.set(viewer.id, items);
  }
  const profiles = new Map((await repo.listProfiles(items.map((i) => i.id))).map((p) => [p.id, p]));
  return items.filter((i) => profiles.has(i.id)).map((i) => ({ ...i, profile: profiles.get(i.id)! }));
}

export async function roomsOverview(viewer: Profile | null) {
  const repo = getRepo();
  const rooms = await repo.listRooms();
  const unread = viewer ? await repo.unreadCounts(viewer.id) : new Map<string, number>();
  const members = await Promise.all(rooms.map((r) => repo.listConversationMembers(r.id)));
  return rooms
    .map((r, i) => ({ id: r.id, slug: r.slug!, title: r.title_uz ?? r.slug!, members: members[i].length, joined: !!viewer && members[i].some((m) => m.user_id === viewer.id), unread: unread.get(r.id) ?? 0, last_message_at: r.last_message_at }))
    .sort((a, b) => (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""));
}
