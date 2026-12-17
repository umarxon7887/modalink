import "server-only";
import { FILE_URL_TTL_S, signFile } from "./local-session";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { rankWorks, scoreWork } from "@/lib/search";
import type { NewVersion, Repo } from "./repo";
import type { AiJob, Application, Conversation, EventParticipant, EventSlot, FairEvent, Follow, JudgeScore, Post, PostComment, Vote, ConversationMember, Message, Notification, Offer, OfferMatch, Organization, OrgMember, OrgNews, Profile, Version, Work } from "./types";

/**
 * Local JSON store for development and offline demos (docs/decisions.md #2).
 * Single process, serialised writes. Files live in .data/files and are served by /api/files/[...path].
 */
interface Db {
  profiles: Profile[];
  works: Work[];
  versions: Version[];
  saves: { user_id: string; work_id: string; created_at: string }[];
  work_views: { work_id: string; viewer_key: string; day: string }[];
  ai_jobs: AiJob[];
  organizations: Organization[];
  org_members: OrgMember[];
  org_news: OrgNews[];
  offers: Offer[];
  offer_matches: OfferMatch[];
  notifications: Notification[];
  applications: Application[];
  conversations: Conversation[];
  conversation_members: ConversationMember[];
  messages: Message[];
  follows: Follow[];
  posts: Post[];
  post_likes: { post_id: string; user_id: string }[];
  post_comments: PostComment[];
  poll_votes: { post_id: string; user_id: string; option_idx: number }[];
  votes: Vote[];
  judge_scores: JudgeScore[];
  events: FairEvent[];
  event_participants: EventParticipant[];
  event_slots: EventSlot[];
}

const ROOT = process.env.LOCAL_DATA_DIR ?? path.join(process.cwd(), ".data");
const DB_FILE = path.join(ROOT, "db.json");
const FILES = path.join(ROOT, "files");
const empty = (): Db => ({ profiles: [], works: [], versions: [], saves: [], work_views: [], ai_jobs: [], organizations: [], org_members: [], org_news: [], offers: [], offer_matches: [], notifications: [], applications: [], conversations: [], conversation_members: [], messages: [], follows: [], posts: [], post_likes: [], post_comments: [], poll_votes: [], votes: [], judge_scores: [], events: [], event_participants: [], event_slots: [] });

let queue: Promise<unknown> = Promise.resolve();
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function load(): Promise<Db> {
  try {
    return { ...empty(), ...(JSON.parse(await fs.readFile(DB_FILE, "utf8")) as Db) };
  } catch {
    return empty();
  }
}
async function save(db: Db) {
  await fs.mkdir(ROOT, { recursive: true });
  const tmp = DB_FILE + "." + process.pid + ".tmp";
  await fs.writeFile(tmp, JSON.stringify(db));
  await fs.rename(tmp, DB_FILE);
}
const read = <T>(fn: (db: Db) => T) => serial(async () => fn(await load()));
const write = <T>(fn: (db: Db) => T) =>
  serial(async () => {
    const db = await load();
    const out = fn(db);
    await save(db);
    return out;
  });

const now = () => new Date().toISOString();
const byNewest = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);

function mustFind<T extends { id: string }>(list: T[], id: string, what: string): T {
  const row = list.find((r) => r.id === id);
  if (!row) throw new Error(`${what} not found: ${id}`);
  return row;
}

function safeFilePath(p: string) {
  const full = path.join(FILES, p);
  if (!full.startsWith(FILES + path.sep)) throw new Error("bad path");
  return full;
}

