import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { rankWorks } from "@/lib/search";
import { adminClient } from "@/lib/supabase/server";
import type { NewVersion, Repo } from "./repo";
import type { Offer, Organization, OrgMember, OrgNews, Profile, Version, Work } from "./types";

/**
 * Supabase implementation. Uses the service role on the server; every route handler checks ownership
 * before calling a write (RLS stays on as a second line for any anon-key access).
 */
// No generated Database types for the MVP; rows are cast to lib/data/types.ts at the boundary.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type LooseClient = SupabaseClient<any, "public", any>;
const db = () => adminClient() as unknown as LooseClient;
const SIGNED_TTL = 60 * 60 * 24 * 7;

function check<T>(res: { data: T; error: { message: string; code?: string } | null }): T {
  if (res.error) {
    const err = new Error(res.error.message) as Error & { code?: string };
    err.code = res.error.code === "23505" ? "handle_taken" : res.error.code;
    throw err;
  }
  return res.data;
}

const stripEmbedding = (w: Work): Work => ({ ...w, embedding: undefined });
const WORK_COLS =
  "id,owner_id,slug,title,description,garment_type,status,visibility,cover_version_id,current_version_id,story_version_ids,tags,tags_uz,advice,likes_count,published_at,created_at,updated_at";

const OFFER_COLS =
  "id,org_id,created_by,type,status,title_uz,raw_request,brief,tags,tags_uz,budget_uzs,deadline,location_uz,prize_uz,banner_path,judge_weight,submissions_close_at,published_at,created_at";

