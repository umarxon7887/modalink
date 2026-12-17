import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { rankWorks, scoreWork } from "@/lib/search";
import { adminClient } from "@/lib/supabase/server";
import type { NewVersion, Repo } from "./repo";
import type { Application, Conversation, EventParticipant, EventSlot, FairEvent, Follow, JudgeScore, Post, PostComment, Vote, ConversationMember, Message, Notification, Offer, OfferMatch, Organization, OrgMember, OrgNews, Profile, Version, Work } from "./types";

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
const BASE_WORK_COLS =
  "id,owner_id,slug,title,description,garment_type,status,visibility,cover_version_id,current_version_id,story_version_ids,tags,tags_uz,advice,likes_count,published_at,created_at,updated_at";

/**
 * Migration 0008 (eskiz studio) adds works.studio_doc + works.last_mode. Until it is applied to a project the
 * app keeps working without them (probed once per process): reads skip the columns, writes drop the keys.
 */
let studioCols: Promise<boolean> | null = null;
const hasStudioCols = () =>
  (studioCols ??= Promise.resolve(db().from("works").select("studio_doc,last_mode").limit(1)).then((r) => {
    if (r.error) console.warn("[supabase] works.studio_doc/last_mode missing — apply supabase/migrations/0008_studio_doc.sql");
    return !r.error;
  }));
