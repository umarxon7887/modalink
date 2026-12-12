/**
 * Seeds 8 fictional designers and 24 published works (spec §6) so Katalog is never empty.
 * Local store by default; Supabase when NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set
 * (creates confirmed auth users with @seed.modalink.local emails, no passwords).
 * Run: npm run seed           (idempotent: existing seed handles are skipped)
 */
import { randomUUID } from "node:crypto";
import { analyzeLook } from "../lib/demo-art/analyze.ts";
import { lookPng } from "../lib/demo-art/render.ts";
import { SEED_DESIGNERS, SEED_WORKS } from "../lib/demo-art/seed-data.ts";
import { getRepo } from "../lib/data/index.ts";
import { localUserId } from "../lib/data/local-id.ts";
import { embedText } from "../lib/ai/embed.ts";
import { embeddingText } from "../lib/search.ts";
import { makeSlug } from "../lib/slug.ts";
import { computeStyleSummary } from "../lib/style-summary.ts";
import { supabaseEnabled } from "../lib/supabase/env.ts";
import { adminClient } from "../lib/supabase/server.ts";

const repo = getRepo();
console.log(`Seeding into the ${repo.kind} store…`);

async function userIdFor(handle: string): Promise<string> {
  const email = `${handle}@seed.modalink.local`;
  if (!supabaseEnabled()) return localUserId(email);
  const sb = adminClient();
  const { data, error } = await sb.auth.admin.createUser({ email, email_confirm: true });
  if (data.user) return data.user.id;
  // already exists → find it
  const list = await sb.auth.admin.listUsers({ perPage: 1000 });
  const found = list.data.users.find((u) => u.email === email);
  if (!found) throw error ?? new Error("cannot create seed user " + email);
  return found.id;
}

let created = 0;
for (const [di, d] of SEED_DESIGNERS.entries()) {
  if (await repo.getProfileByHandle(d.handle)) {
    console.log(`skip ${d.handle} (exists)`);
    continue;
  }
  const id = await userIdFor(d.handle);
  await repo.insertProfile({
    id, handle: d.handle, full_name: d.full_name, city: d.city, school: d.school, grad_year: d.grad_year,
    open_to: d.open_to, specialties: d.specialties, contact_url: `https://t.me/${d.handle.replace("-", "_")}`,
  });
  const mine = SEED_WORKS.filter((w) => w.designer === di);
  const analyses = [];
  for (const sw of mine) {
    const a = analyzeLook(sw.look, sw.meta);
    analyses.push(a);
    const work = await repo.createWork(id, a.title_uz);
    const sketchId = randomUUID();
    const renderId = randomUUID();
    const sketchPath = `${id}/${work.id}/${sketchId}.png`;
    const renderPath = `${id}/${work.id}/${renderId}.png`;
    await repo.putFile(sketchPath, await lookPng(sw.look, "sketch", 768), "image/png");
    await repo.putFile(renderPath, await lookPng(sw.look, "render", 1024), "image/png");
    await repo.createVersion({ id: sketchId, work_id: work.id, parent_id: null, kind: "sketch", image_path: sketchPath, prompt_uz: null, prompt_en: null, params: { look: sw.look }, model: null });
    await repo.createVersion({ id: renderId, work_id: work.id, parent_id: sketchId, kind: "render", image_path: renderPath, prompt_uz: a.description_uz, prompt_en: null, params: { look: sw.look }, model: "seed" });
    const publishedAt = new Date(Date.now() - sw.daysAgo * 86400_000).toISOString();
    await repo.updateWork(work.id, {
      slug: makeSlug(a.title_uz), title: a.title_uz, description: a.description_uz, garment_type: a.tags.garment_type,
      status: "published", visibility: "public", cover_version_id: renderId, current_version_id: renderId,
      story_version_ids: [sketchId, renderId], tags: a.tags, tags_uz: a.tags_uz, advice: a.advice_uz,
      embedding: await embedText(embeddingText(a.tags)), published_at: publishedAt, likes_count: Math.floor(Math.random() * 40),
    });
    created++;
  }
  await repo.updateProfile(id, { style_summary: computeStyleSummary(analyses) });
  console.log(`+ ${d.handle} (${mine.length} works)`);
}
console.log(`done: ${created} works created`);
await import("./seed-platform.mts");
