import { z } from "zod";
import { handle, parseJson, requireProfile } from "@/lib/api";
import { pollFromVariants } from "@/lib/community";

/** POST — Studio Variants tab "Hamjamiyatdan so'rash" → poll post (spec §4.5a). */
export const POST = handle(async (req: Request) => {
  const me = await requireProfile();
  const { work_id, version_ids, question } = await parseJson(
    req,
    z.object({ work_id: z.string().uuid(), version_ids: z.array(z.string().uuid()).min(2).max(4), question: z.string().trim().max(200).default("Qaysi biri yaxshiroq?") }),
  );
  const post = await pollFromVariants(me, work_id, version_ids, question || "Qaysi biri yaxshiroq?");
  return Response.json({ post_id: post.id, url: "/hamjamiyat?filter=wip" }, { status: 201 });
});