const CT: Record<string, string> = { ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml" };

export const localRepo: Repo = {
  kind: "local",

  getProfile: (id) => read((db) => db.profiles.find((p) => p.id === id) ?? null),
  getProfileByHandle: (h) => read((db) => db.profiles.find((p) => p.handle === h) ?? null),
  listProfiles: (ids) => read((db) => db.profiles.filter((p) => ids.includes(p.id))),
  insertProfile: (p) =>
    write((db) => {
      if (db.profiles.some((x) => x.handle === p.handle && x.id !== p.id)) throw Object.assign(new Error("handle_taken"), { code: "handle_taken" });
      const row: Profile = {
        avatar_url: null, city: null, school: null, grad_year: null, specialties: [], open_to: [], contact_url: null,
        style_summary: null, credits_used_today: 0, credits_reset_at: now().slice(0, 10), role: "designer", created_at: now(),
        ...p,
      };
      db.profiles = db.profiles.filter((x) => x.id !== p.id).concat(row);
      return row;
    }),
  updateProfile: (id, patch) =>
    write((db) => {
      const row = mustFind(db.profiles, id, "profile");
      Object.assign(row, patch, { id });
      return row;
    }),

  createWork: (ownerId, title, init = {}) =>
    write((db) => {
      const t = now();
      const w: Work = {
        id: randomUUID(), owner_id: ownerId, slug: null, title: title || "Nomsiz ish", description: null, garment_type: null,
        status: "draft", visibility: "public", cover_version_id: null, current_version_id: null, story_version_ids: [],
        tags: null, tags_uz: null, advice: null, embedding: null, likes_count: 0, studio_doc: null, last_mode: null, published_at: null, created_at: t, updated_at: t,
        ...init,
      };
      db.works.push(w);
      return w;
    }),
  getWork: (id) => read((db) => db.works.find((w) => w.id === id) ?? null),
  getWorkBySlug: (slug) => read((db) => db.works.find((w) => w.slug === slug) ?? null),
  listWorksByOwner: (ownerId, opts = {}) =>
    read((db) =>
      db.works
        .filter((w) => w.owner_id === ownerId && (!opts.publishedOnly || w.status === "published") && (!opts.publicOnly || w.visibility === "public"))
        .sort((a, b) => b.updated_at.localeCompare(a.updated_at)),
    ),
  listPublicWorks: (limit = 200) =>
    read((db) =>
      db.works
        .filter((w) => w.status === "published" && w.visibility === "public")
        .sort((a, b) => (b.published_at ?? "").localeCompare(a.published_at ?? ""))
        .slice(0, limit),
    ),
  updateWork: (id, patch) =>
    write((db) => {
      const row = mustFind(db.works, id, "work");
      Object.assign(row, patch, { id, updated_at: now() });
      return row;
    }),

  createVersion: (v: NewVersion) =>
    write((db) => {
      const row: Version = { mask_path: null, is_starred: false, ...v, id: v.id ?? randomUUID(), created_at: now() };
      db.versions.push(row);
      return row;
    }),
  getVersion: (id) => read((db) => db.versions.find((v) => v.id === id) ?? null),
  listVersions: (workId) => read((db) => db.versions.filter((v) => v.work_id === workId).sort((a, b) => a.created_at.localeCompare(b.created_at))),
  listVersionsByIds: (ids) => read((db) => db.versions.filter((v) => ids.includes(v.id))),
  updateVersion: (id, patch) =>
    write((db) => {
      const row = mustFind(db.versions, id, "version");
      Object.assign(row, patch, { id });
      return row;
    }),

  addSave: (userId, workId) =>
    write((db) => {
      if (!db.saves.some((s) => s.user_id === userId && s.work_id === workId)) db.saves.push({ user_id: userId, work_id: workId, created_at: now() });
    }),
  removeSave: (userId, workId) =>
    write((db) => {
      db.saves = db.saves.filter((s) => !(s.user_id === userId && s.work_id === workId));
    }),
  listSaves: (userId) => read((db) => db.saves.filter((s) => s.user_id === userId).sort(byNewest).map((s) => s.work_id)),

  logAiJob: (job) =>
    write((db) => {
      db.ai_jobs.push({ ...job, id: randomUUID(), created_at: now() });
      if (db.ai_jobs.length > 2000) db.ai_jobs = db.ai_jobs.slice(-2000);
    }),

  async putFile(p, bytes) {
    const full = safeFilePath(p);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, bytes);
  },
  async readFile(p) {
    try {
      const full = safeFilePath(p);
      return { bytes: await fs.readFile(full), contentType: CT[path.extname(full).toLowerCase()] ?? "application/octet-stream" };
    } catch {
      return null;
    }
  },
  async fileUrls(paths) {
    const exp = Math.floor(Date.now() / 1000) + FILE_URL_TTL_S;
    return Object.fromEntries(paths.map((p) => [p, `/api/files/${p.split("/").map(encodeURIComponent).join("/")}?exp=${exp}&sig=${signFile(p, exp)}`]));
  },

  createOrg: (o) =>
    write((db) => {
      if (db.organizations.some((x) => x.slug === o.slug)) throw Object.assign(new Error("slug_taken"), { code: "already_exists" });
      const row: Organization = { verified: false, ...o, id: randomUUID(), created_at: now() };
      db.organizations.push(row);
      return row;
    }),
  getOrg: (id) => read((db) => db.organizations.find((o) => o.id === id) ?? null),
  getOrgBySlug: (slug) => read((db) => db.organizations.find((o) => o.slug === slug) ?? null),
  listOrgs: (ids) => read((db) => (ids ? db.organizations.filter((o) => ids.includes(o.id)) : [...db.organizations])),
  updateOrg: (id, patch) =>
    write((db) => {
      const row = mustFind(db.organizations, id, "organization");
      Object.assign(row, patch, { id });
      return row;
    }),
  addOrgMember: (m) =>
    write((db) => {
      if (!db.org_members.some((x) => x.org_id === m.org_id && x.user_id === m.user_id)) db.org_members.push(m);
    }),
  listOrgMembers: (orgId) => read((db) => db.org_members.filter((m) => m.org_id === orgId)),
  listMemberships: (userId) => read((db) => db.org_members.filter((m) => m.user_id === userId)),
  addOrgNews: (orgId, body) =>
    write((db) => {
      const row: OrgNews = { id: randomUUID(), org_id: orgId, body_uz: body, published_on: now().slice(0, 10) };
      db.org_news.push(row);
      return row;
    }),
  listOrgNews: (orgId) => read((db) => db.org_news.filter((n) => n.org_id === orgId).sort((a, b) => b.published_on.localeCompare(a.published_on))),
  countPlatform: () =>
    read((db) => ({
      works: db.works.filter((w) => w.status === "published" && w.visibility === "public").length,
      designers: db.profiles.filter((p) => p.role !== "business").length,
      orgs: db.organizations.length,
    })),

  createOffer: (o) =>
    write((db) => {
      const row: Offer = { ...o, id: randomUUID(), created_at: now() };
      db.offers.push(row);
      return row;
    }),
  getOffer: (id) => read((db) => db.offers.find((o) => o.id === id) ?? null),
  updateOffer: (id, patch) =>
    write((db) => {
      const row = mustFind(db.offers, id, "offer");
      Object.assign(row, patch, { id });
      return row;
    }),
  listOffers: (q) =>
    read((db) =>
      db.offers
        .filter((o) => (!q.orgId || o.org_id === q.orgId) && (!q.status || q.status.includes(o.status)) && (!q.type || o.type === q.type) && (!q.ids || q.ids.includes(o.id)))
        .sort((a, b) => (b.published_at ?? b.created_at).localeCompare(a.published_at ?? a.created_at)),
    ),

  workSims: ({ keywordsEn, filters, limit }) =>
    read((db) => {
      const prof = new Map(db.profiles.map((p) => [p.id, p]));
      return db.works
        .filter((w) => w.status === "published" && w.visibility === "public" && prof.get(w.owner_id)?.role !== "business")
        .filter((w) => !filters.garment_type || (w.tags?.garment_type ?? "").toLowerCase().includes(filters.garment_type.toLowerCase()))
        .filter((w) => !filters.city || prof.get(w.owner_id)?.city === filters.city)
        .map((w) => ({ work_id: w.id, owner_id: w.owner_id, sim: scoreWork(w, keywordsEn) }))
        .filter((x) => x.sim > 0)
        .sort((a, b) => b.sim - a.sim)
        .slice(0, limit);
    }),
  replaceOfferMatches: (offerId, rows) =>
    write((db) => {
      db.offer_matches = db.offer_matches.filter((m) => m.offer_id !== offerId).concat(rows.map((r) => ({ ...r, offer_id: offerId })));
    }),
  listOfferMatches: (q) =>
    read((db) =>
      db.offer_matches.filter((m) => (!q.offerId || m.offer_id === q.offerId) && (!q.designerId || m.designer_id === q.designerId)).sort((a, b) => b.score - a.score),
    ),

  addNotifications: (rows) =>
    write((db) => {
      const t = now();
      db.notifications.push(...rows.map((r) => ({ ...r, id: randomUUID(), created_at: t, read_at: null })));
      if (db.notifications.length > 5000) db.notifications = db.notifications.slice(-5000);
    }),
  listNotifications: (userId, limit = 30) => read((db) => db.notifications.filter((n) => n.user_id === userId).sort(byNewest).slice(0, limit)),
  markNotificationsRead: (userId, ids) =>
    write((db) => {
      const t = now();
      for (const n of db.notifications) if (n.user_id === userId && !n.read_at && (!ids || ids.includes(n.id))) n.read_at = t;
    }),

  saveCountsSince: (since) =>
    read((db) => {
      const m = new Map<string, number>();
      for (const sv of db.saves) if (sv.created_at >= since) m.set(sv.work_id, (m.get(sv.work_id) ?? 0) + 1);
      return m;
    }),
  recordView: (workId, viewerKey, day) =>
    write((db) => {
      if (db.work_views.some((v) => v.work_id === workId && v.viewer_key === viewerKey && v.day === day)) return false;
      db.work_views.push({ work_id: workId, viewer_key: viewerKey, day });
      return true;
    }),
  viewCountsSince: (since) =>
    read((db) => {
      const m = new Map<string, number>();
      for (const v of db.work_views) if (v.day >= since) m.set(v.work_id, (m.get(v.work_id) ?? 0) + 1);
      return m;
    }),
  listDesigners: (limit = 200) => read((db) => db.profiles.filter((p) => p.role !== "business").sort(byNewest).slice(0, limit)),

  createApplication: (a) =>
    write((db) => {
      if (db.applications.some((x) => x.offer_id === a.offer_id && x.designer_id === a.designer_id)) {
        throw Object.assign(new Error("duplicate"), { code: "already_exists" });
      }
      const row: Application = { stage: "new", vote_count: 0, judge_score: null, final_score: null, ...a, id: randomUUID(), created_at: now() };
      db.applications.push(row);
      return row;
    }),
  getApplication: (id) => read((db) => db.applications.find((a) => a.id === id) ?? null),
  listApplications: (q) =>
    read((db) => db.applications.filter((a) => (!q.offerId || a.offer_id === q.offerId) && (!q.designerId || a.designer_id === q.designerId)).sort(byNewest)),
  updateApplication: (id, patch) =>
    write((db) => {
      const row = mustFind(db.applications, id, "application");
      Object.assign(row, patch, { id });
      return row;
    }),

  createConversation: (c, memberIds) =>
    write((db) => {
      if (c.slug && db.conversations.some((x) => x.slug === c.slug)) throw Object.assign(new Error("slug"), { code: "already_exists" });
      const row: Conversation = { ...c, id: randomUUID(), created_at: now(), last_message_at: null };
      db.conversations.push(row);
      for (const u of new Set(memberIds)) db.conversation_members.push({ conversation_id: row.id, user_id: u, last_read_at: now() });
      return row;
    }),
  getConversation: (id) => read((db) => db.conversations.find((c) => c.id === id) ?? null),
  getConversationBySlug: (slug) => read((db) => db.conversations.find((c) => c.slug === slug) ?? null),
  listRooms: () => read((db) => db.conversations.filter((c) => c.kind === "room")),
  findDirect: (a, b) =>
    read((db) => {
      const mine = new Set(db.conversation_members.filter((m) => m.user_id === a).map((m) => m.conversation_id));
      return (
        db.conversations.find(
          (c) => c.kind === "direct" && mine.has(c.id) && db.conversation_members.some((m) => m.conversation_id === c.id && m.user_id === b),
        ) ?? null
      );
    }),
  listMemberships2: (userId) => read((db) => db.conversation_members.filter((m) => m.user_id === userId)),
  listConversationMembers: (id) => read((db) => db.conversation_members.filter((m) => m.conversation_id === id)),
  addConversationMember: (id, userId) =>
    write((db) => {
      if (!db.conversation_members.some((m) => m.conversation_id === id && m.user_id === userId)) db.conversation_members.push({ conversation_id: id, user_id: userId, last_read_at: now() });
    }),
  markRead: (id, userId) =>
    write((db) => {
      const m = db.conversation_members.find((x) => x.conversation_id === id && x.user_id === userId);
      if (m) m.last_read_at = now();
    }),
  addMessage: (m) =>
    write((db) => {
      const row: Message = { ...m, id: randomUUID(), created_at: now() };
      db.messages.push(row);
      const c = db.conversations.find((x) => x.id === m.conversation_id);
      if (c) c.last_message_at = row.created_at;
      if (m.sender_id) {
        const mem = db.conversation_members.find((x) => x.conversation_id === m.conversation_id && x.user_id === m.sender_id);
        if (mem) mem.last_read_at = row.created_at;
      }
      return row;
    }),
  getMessage: (id) => read((db) => db.messages.find((m) => m.id === id) ?? null),
  listMessages: (id, opts = {}) =>
    read((db) => {
      let list = db.messages.filter((m) => m.conversation_id === id && (!opts.before || m.created_at < opts.before) && (!opts.after || m.created_at > opts.after));
      list = list.sort((a, b) => a.created_at.localeCompare(b.created_at));
      return opts.after ? list : list.slice(-(opts.limit ?? 50));
    }),
  unreadCounts: (userId) =>
    read((db) => {
      const out = new Map<string, number>();
      for (const mem of db.conversation_members.filter((m) => m.user_id === userId)) {
        const n = db.messages.filter((m) => m.conversation_id === mem.conversation_id && m.sender_id !== userId && m.created_at > mem.last_read_at).length;
        out.set(mem.conversation_id, n);
      }
      return out;
    }),
  listConversations: (ids) => read((db) => db.conversations.filter((c) => ids.includes(c.id))),
  lastMessages: (ids) =>
    read((db) => {
      const out = new Map<string, Message>();
      for (const m of db.messages) if (ids.includes(m.conversation_id) && (!out.get(m.conversation_id) || out.get(m.conversation_id)!.created_at < m.created_at)) out.set(m.conversation_id, m);
      return out;
    }),

  follow: (f) =>
    write((db) => {
      const tp = f.target_profile_id ?? null;
      const to = f.target_org_id ?? null;
      if (db.follows.some((x) => x.follower_id === f.follower_id && x.target_profile_id === tp && x.target_org_id === to)) return;
      db.follows.push({ follower_id: f.follower_id, target_profile_id: tp, target_org_id: to, created_at: now() });
      if (tp) {
        const p = db.profiles.find((x) => x.id === tp);
        if (p) p.follower_count = (p.follower_count ?? 0) + 1;
      }
    }),
  unfollow: (f) =>
    write((db) => {
      const before = db.follows.length;
      db.follows = db.follows.filter((x) => !(x.follower_id === f.follower_id && x.target_profile_id === (f.target_profile_id ?? null) && x.target_org_id === (f.target_org_id ?? null)));
      if (f.target_profile_id && db.follows.length < before) {
        const p = db.profiles.find((x) => x.id === f.target_profile_id);
        if (p) p.follower_count = Math.max(0, (p.follower_count ?? 0) - 1);
      }
    }),
  listFollows: (q) =>
    read((db) =>
      db.follows.filter((f) => (!q.followerId || f.follower_id === q.followerId) && (!q.profileId || f.target_profile_id === q.profileId) && (!q.orgId || f.target_org_id === q.orgId)),
    ),

  createPost: (p) =>
    write((db) => {
      const row: Post = { ...p, id: randomUUID(), created_at: now(), like_count: 0, comment_count: 0 };
      db.posts.push(row);
      return row;
    }),
  getPost: (id) => read((db) => db.posts.find((p) => p.id === id) ?? null),
  listPosts: (q) =>
    read((db) =>
      db.posts
        .filter((p) => (!q.kinds || q.kinds.includes(p.kind)) && (!q.authorIds || (p.author_id && q.authorIds.includes(p.author_id))))
        .sort(byNewest)
        .slice(0, q.limit ?? 50),
    ),
  toggleLike: (postId, userId) =>
    write((db) => {
      const post = mustFind(db.posts, postId, "post");
      const had = db.post_likes.some((l) => l.post_id === postId && l.user_id === userId);
      db.post_likes = had ? db.post_likes.filter((l) => !(l.post_id === postId && l.user_id === userId)) : [...db.post_likes, { post_id: postId, user_id: userId }];
      post.like_count = db.post_likes.filter((l) => l.post_id === postId).length;
      return { liked: !had, count: post.like_count };
    }),
  likedPostIds: (userId, ids) => read((db) => new Set(db.post_likes.filter((l) => l.user_id === userId && ids.includes(l.post_id)).map((l) => l.post_id))),
  addComment: (c) =>
    write((db) => {
      const post = mustFind(db.posts, c.post_id, "post");
      const row: PostComment = { ...c, id: randomUUID(), created_at: now() };
      db.post_comments.push(row);
      post.comment_count = db.post_comments.filter((x) => x.post_id === c.post_id).length;
      return row;
    }),
  listComments: (postId) => read((db) => db.post_comments.filter((c) => c.post_id === postId).sort((a, b) => a.created_at.localeCompare(b.created_at))),
  votePoll: (postId, userId, idx) =>
    write((db) => {
      const post = mustFind(db.posts, postId, "post");
      db.poll_votes = db.poll_votes.filter((v) => !(v.post_id === postId && v.user_id === userId)).concat({ post_id: postId, user_id: userId, option_idx: idx });
      const votes: Record<string, number> = {};
      for (const v of db.poll_votes.filter((x) => x.post_id === postId)) votes[v.option_idx] = (votes[v.option_idx] ?? 0) + 1;
      post.poll = { options: post.poll?.options ?? [], votes };
      return post;
    }),
  myPollVotes: (userId, ids) => read((db) => new Map(db.poll_votes.filter((v) => v.user_id === userId && ids.includes(v.post_id)).map((v) => [v.post_id, v.option_idx]))),
  addVote: (v) =>
    write((db) => {
      if (db.votes.some((x) => x.application_id === v.application_id && x.voter_id === v.voter_id)) return;
      db.votes.push({ ...v, created_at: now() });
      const app = db.applications.find((a) => a.id === v.application_id);
      if (app) app.vote_count = db.votes.filter((x) => x.application_id === v.application_id).length;
    }),
  removeVote: (applicationId, voterId) =>
    write((db) => {
      db.votes = db.votes.filter((x) => !(x.application_id === applicationId && x.voter_id === voterId));
      const app = db.applications.find((a) => a.id === applicationId);
      if (app) app.vote_count = db.votes.filter((x) => x.application_id === applicationId).length;
    }),
  listVotes: (q) => read((db) => db.votes.filter((v) => (!q.offerId || v.offer_id === q.offerId) && (!q.voterId || v.voter_id === q.voterId))),
  setJudgeScore: (sc) =>
    write((db) => {
      db.judge_scores = db.judge_scores.filter((x) => !(x.application_id === sc.application_id && x.judge_id === sc.judge_id)).concat(sc);
      const app = db.applications.find((a) => a.id === sc.application_id);
      const all = db.judge_scores.filter((x) => x.application_id === sc.application_id);
      if (app) app.judge_score = all.reduce((n, x) => n + x.score, 0) / all.length;
    }),
  listJudgeScores: (ids) => read((db) => db.judge_scores.filter((x) => ids.includes(x.application_id))),

  createEvent: (e) =>
    write((db) => {
      const row: FairEvent = { ...e, id: randomUUID() };
      db.events.push(row);
      return row;
    }),
  getEventBySlug: (slug) => read((db) => db.events.find((e) => e.slug === slug) ?? null),
  listEvents: () => read((db) => [...db.events].sort((a, b) => (a.starts_at ?? "").localeCompare(b.starts_at ?? ""))),
  addParticipant: (p) =>
    write((db) => {
      db.event_participants = db.event_participants.filter((x) => !(x.event_id === p.event_id && x.profile_id === p.profile_id)).concat(p);
    }),
  listParticipants: (id) => read((db) => db.event_participants.filter((p) => p.event_id === id)),
  createSlots: (eventId, orgId, times) =>
    write((db) => {
      for (const t of times) if (!db.event_slots.some((s) => s.event_id === eventId && s.org_id === orgId && s.starts_at === t)) db.event_slots.push({ id: randomUUID(), event_id: eventId, org_id: orgId, starts_at: t, booked_by: null });
    }),
  listSlots: (id) => read((db) => db.event_slots.filter((s) => s.event_id === id).sort((a, b) => a.starts_at.localeCompare(b.starts_at))),
  getSlot: (id) => read((db) => db.event_slots.find((s) => s.id === id) ?? null),
  bookSlot: (id, userId) =>
    write((db) => {
      const s = db.event_slots.find((x) => x.id === id);
      if (!s || (s.booked_by && s.booked_by !== userId)) return null;
      s.booked_by = userId;
      return { ...s };
    }),
  unbookSlot: (id, userId) =>
    write((db) => {
      const s = db.event_slots.find((x) => x.id === id);
      if (s && s.booked_by === userId) s.booked_by = null;
    }),

  searchWorks: ({ keywordsEn, filters, limit }) =>
    read((db) => {
      const city = new Map(db.profiles.map((p) => [p.id, p.city]));
      const pub = db.works
        .filter((w) => w.status === "published" && w.visibility === "public")
        .map((w) => ({ ...w, city: city.get(w.owner_id) ?? null }));
      return rankWorks(pub, keywordsEn, filters, limit);
    }),
};
