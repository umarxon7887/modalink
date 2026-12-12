// Supabase Edge Function: English text → gte-small embedding (384 dims). Spec §4, §7.
// Deploy: supabase functions deploy embed
// deno-lint-ignore-file
const session = new Supabase.ai.Session("gte-small");

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const { input } = await req.json().catch(() => ({ input: "" }));
  if (typeof input !== "string" || !input.trim()) {
    return Response.json({ error: "input required" }, { status: 400 });
  }
  const embedding = await session.run(input.slice(0, 2000), { mean_pool: true, normalize: true });
  return Response.json({ embedding });
});