export const supabaseRepo: Repo = {
  kind: "supabase",

  async getProfile(id) {
    return check(await db().from("profiles").select("*").eq("id", id).maybeSingle()) as Profile | null;
  },
  async getProfileByHandle(h) {
    return check(await db().from("profiles").select("*").eq("handle", h).maybeSingle()) as Profile | null;
  },
  async listProfiles(ids) {
    if (!ids.length) return [];
    return check(await db().from("profiles").select("*").in("id", ids)) as Profile[];
  },
  async insertProfile(p) {
    return check(await db().from("profiles").upsert(p).select("*").single()) as Profile;
  },
  async updateProfile(id, patch) {
    return check(await db().from("profiles").update(patch).eq("id", id).select("*").single()) as Profile;
  },

  async createWork(ownerId, title) {
    return check(await db().from("works").insert({ owner_id: ownerId, title: title || "Nomsiz ish" }).select(WORK_COLS).single()) as unknown as Work;
  },
  async getWork(id) {
    return check(await db().from("works").select(WORK_COLS).eq("id", id).maybeSingle()) as unknown as Work | null;
  },
  async getWorkBySlug(slug) {
    return check(await db().from("works").select(WORK_COLS).eq("slug", slug).maybeSingle()) as unknown as Work | null;
  },
  async listWorksByOwner(ownerId, opts = {}) {
    let q = db().from("works").select(WORK_COLS).eq("owner_id", ownerId);
    if (opts.publishedOnly) q = q.eq("status", "published");
    if (opts.publicOnly) q = q.eq("visibility", "public");
    return check(await q.order("updated_at", { ascending: false })) as unknown as Work[];
  },
  async listPublicWorks(limit = 200) {
    return check(
      await db().from("works").select(WORK_COLS).eq("status", "published").eq("visibility", "public").order("published_at", { ascending: false }).limit(limit),
    ) as unknown as Work[];
  },
  async updateWork(id, patch) {
    const { embedding, ...rest } = patch;
    const row: Record<string, unknown> = { ...rest };
    if (embedding !== undefined) row.embedding = embedding ? JSON.stringify(embedding) : null;
    return stripEmbedding(check(await db().from("works").update(row).eq("id", id).select(WORK_COLS).single()) as unknown as Work);
  },

  async createVersion(v: NewVersion) {
    return check(await db().from("versions").insert(v).select("*").single()) as Version;
  },
  async getVersion(id) {
    return check(await db().from("versions").select("*").eq("id", id).maybeSingle()) as Version | null;
  },
  async listVersions(workId) {
    return check(await db().from("versions").select("*").eq("work_id", workId).order("created_at")) as Version[];
  },
  async listVersionsByIds(ids) {
    if (!ids.length) return [];
    return check(await db().from("versions").select("*").in("id", ids)) as Version[];
  },
  async updateVersion(id, patch) {
    return check(await db().from("versions").update(patch).eq("id", id).select("*").single()) as Version;
  },

  async addSave(userId, workId) {
    check(await db().from("saves").upsert({ user_id: userId, work_id: workId }));
  },
  async removeSave(userId, workId) {
    check(await db().from("saves").delete().eq("user_id", userId).eq("work_id", workId));
  },
  async listSaves(userId) {
    return (check(await db().from("saves").select("work_id").eq("user_id", userId).order("created_at", { ascending: false })) as { work_id: string }[]).map(
      (r) => r.work_id,
    );
  },

  async logAiJob(job) {
    await db().from("ai_jobs").insert(job); // logging must never break a request
  },

  async putFile(path, bytes, contentType) {
    check(await db().storage.from("works").upload(path, bytes, { contentType, upsert: true }));
  },
  async readFile(path) {
    const { data, error } = await db().storage.from("works").download(path);
    if (error || !data) return null;
    return { bytes: Buffer.from(await data.arrayBuffer()), contentType: data.type || "image/png" };
  },
  async fileUrls(paths) {
    const unique = [...new Set(paths.filter(Boolean))];
    if (!unique.length) return {};
    const data = check(await db().storage.from("works").createSignedUrls(unique, SIGNED_TTL)) as { path: string | null; signedUrl: string }[];
    return Object.fromEntries(data.filter((d) => d.path).map((d) => [d.path as string, d.signedUrl]));
  },

  async createOrg(o) {
    return check(await db().from("organizations").insert(o).select("*").single()) as Organization;
  },
  async getOrg(id) {
    return check(await db().from("organizations").select("*").eq("id", id).maybeSingle()) as Organization | null;
  },
  async getOrgBySlug(slug) {
    return check(await db().from("organizations").select("*").eq("slug", slug).maybeSingle()) as Organization | null;
  },
  async listOrgs(ids) {
    let q = db().from("organizations").select("*");
    if (ids) {
      if (!ids.length) return [];
      q = q.in("id", ids);
    }
    return check(await q) as Organization[];
  },
  async updateOrg(id, patch) {
    return check(await db().from("organizations").update(patch).eq("id", id).select("*").single()) as Organization;
  },
  async addOrgMember(m) {
    check(await db().from("org_members").upsert(m));
  },
  async listOrgMembers(orgId) {
    return check(await db().from("org_members").select("*").eq("org_id", orgId)) as OrgMember[];
  },
  async listMemberships(userId) {
    return check(await db().from("org_members").select("*").eq("user_id", userId)) as OrgMember[];
  },
  async addOrgNews(orgId, body) {
    return check(await db().from("org_news").insert({ org_id: orgId, body_uz: body }).select("*").single()) as OrgNews;
  },
  async listOrgNews(orgId) {
    return check(await db().from("org_news").select("*").eq("org_id", orgId).order("published_on", { ascending: false })) as OrgNews[];
  },
  async countPlatform() {
    const [w, d, o] = await Promise.all([
      db().from("works").select("id", { count: "exact", head: true }).eq("status", "published").eq("visibility", "public"),
      db().from("profiles").select("id", { count: "exact", head: true }).eq("role", "designer"),
      db().from("organizations").select("id", { count: "exact", head: true }),
    ]);
    return { works: w.count ?? 0, designers: d.count ?? 0, orgs: o.count ?? 0 };
  },

  async createOffer(o) {
    const { embedding, ...rest } = o;
    return check(await db().from("offers").insert({ ...rest, embedding: embedding ? JSON.stringify(embedding) : null }).select(OFFER_COLS).single()) as unknown as Offer;
  },
  async getOffer(id) {
    return check(await db().from("offers").select(OFFER_COLS).eq("id", id).maybeSingle()) as unknown as Offer | null;
  },
  async updateOffer(id, patch) {
    const { embedding, ...rest } = patch;
    const row: Record<string, unknown> = { ...rest };
    if (embedding !== undefined) row.embedding = embedding ? JSON.stringify(embedding) : null;
    return check(await db().from("offers").update(row).eq("id", id).select(OFFER_COLS).single()) as unknown as Offer;
  },
  async listOffers(q) {
    let query = db().from("offers").select(OFFER_COLS);
    if (q.orgId) query = query.eq("org_id", q.orgId);
    if (q.status) query = query.in("status", q.status);
    if (q.type) query = query.eq("type", q.type);
    if (q.ids) {
      if (!q.ids.length) return [];
      query = query.in("id", q.ids);
    }
    return check(await query.order("created_at", { ascending: false })) as unknown as Offer[];
  },

  async searchWorks({ embedding, keywordsEn, filters, limit }) {
    if (embedding) {
      const hits = (check(await db().rpc("match_works", { query_embedding: JSON.stringify(embedding), filters, match_count: limit })) as unknown) as {
        id: string;
        similarity: number;
      }[];
      if (hits.length) {
        const rows = check(await db().from("works").select(WORK_COLS).in("id", hits.map((h) => h.id))) as unknown as Work[];
        const order = new Map(hits.map((h, i) => [h.id, i]));
        return rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
      }
    }
    // Fallback (spec §4 table): tags-only search over public works.
    const works = await this.listPublicWorks(500);
    const owners = await this.listProfiles([...new Set(works.map((w) => w.owner_id))]);
    const city = new Map(owners.map((p) => [p.id, p.city]));
    return rankWorks(works.map((w) => ({ ...w, city: city.get(w.owner_id) ?? null })), keywordsEn, filters, limit);
  },
};
