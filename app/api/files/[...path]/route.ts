import { getRepo } from "@/lib/data";

/** Local-store file server (Supabase mode uses signed Storage URLs instead). */
export async function GET(_req: Request, ctx: RouteContext<"/api/files/[...path]">) {
  const repo = getRepo();
  if (repo.kind !== "local") return new Response("Not found", { status: 404 });
  const { path } = await ctx.params;
  const file = await repo.readFile(path.map(decodeURIComponent).join("/"));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: { "Content-Type": file.contentType, "Cache-Control": "private, max-age=31536000, immutable" },
  });
}
