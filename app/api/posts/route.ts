import { z } from "zod";
import { ApiError, handle, parseJson, requireProfile } from "@/lib/api";
import { feed, type FeedFilter, hydratePosts } from "@/lib/community";
import { getRepo } from "@/lib/data";
import { getCurrentProfile } from "@/lib/data/session";

/** GET /api/posts?filter=all|following|seeking|wip — feed (spec §4.5a). */
export const GET = handle(async (req: Request) => {
  const f = new URL(req.url).searchParams.get("filter") as FeedFilter | null;
  const viewer = await getCurrentProfile().catch(() => null);
  return Response.json({ posts: await feed(viewer, f && ["all", "following", "seeking", "wip"].includes(f) ? f : "all") });
});

const Input = z.object({
  kind: z.enum(["post", "seeking_partner"]),
  body_uz: z.string().trim().min(1).max(2000),
  work_ids: z.array(z.string().uuid()).max(4).default([]),
});

/** POST /api/posts — text + up to 4 own published works; "news" is seed/admin only. */
export const POST = handle(async (req: Request) => {
  const me = await requireProfile();
  const input = await parseJson(req, Input);
  const repo = getRepo();
  const works = await Promise.all(input.work_ids.map((id) => repo.getWork(id)));
  if (works.some((w) => !w || w.owner_id !== me.id || w.status !== "published")) throw new ApiError("validation", "Faqat o'zingizning nashr qilingan ishlaringizni biriktiring.");
  const post = await repo.createPost({ author_id: me.id, kind: input.kind, body_uz: input.body_uz, image_paths: [], work_ids: input.work_ids, poll: null });
  const [dto] = await hydratePosts(me, [post]);
  return Response.json({ post: dto }, { status: 201 });
});
