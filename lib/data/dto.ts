import "server-only";
import { getRepo } from "./index";
import type { Profile, Version, VersionDTO, Work, WorkCardDTO, WorkDetailDTO } from "./types";

const ownerPick = (p: Profile) => ({
  handle: p.handle,
  full_name: p.full_name,
  city: p.city,
  avatar_url: p.avatar_url,
  verified: (p.badges ?? []).includes("verified"),
  ready: p.open_to.some((o) => o === "freelance" || o === "fulltime"),
});

/** Resolve cover images and owners for a list of works (one query each). */
export async function toWorkCards(works: Work[]): Promise<WorkCardDTO[]> {
  const repo = getRepo();
  const coverIds = works.map((w) => w.cover_version_id ?? w.current_version_id).filter((x): x is string => Boolean(x));
  const [versions, owners, views] = await Promise.all([
    repo.listVersionsByIds(coverIds),
    repo.listProfiles([...new Set(works.map((w) => w.owner_id))]),
    works.length ? repo.viewCountsSince("2000-01-01") : Promise.resolve(new Map<string, number>()),
  ]);
  const urls = await repo.fileUrls(versions.map((v) => v.image_path));
  const vmap = new Map(versions.map((v) => [v.id, v]));
  const omap = new Map(owners.map((p) => [p.id, p]));
  return works.map((w) => {
    const v = vmap.get(w.cover_version_id ?? "") ?? vmap.get(w.current_version_id ?? "");
    const o = omap.get(w.owner_id);
    const { embedding: _e, ...rest } = w;
    return { ...rest, cover_url: v ? (urls[v.image_path] ?? null) : null, owner: o ? ownerPick(o) : null, views: views.get(w.id) ?? 0 };
  });
}

export async function toVersionDTOs(versions: Version[]): Promise<VersionDTO[]> {
  const urls = await getRepo().fileUrls(versions.map((v) => v.image_path));
  return versions.map((v) => ({ ...v, image_url: urls[v.image_path] ?? "" }));
}

export async function toWorkDetail(work: Work): Promise<WorkDetailDTO> {
  const [card] = await toWorkCards([work]);
  const versions = await toVersionDTOs(await getRepo().listVersions(work.id));
  return { ...card, versions };
}
