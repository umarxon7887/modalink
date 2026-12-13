import { getRepo } from "@/lib/data";
import { verifyFileSig } from "@/lib/data/local-session";
import { getSessionUser } from "@/lib/data/session";

/**
 * Local-store file server (Supabase mode uses signed Storage URLs instead).
 * Paths are {owner}/{work}/{file}; draft files are served to the owner only — by session, or by the
 * signature the API put on the URL (?exp=&sig=, see fileUrls) for cross-origin <img> tags.
 */
export async function GET(req: Request, ctx: RouteContext<"/api/files/[...path]">) {
  const repo = getRepo();
  if (repo.kind !== "local") return new Response("Not found", { status: 404 });
  const parts = (await ctx.params).path.map(decodeURIComponent);
  if (parts.length !== 3 && !(parts[0] === "public" && parts.length >= 2)) return new Response("Not found", { status: 404 });
  if (parts[0] !== "public") {
    const work = await repo.getWork(parts[1]);
    if (!work || work.owner_id !== parts[0]) return new Response("Not found", { status: 404 });
    const u = new URL(req.url);
    if (work.status !== "published" && !verifyFileSig(parts.join("/"), u.searchParams.get("exp"), u.searchParams.get("sig"))) {
      const user = await getSessionUser();
      if (!user || (user.id !== work.owner_id && !(work.collaborators ?? []).includes(user.id))) return new Response("Not found", { status: 404 });
    }
  }
  const file = await repo.readFile(parts.join("/"));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: { "Content-Type": file.contentType, "Cache-Control": "private, no-cache", "X-Content-Type-Options": "nosniff" },
  });
}