const workCols = async () => (await hasStudioCols() ? `${BASE_WORK_COLS},studio_doc,last_mode` : BASE_WORK_COLS);
const workRow = async <T extends Record<string, unknown>>(row: T): Promise<T> => {
  if (await hasStudioCols()) return row;
  const { studio_doc: _d, last_mode: _m, ...rest } = row;
  return rest as T;
};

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

  async createWork(ownerId, title, init = {}) {
    return check(await db().from("works").insert(await workRow({ owner_id: ownerId, title: title || "Nomsiz ish", ...init })).select(await workCols()).single()) as unknown as Work;
  },
  async getWork(id) {
    return check(await db().from("works").select(await workCols()).eq("id", id).maybeSingle()) as unknown as Work | null;
  },
  async getWorkBySlug(slug) {
    return check(await db().from("works").select(await workCols()).eq("slug", slug).maybeSingle()) as unknown as Work | null;
  },
  async listWorksByOwner(ownerId, opts = {}) {
    let q = db().from("works").select(await workCols()).eq("owner_id", ownerId);
    if (opts.publishedOnly) q = q.eq("status", "published");
    if (opts.publicOnly) q = q.eq("visibility", "public");
    return check(await q.order("updated_at", { ascending: false })) as unknown as Work[];
  },
  async listPublicWorks(limit = 200) {
    return check(
      await db().from("works").select(await workCols()).eq("status", "published").eq("visibility", "public").order("published_at", { ascending: false }).limit(limit),
    ) as unknown as Work[];
  },
  async updateWork(id, patch) {
    const { embedding, ...rest } = patch;
    const row: Record<string, unknown> = { ...rest };
    if (embedding !== undefined) row.embedding = embedding ? JSON.stringify(embedding) : null;
    return stripEmbedding(check(await db().from("works").update(await workRow(row)).eq("id", id).select(await workCols()).single()) as unknown as Work);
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

  async workSims({ embedding, keywordsEn, filters, limit }) {
    const f = { ...(filters.garment_type ? { garment_type: filters.garment_type } : {}), ...(filters.city ? { city: [filters.city] } : {}) };
    if (embedding) {
      const hits = (check(await db().rpc("match_works", { query_embedding: JSON.stringify(embedding), filters: f, match_count: limit })) as unknown) as {
        id: string;
        similarity: number;
      }[];
      if (hits.length) {
        const rows = check(await db().from("works").select("id,owner_id").in("id", hits.map((h) => h.id))) as { id: string; owner_id: string }[];
        const owner = new Map(rows.map((r) => [r.id, r.owner_id]));
        return hits.filter((h) => owner.has(h.id)).map((h) => ({ work_id: h.id, owner_id: owner.get(h.id)!, sim: Math.max(0, h.similarity) }));
      }
    }
    const works = await this.listPublicWorks(500);
    const owners = await this.listProfiles([...new Set(works.map((w) => w.owner_id))]);
    const prof = new Map(owners.map((p) => [p.id, p]));
    return works
      .filter((w) => prof.get(w.owner_id)?.role !== "business")
      .filter((w) => !filters.garment_type || (w.tags?.garment_type ?? "").toLowerCase().includes(filters.garment_type.toLowerCase()))
      .filter((w) => !filters.city || prof.get(w.owner_id)?.city === filters.city)
      .map((w) => ({ work_id: w.id, owner_id: w.owner_id, sim: scoreWork(w, keywordsEn) }))
      .filter((x) => x.sim > 0)
      .sort((a, b) => b.sim - a.sim)
      .slice(0, limit);
  },
  async replaceOfferMatches(offerId, rows) {
    check(await db().from("offer_matches").delete().eq("offer_id", offerId));
    if (rows.length) check(await db().from("offer_matches").insert(rows.map((r) => ({ ...r, offer_id: offerId }))));
  },
  async listOfferMatches(q) {
    let query = db().from("offer_matches").select("*");
    if (q.offerId) query = query.eq("offer_id", q.offerId);
    if (q.designerId) query = query.eq("designer_id", q.designerId);
    return check(await query.order("score", { ascending: false })) as OfferMatch[];
  },

  async addNotifications(rows) {
    if (rows.length) check(await db().from("notifications").insert(rows));
  },
  async listNotifications(userId, limit = 30) {
    return check(await db().from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false }).limit(limit)) as Notification[];
  },
  async markNotificationsRead(userId, ids) {
    let q = db().from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", userId).is("read_at", null);
    if (ids) q = q.in("id", ids);
    check(await q);
  },

  async saveCountsSince(since) {
    const rows = check(await db().from("saves").select("work_id").gte("created_at", since).limit(5000)) as { work_id: string }[];
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.work_id, (m.get(r.work_id) ?? 0) + 1);
    return m;
  },
  async recordView(workId, viewerKey, day) {
    const { error } = await db().from("work_views").insert({ work_id: workId, viewer_key: viewerKey, day });
    if (error?.code === "23505") return false;
    if (error) throw new Error(error.message);
    return true;
  },
  async viewCountsSince(since) {
    const rows = check(await db().from("work_views").select("work_id").gte("day", since).limit(20000)) as { work_id: string }[];
    const m = new Map<string, number>();
    for (const r of rows) m.set(r.work_id, (m.get(r.work_id) ?? 0) + 1);
    return m;
  },
  async listDesigners(limit = 200) {
    return check(await db().from("profiles").select("*").eq("role", "designer").order("created_at", { ascending: false }).limit(limit)) as Profile[];
  },

  async createApplication(a) {
    try {
      return check(await db().from("applications").insert(a).select("*").single()) as Application;
    } catch (e) {
      if ((e as { code?: string }).code === "handle_taken") throw Object.assign(new Error("duplicate"), { code: "already_exists" });
      throw e;
    }
  },
  async getApplication(id) {
    return check(await db().from("applications").select("*").eq("id", id).maybeSingle()) as Application | null;
  },
  async listApplications(q) {
    let query = db().from("applications").select("*");
    if (q.offerId) query = query.eq("offer_id", q.offerId);
    if (q.designerId) query = query.eq("designer_id", q.designerId);
    return check(await query.order("created_at", { ascending: false })) as Application[];
  },
  async updateApplication(id, patch) {
    return check(await db().from("applications").update(patch).eq("id", id).select("*").single()) as Application;
  },

  async createConversation(c, memberIds) {
    const row = check(await db().from("conversations").insert(c).select("*").single()) as Conversation;
    const ids = [...new Set(memberIds)];
    if (ids.length) check(await db().from("conversation_members").insert(ids.map((u) => ({ conversation_id: row.id, user_id: u }))));
    return row;
  },
  async getConversation(id) {
    return check(await db().from("conversations").select("*").eq("id", id).maybeSingle()) as Conversation | null;
  },
  async getConversationBySlug(slug) {
    return check(await db().from("conversations").select("*").eq("slug", slug).maybeSingle()) as Conversation | null;
  },
  async listRooms() {
    return check(await db().from("conversations").select("*").eq("kind", "room")) as Conversation[];
  },
  async findDirect(a, b) {
    const mine = (check(await db().from("conversation_members").select("conversation_id").eq("user_id", a)) as { conversation_id: string }[]).map((r) => r.conversation_id);
    if (!mine.length) return null;
    const both = check(await db().from("conversation_members").select("conversation_id").eq("user_id", b).in("conversation_id", mine)) as { conversation_id: string }[];
    if (!both.length) return null;
    return (check(await db().from("conversations").select("*").eq("kind", "direct").in("id", both.map((r) => r.conversation_id)).limit(1)) as Conversation[])[0] ?? null;
  },
  async listMemberships2(userId) {
    return check(await db().from("conversation_members").select("*").eq("user_id", userId)) as ConversationMember[];
  },
  async listConversationMembers(id) {
    return check(await db().from("conversation_members").select("*").eq("conversation_id", id)) as ConversationMember[];
  },
  async addConversationMember(id, userId) {
    check(await db().from("conversation_members").upsert({ conversation_id: id, user_id: userId }, { onConflict: "conversation_id,user_id", ignoreDuplicates: true }));
  },
  async markRead(id, userId) {
    check(await db().from("conversation_members").update({ last_read_at: new Date().toISOString() }).eq("conversation_id", id).eq("user_id", userId));
  },
  async addMessage(m) {
    const row = check(await db().from("messages").insert(m).select("*").single()) as Message;
    await db().from("conversations").update({ last_message_at: row.created_at }).eq("id", m.conversation_id);
    if (m.sender_id) await db().from("conversation_members").update({ last_read_at: row.created_at }).eq("conversation_id", m.conversation_id).eq("user_id", m.sender_id);
    return row;
  },
  async getMessage(id) {
    return check(await db().from("messages").select("*").eq("id", id).maybeSingle()) as Message | null;
  },
  async listMessages(id, opts = {}) {
    let q = db().from("messages").select("*").eq("conversation_id", id);
    if (opts.before) q = q.lt("created_at", opts.before);
    if (opts.after) q = q.gt("created_at", opts.after);
    const rows = check(await q.order("created_at", { ascending: false }).limit(opts.limit ?? 50)) as Message[];
    return rows.reverse();
  },
  async unreadCounts(userId) {
    const mems = await this.listMemberships2(userId);
    const out = new Map<string, number>();
    await Promise.all(
      mems.map(async (m) => {
        const { count } = await db().from("messages").select("id", { count: "exact", head: true }).eq("conversation_id", m.conversation_id).neq("sender_id", userId).gt("created_at", m.last_read_at);
        out.set(m.conversation_id, count ?? 0);
      }),
    );
    return out;
  },
  async listConversations(ids) {
    if (!ids.length) return [];
    return check(await db().from("conversations").select("*").in("id", ids)) as Conversation[];
  },
  async lastMessages(ids) {
    const out = new Map<string, Message>();
    await Promise.all(
      ids.map(async (id) => {
        const [m] = check(await db().from("messages").select("*").eq("conversation_id", id).order("created_at", { ascending: false }).limit(1)) as Message[];
        if (m) out.set(id, m);
      }),
    );
    return out;
  },

  async follow(f) {
    const row = { follower_id: f.follower_id, target_profile_id: f.target_profile_id ?? null, target_org_id: f.target_org_id ?? null };
    const { error } = await db().from("follows").insert(row);
    if (error && error.code !== "23505") throw new Error(error.message);
    if (!error && row.target_profile_id) {
      const { count } = await db().from("follows").select("follower_id", { count: "exact", head: true }).eq("target_profile_id", row.target_profile_id);
      await db().from("profiles").update({ follower_count: count ?? 0 }).eq("id", row.target_profile_id);
    }
  },
  async unfollow(f) {
    let q = db().from("follows").delete().eq("follower_id", f.follower_id);
    q = f.target_profile_id ? q.eq("target_profile_id", f.target_profile_id) : q.eq("target_org_id", f.target_org_id!);
    check(await q);
    if (f.target_profile_id) {
      const { count } = await db().from("follows").select("follower_id", { count: "exact", head: true }).eq("target_profile_id", f.target_profile_id);
      await db().from("profiles").update({ follower_count: count ?? 0 }).eq("id", f.target_profile_id);
    }
  },
  async listFollows(q) {
    let query = db().from("follows").select("*");
    if (q.followerId) query = query.eq("follower_id", q.followerId);
    if (q.profileId) query = query.eq("target_profile_id", q.profileId);
    if (q.orgId) query = query.eq("target_org_id", q.orgId);
    return check(await query) as Follow[];
  },

  async createPost(p) {
    return check(await db().from("posts").insert(p).select("*").single()) as Post;
  },
  async getPost(id) {
    return check(await db().from("posts").select("*").eq("id", id).maybeSingle()) as Post | null;
  },
  async listPosts(q) {
    let query = db().from("posts").select("*");
    if (q.kinds) query = query.in("kind", q.kinds);
    if (q.authorIds) {
      if (!q.authorIds.length) return [];
      query = query.in("author_id", q.authorIds);
    }
    return check(await query.order("created_at", { ascending: false }).limit(q.limit ?? 50)) as Post[];
  },
  async toggleLike(postId, userId) {
    const { data } = await db().from("post_likes").select("post_id").eq("post_id", postId).eq("user_id", userId).maybeSingle();
    if (data) check(await db().from("post_likes").delete().eq("post_id", postId).eq("user_id", userId));
    else check(await db().from("post_likes").insert({ post_id: postId, user_id: userId }));
    const { count } = await db().from("post_likes").select("post_id", { count: "exact", head: true }).eq("post_id", postId);
    await db().from("posts").update({ like_count: count ?? 0 }).eq("id", postId);
    return { liked: !data, count: count ?? 0 };
  },
  async likedPostIds(userId, ids) {
    if (!ids.length) return new Set();
    const rows = check(await db().from("post_likes").select("post_id").eq("user_id", userId).in("post_id", ids)) as { post_id: string }[];
    return new Set(rows.map((r) => r.post_id));
  },
  async addComment(c) {
    const row = check(await db().from("post_comments").insert(c).select("*").single()) as PostComment;
    const { count } = await db().from("post_comments").select("id", { count: "exact", head: true }).eq("post_id", c.post_id);
    await db().from("posts").update({ comment_count: count ?? 0 }).eq("id", c.post_id);
    return row;
  },
  async listComments(postId) {
    return check(await db().from("post_comments").select("*").eq("post_id", postId).order("created_at")) as PostComment[];
  },
  async votePoll(postId, userId, idx) {
    check(await db().from("poll_votes").upsert({ post_id: postId, user_id: userId, option_idx: idx }));
    const rows = check(await db().from("poll_votes").select("option_idx").eq("post_id", postId)) as { option_idx: number }[];
    const votes: Record<string, number> = {};
    for (const r of rows) votes[r.option_idx] = (votes[r.option_idx] ?? 0) + 1;
    const post = (await this.getPost(postId))!;
    return check(await db().from("posts").update({ poll: { options: post.poll?.options ?? [], votes } }).eq("id", postId).select("*").single()) as Post;
  },
  async myPollVotes(userId, ids) {
    if (!ids.length) return new Map();
    const rows = check(await db().from("poll_votes").select("post_id,option_idx").eq("user_id", userId).in("post_id", ids)) as { post_id: string; option_idx: number }[];
    return new Map(rows.map((r) => [r.post_id, r.option_idx]));
  },
  async addVote(v) {
    const { error } = await db().from("votes").insert(v);
    if (error && error.code !== "23505") throw new Error(error.message);
    const { count } = await db().from("votes").select("voter_id", { count: "exact", head: true }).eq("application_id", v.application_id);
    await db().from("applications").update({ vote_count: count ?? 0 }).eq("id", v.application_id);
  },
  async removeVote(applicationId, voterId) {
    check(await db().from("votes").delete().eq("application_id", applicationId).eq("voter_id", voterId));
    const { count } = await db().from("votes").select("voter_id", { count: "exact", head: true }).eq("application_id", applicationId);
    await db().from("applications").update({ vote_count: count ?? 0 }).eq("id", applicationId);
  },
  async listVotes(q) {
    let query = db().from("votes").select("*");
    if (q.offerId) query = query.eq("offer_id", q.offerId);
    if (q.voterId) query = query.eq("voter_id", q.voterId);
    return check(await query) as Vote[];
  },
  async setJudgeScore(sc) {
    check(await db().from("judge_scores").upsert(sc));
    const rows = check(await db().from("judge_scores").select("score").eq("application_id", sc.application_id)) as { score: number }[];
    await db().from("applications").update({ judge_score: rows.reduce((n, r) => n + r.score, 0) / rows.length }).eq("id", sc.application_id);
  },
  async listJudgeScores(ids) {
    if (!ids.length) return [];
    return check(await db().from("judge_scores").select("*").in("application_id", ids)) as JudgeScore[];
  },

  async createEvent(e) {
    return check(await db().from("events").insert(e).select("*").single()) as FairEvent;
  },
  async getEventBySlug(slug) {
    return check(await db().from("events").select("*").eq("slug", slug).maybeSingle()) as FairEvent | null;
  },
  async listEvents() {
    return check(await db().from("events").select("*").order("starts_at")) as FairEvent[];
  },
  async addParticipant(p) {
    check(await db().from("event_participants").upsert(p));
  },
  async listParticipants(id) {
    return check(await db().from("event_participants").select("*").eq("event_id", id)) as EventParticipant[];
  },
  async createSlots(eventId, orgId, times) {
    check(await db().from("event_slots").upsert(times.map((t) => ({ event_id: eventId, org_id: orgId, starts_at: t })), { onConflict: "event_id,org_id,starts_at", ignoreDuplicates: true }));
  },
  async listSlots(id) {
    return check(await db().from("event_slots").select("*").eq("event_id", id).order("starts_at")) as EventSlot[];
  },
  async getSlot(id) {
    return check(await db().from("event_slots").select("*").eq("id", id).maybeSingle()) as EventSlot | null;
  },
  async bookSlot(id, userId) {
    // conditional update = atomic "book if free"
    const { data, error } = await db().from("event_slots").update({ booked_by: userId }).eq("id", id).is("booked_by", null).select("*").maybeSingle();
    if (error) return null;
    return (data as EventSlot | null) ?? null;
  },
  async unbookSlot(id, userId) {
    check(await db().from("event_slots").update({ booked_by: null }).eq("id", id).eq("booked_by", userId));
  },

  async searchWorks({ embedding, keywordsEn, filters, limit }) {
    if (embedding) {
      const hits = (check(await db().rpc("match_works", { query_embedding: JSON.stringify(embedding), filters, match_count: limit })) as unknown) as {
        id: string;
        similarity: number;
      }[];
      if (hits.length) {
        const rows = check(await db().from("works").select(await workCols()).in("id", hits.map((h) => h.id))) as unknown as Work[];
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
