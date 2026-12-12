import "server-only";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import type { Profile, WorkCardDTO } from "@/lib/data/types";

export interface Curated {
  designerOfWeek: { profile: Profile; works: WorkCardDTO[]; saves: number; views: number } | null;
  newGraduates: (Pick<Profile, "id" | "handle" | "full_name" | "avatar_url" | "city" | "school" | "grad_year" | "open_to"> & { cover: string | null })[];
}

/**
 * Spec §4.2 curated blocks (no AI): designer of the week = most saves + views in the last 7 days
 * (total likes as tie-break);
 * new graduates = designers who joined in the last 30 days.
 */
export async function curated(): Promise<Curated> {
  const repo = getRepo();
  const since7 = new Date(Date.now() - 7 * 86400_000).toISOString();
  const since30 = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [works, saves, views, designers] = await Promise.all([repo.listPublicWorks(500), repo.saveCountsSince(since7), repo.viewCountsSince(since7.slice(0, 10)), repo.listDesigners(200)]);
  const score = new Map<string, { saves: number; views: number; likes: number }>();
  for (const w of works) {
    const s = score.get(w.owner_id) ?? { saves: 0, views: 0, likes: 0 };
    s.saves += saves.get(w.id) ?? 0;
    s.views += views.get(w.id) ?? 0;
    s.likes += w.likes_count;
    score.set(w.owner_id, s);
  }
  const total = (s: { saves: number; views: number }) => s.saves + s.views;
  const best = [...score.entries()].sort((a, b) => total(b[1]) - total(a[1]) || b[1].likes - a[1].likes)[0];
  let designerOfWeek: Curated["designerOfWeek"] = null;
  if (best) {
    const profile = await repo.getProfile(best[0]);
    if (profile) {
      const own = works.filter((w) => w.owner_id === profile.id).sort((a, b) => b.likes_count - a.likes_count).slice(0, 3);
      designerOfWeek = { profile, works: await toWorkCards(own), saves: best[1].saves, views: best[1].views };
    }
  }
  const fresh = designers.filter((d) => d.created_at >= since30).slice(0, 6);
  const covers = await toWorkCards(fresh.map((d) => works.find((w) => w.owner_id === d.id)).filter((w): w is NonNullable<typeof w> => !!w));
  const coverBy = new Map(covers.map((c) => [c.owner_id, c.cover_url]));
  return {
    designerOfWeek,
    newGraduates: fresh.map((d) => ({ id: d.id, handle: d.handle, full_name: d.full_name, avatar_url: d.avatar_url, city: d.city, school: d.school, grad_year: d.grad_year, open_to: d.open_to, cover: coverBy.get(d.id) ?? null })),
  };
}
