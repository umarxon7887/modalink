import "server-only";
/**
 * Page loaders (docs/pages-split-plan.md §2). Each one is the data half of a former server page:
 * it runs on the API server and returns only what the page shows, so the static frontend can render it.
 * Served by GET /api/page-data/[name].
 */
import type { ChatMessage } from "@/components/chat/chat-view";
import { isDemoMode } from "@/lib/ai/config";
import { buildResponses } from "@/lib/applications";
import { conversationsFor } from "@/lib/chat";
import { hydrateMessages } from "@/lib/chat-hydrate";
import { collaboratorSuggestions, feed, type FeedFilter, hydratePosts, roomsOverview } from "@/lib/community";
import { getRepo } from "@/lib/data";
import { toVersionDTOs, toWorkCards, toWorkDetail } from "@/lib/data/dto";
import { getCurrentProfile, getHeaderUser, getSessionUser } from "@/lib/data/session";
import type { Application, Profile } from "@/lib/data/types";
import { supabaseEnabled } from "@/lib/supabase/env";
import { recommendBusinesses } from "@/lib/fair-service";
import { businessHome, designerHome } from "@/lib/home";
import { curated } from "@/lib/katalog";
import { withOrgs } from "@/lib/offers";
import { OFFER_TYPES, type OfferType } from "@/lib/schemas/platform";
import { go, missing, ok, type PageQuery, type PageResult, safeNext } from "./types";

type Data<F> = F extends (q: PageQuery) => Promise<PageResult<infer T>> ? T : never;

/** Profile fields any visitor may see (drops render-credit bookkeeping). */
function publicProfile(p: Profile) {
  const { credits_used_today: _c, credits_reset_at: _r, ...rest } = p;
  return rest;
}
export type PublicProfile = ReturnType<typeof publicProfile>;

/** Signed-in designer/business with a profile, or where to send them (was requireProfilePage). */
async function needProfile(next: string): Promise<Profile | PageResult<never>> {
  const u = await getSessionUser();
  if (!u) return go(`/kirish?next=${encodeURIComponent(next)}`);
  const p = await getRepo().getProfile(u.id);
  if (!p) return go(`/profil/yangi?next=${encodeURIComponent(next)}`);
  return p;
}
const isResult = (x: object): x is PageResult<never> => "redirect" in x || "notFound" in x;
const viewerOrNull = () => getCurrentProfile().catch(() => null);
const plain = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

// ---------- shell ----------

const header = async () => ok({ user: await getHeaderUser() });

// ---------- home (signed-in "Bosh sahifa") ----------

const home = async () => {
  const me = await needProfile("/");
  if (isResult(me)) return me;
  return ok(me.role === "business" ? await businessHome(me) : await designerHome(me));
};

// ---------- discovery ----------

const katalog = async () => {
  const repo = getRepo();
  const [works, user, cur, stats] = await Promise.all([repo.listPublicWorks(60), getSessionUser(), curated(), repo.countPlatform()]);
  const saved = user ? await repo.listSaves(user.id) : [];
  return ok({ initial: await toWorkCards(works), savedIds: saved, signedIn: !!user, curated: cur, stats });
};

const work = async (q: PageQuery) => {
  const repo = getRepo();
  const w = await repo.getWorkBySlug(q.slug ?? "");
  if (!w || w.status !== "published") return missing();
  const [owner, versions] = await Promise.all([
    repo.getProfile(w.owner_id),
    repo.listVersionsByIds([...new Set([...w.story_version_ids, w.cover_version_id ?? ""])].filter(Boolean)),
  ]);
  // design v2: the designer's other works and lexically similar works from other designers
  const [own, pub, viewer] = await Promise.all([repo.listWorksByOwner(w.owner_id, { publishedOnly: true, publicOnly: true }), repo.listPublicWorks(400), viewerOrNull()]);
  const kw = w.tags ? [...w.tags.keywords, ...w.tags.style, ...w.tags.fabric] : [];
  const { scoreWork } = await import("@/lib/search");
  const similar = pub
    .filter((x) => x.owner_id !== w.owner_id)
    .map((x) => ({ x, s: scoreWork(x, kw) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, 4);
  const { toPercent } = await import("@/lib/matching");
  const similarCards = await toWorkCards(similar.map((x) => x.x));
  const moreCards = await toWorkCards(own.filter((x) => x.id !== w.id).slice(0, 4));
  const saved = viewer ? (await repo.listSaves(viewer.id)).includes(w.id) : false;
  return ok({
    work: { id: w.id, title: w.title, description: w.description, tags_uz: w.tags_uz, cover_version_id: w.cover_version_id, story_version_ids: w.story_version_ids, visibility: w.visibility, advice: w.advice, likes_count: w.likes_count, published_at: w.published_at, created_at: w.created_at, garment_type: w.garment_type },
    owner: owner
      ? {
          id: owner.id, handle: owner.handle, full_name: owner.full_name, avatar_url: owner.avatar_url, city: owner.city, contact_url: owner.contact_url,
          specialties: owner.specialties, open_to: owner.open_to, verified: (owner.badges ?? []).includes("verified"), follower_count: owner.follower_count ?? 0, works: own.length,
        }
      : null,
    versions: await toVersionDTOs(versions),
    more: moreCards,
    similar: similarCards.map((c, i) => ({ ...c, score: kw.length ? toPercent(similar[i].s) : null })),
    viewer: viewer ? { id: viewer.id, role: viewer.role } : null,
    saved,
  });
};

const handleLink = async (q: PageQuery) => {
  const handle = q.handle ?? "";
  if (!/^[a-z0-9][a-z0-9-]{1,48}$/.test(handle)) return missing();
  const repo = getRepo();
  const p = await repo.getProfileByHandle(handle);
  if (p && p.role !== "business") return go(`/d/${handle}`);
  if (await repo.getOrgBySlug(handle)) return go(`/t/${handle}`);
  return missing();
};

const PROFILE_TABS = ["umumiy", "ishlar", "xizmatlar", "tajriba", "hamkorliklar"] as const;
const designer = async (q: PageQuery) => {
  const repo = getRepo();
  const profile = await repo.getProfileByHandle(q.handle ?? "");
  if (!profile || profile.role === "business") return missing();
  const tab = PROFILE_TABS.find((t) => t === q.tab) ?? "umumiy";
  const viewer = await viewerOrNull();
  const [works, follows, apps] = await Promise.all([
    toWorkCards(await repo.listWorksByOwner(profile.id, { publishedOnly: true, publicOnly: true })),
    viewer ? repo.listFollows({ followerId: viewer.id, profileId: profile.id }) : Promise.resolve([]),
    repo.listApplications({ designerId: profile.id }),
  ]);
  const selected = apps.filter((a) => a.stage === "selected");
  const collabOffers = tab === "hamkorliklar" ? await withOrgs(await repo.listOffers({ ids: selected.map((a) => a.offer_id) })) : [];
  return ok({
    profile: publicProfile(profile),
    tab,
    viewer: viewer ? { id: viewer.id, role: viewer.role } : null,
    works,
    followed: follows.length > 0,
    selectedCount: selected.length,
    collabOffers: collabOffers.map((o) => ({ id: o.id, title_uz: o.title_uz, org: o.org })),
    similar: await similarDesigners(profile),
    editOpen: q.tahrir === "1",
  });
};

/** Designers sharing the profile's main style (design v2 "O'xshash dizaynerlar"). */
async function similarDesigners(p: Profile) {
  const repo = getRepo();
  const style = p.style_summary?.styles[0]?.name;
  const all = (await repo.listDesigners(200)).filter((d) => d.id !== p.id);
  const ranked = all
    .map((d) => ({ d, s: (d.style_summary?.styles[0]?.name === style ? 2 : 0) + (d.city === p.city ? 1 : 0) + (d.specialties?.[0] === p.specialties?.[0] ? 1 : 0) }))
    .sort((a, b) => b.s - a.s || (b.d.follower_count ?? 0) - (a.d.follower_count ?? 0))
    .slice(0, 3);
  const pub = await repo.listPublicWorks(600);
  return Promise.all(
    ranked.map(async ({ d, s }) => ({
      designer: { id: d.id, handle: d.handle, full_name: d.full_name, avatar_url: d.avatar_url, city: d.city, open_to: d.open_to, specialties: d.specialties, follower_count: d.follower_count ?? 0, verified: (d.badges ?? []).includes("verified") },
      score: 78 + s * 5,
      works: await toWorkCards(pub.filter((w) => w.owner_id === d.id).slice(0, 3)),
    })),
  );
}

const org = async (q: PageQuery) => {
  const repo = getRepo();
  const o = await repo.getOrgBySlug(q.slug ?? "");
  if (!o) return missing();
  const [members, news, user] = await Promise.all([repo.listOrgMembers(o.id), repo.listOrgNews(o.id), getSessionUser()]);
  const isMember = !!user && members.some((m) => m.user_id === user.id);
  const viewer = user ? await getCurrentProfile() : null;
  const owner = members.find((m) => m.role === "owner");
  const followed = viewer ? (await repo.listFollows({ followerId: viewer.id, orgId: o.id })).length > 0 : false;
  const followers = (await repo.listFollows({ orgId: o.id })).length;
  const offers = await withOrgs(await repo.listOffers({ orgId: o.id, status: ["open", "in_progress"] }));
  // design v2: team (org members with photos), recent collaborations (selected applications) and stats
  const team = (await repo.listProfiles(members.map((m) => m.user_id))).map((p) => ({ id: p.id, full_name: p.full_name, avatar_url: p.avatar_url, title: p.specialties?.[0] ?? null }));
  const allOffers = await repo.listOffers({ orgId: o.id });
  const apps = (await Promise.all(allOffers.map((x) => repo.listApplications({ offerId: x.id })))).flat();
  const picked = apps.filter((a) => a.stage === "selected").slice(0, 6);
  const designers = new Map((await repo.listProfiles([...new Set(apps.map((a) => a.designer_id))])).map((p) => [p.id, p]));
  const pickedWorks = await toWorkCards((await Promise.all(picked.map((a) => (a.work_ids[0] ? repo.getWork(a.work_ids[0]) : null)))).filter((w): w is NonNullable<typeof w> => !!w));
  const collabs = picked.flatMap((a) => {
    const d = designers.get(a.designer_id);
    const w = pickedWorks.find((x) => x.id === a.work_ids[0]);
    const off = allOffers.find((x) => x.id === a.offer_id);
    return d && w ? [{ id: a.id, title: off?.title_uz ?? w.title, work: w, designer: { full_name: d.full_name, avatar_url: d.avatar_url, handle: d.handle } }] : [];
  });
  const designersWorked = new Set(apps.filter((a) => a.stage === "selected" || a.stage === "interview").map((a) => a.designer_id)).size;
  return ok({
    org: o, news, isMember, viewer: viewer ? { role: viewer.role } : null, ownerId: owner?.user_id ?? null, followed, followers, offers,
    team, collabs, stats: { applications: apps.length, designersWorked, offersTotal: allOffers.length },
  });
};

// ---------- auth / onboarding ----------

const signIn = async (q: PageQuery) => {
  if (await getSessionUser()) return go(safeNext(q.next) ?? "/studio");
  const quickEmail = process.env.NODE_ENV === "development" && !supabaseEnabled() ? process.env.LOCAL_QUICK_EMAIL : undefined;
  return ok({ stats: await getRepo().countPlatform(), quickEmail });
};

const newProfile = async (q: PageQuery) => {
  const role = q.rol === "biznes" ? "business" : "designer";
  const next = safeNext(q.next);
  const user = await getSessionUser();
  if (!user) return go(`/kirish?next=${encodeURIComponent("/profil/yangi")}`);
  const repo = getRepo();
  const existing = await repo.getProfile(user.id);
  if (existing) {
    if (existing.role === "business" && !(await repo.listMemberships(user.id)).length) return go("/tashkilot/yangi");
    return go(next ?? (existing.role === "business" ? "/takliflar" : "/studio"));
  }
  const suggested = (user.email?.split("@")[0] ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24).padEnd(3, "0");
  const after = role === "business" ? "/tashkilot/yangi" : `/profil/ishlar?next=${encodeURIComponent(next ?? "/studio")}`;
  return ok({ role: role as "business" | "designer", suggested, after });
};

const firstWorks = async (q: PageQuery) => {
  const next = safeNext(q.next) ?? "/studio";
  const profile = await viewerOrNull();
  if (!profile) return go(`/kirish?next=${encodeURIComponent("/profil/ishlar")}`);
  if (profile.role !== "designer") return go(next);
  return ok({ next, handle: profile.handle });
};

const newOrg = async () => {
  const profile = await needProfile("/tashkilot/yangi");
  if (isResult(profile)) return profile;
  if (profile.role !== "business") return go("/studio");
  const repo = getRepo();
  const [m] = await repo.listMemberships(profile.id);
  if (m) {
    const o = await repo.getOrg(m.org_id);
    if (o) return go(`/t/${o.slug}`);
  }
  return ok({});
};

// ---------- studio ----------

const ideas = async (q: PageQuery) => {
  const me = await needProfile("/studio/goya");
  if (isResult(me)) return me;
  const repo = getRepo();
  const works = (await repo.listWorksByOwner(me.id)).filter(w => w.owner_id === me.id && w.status === "draft");
  const versions = await repo.listVersionsByIds(works.flatMap(w => w.cover_version_id ? [w.cover_version_id] : []));
  const ids = new Set(versions.filter(v => v.params?.idea).map(v => v.work_id));
  const drafts = works.filter(w => ids.has(w.id)).map(({ id, title }) => ({ id, title }));
  const selected = works.find(w => w.id === q.work && ids.has(w.id));
  return ok({ demo: isDemoMode(), drafts, detail: selected ? await toWorkDetail(selected) : null });
};

const studio = async (q: PageQuery) => {
  const profile = await needProfile("/studio");
  if (isResult(profile)) return profile;
  const repo = getRepo();
  const contest = q.for_offer ? await repo.getOffer(q.for_offer) : null;
  const works = await toWorkCards(await repo.listWorksByOwner(profile.id));
  return ok({
    firstName: profile.full_name.split(" ")[0],
    contest: contest?.type === "contest" && contest.status === "open" ? { id: contest.id, title_uz: contest.title_uz } : null,
    works,
  });
};

const editor = async (q: PageQuery) => {
  const workId = q.workId ?? "";
  const profile = await needProfile(`/studio/${workId}`);
  if (isResult(profile)) return profile;
  if (!/^[0-9a-f-]{36}$/.test(workId)) return missing();
  const w = await getRepo().getWork(workId);
  if (!w || (w.owner_id !== profile.id && !(w.collaborators ?? []).includes(profile.id))) return missing();
  return ok({ detail: await toWorkDetail(w) });
};

// ---------- messages ----------

const messages = async () => {
  const me = await needProfile("/xabarlar");
  if (isResult(me)) return me;
  return ok({ items: await conversationsFor(me.id) });
};

const chat = async (q: PageQuery) => {
  const id = q.id ?? "";
  const me = await needProfile(`/xabarlar/${id}`);
  if (isResult(me)) return me;
  const repo = getRepo();
  const c = await repo.getConversation(id);
  const members = c ? await repo.listConversationMembers(id) : [];
  if (!c || !members.some((m) => m.user_id === me.id)) return missing();
  await repo.markRead(id, me.id);
  const [items, initial, works] = await Promise.all([
    conversationsFor(me.id),
    repo.listMessages(id, { limit: 50 }).then(hydrateMessages),
    me.role === "designer" ? repo.listWorksByOwner(me.id, { publishedOnly: true }).then(toWorkCards) : Promise.resolve([]),
  ]);
  return ok({
    id,
    meId: me.id,
    items,
    title: items.find((x) => x.id === id)?.title ?? "Suhbat",
    initial: plain(initial) as unknown as ChatMessage[],
    myWorks: works.map((w) => ({ id: w.id, slug: w.slug, title: w.title, cover_url: w.cover_url })),
  });
};

// ---------- offers ----------

const offers = async (q: PageQuery) => {
  const profile = await needProfile("/takliflar");
  if (isResult(profile)) return profile;
  const repo = getRepo();
  if (profile.role === "business") {
    const [m] = await repo.listMemberships(profile.id);
    const list = m ? await withOrgs(await repo.listOffers({ orgId: m.org_id })) : [];
    return ok({ kind: "business" as const, hasOrg: !!m, offers: list });
  }
  const tab = q.tab === "hammasi" ? "hammasi" : q.tab === "javoblar" ? "javoblar" : "mos";
  const matches = await repo.listOfferMatches({ designerId: profile.id });
  const mmap = new Map(matches.map((m) => [m.offer_id, m]));
  const apps = await repo.listApplications({ designerId: profile.id });
  let list =
    tab === "mos"
      ? await repo.listOffers({ ids: matches.map((m) => m.offer_id), status: ["open"] })
      : tab === "javoblar"
        ? await repo.listOffers({ ids: apps.map((a) => a.offer_id) })
        : await repo.listOffers({ status: ["open"] });
  if (tab === "mos") list = list.sort((a, b) => (mmap.get(b.id)?.score ?? 0) - (mmap.get(a.id)?.score ?? 0));
  const cards = await withOrgs(list);
  const appBy = new Map(apps.map((a) => [a.offer_id, a]));
  return ok({
    kind: "designer" as const,
    tab: tab as "mos" | "hammasi" | "javoblar",
    offers: cards.map((o) => ({ offer: o, score: mmap.get(o.id)?.score ?? null, why: mmap.get(o.id)?.why_uz ?? null, stage: appBy.get(o.id)?.stage ?? null })),
  });
};

const newOffer = async (q: PageQuery) => {
  const profile = await needProfile("/takliflar/yangi");
  if (isResult(profile)) return profile;
  if (profile.role !== "business") return go("/takliflar");
  if (!(await getRepo().listMemberships(profile.id)).length) return go("/tashkilot/yangi");
  const type: OfferType = (OFFER_TYPES as readonly string[]).includes(String(q.tur)) ? (q.tur as OfferType) : "freelance";
  return ok({ type });
};

const offer = async (q: PageQuery) => {
  const repo = getRepo();
  const o = await repo.getOffer(q.id ?? "");
  if (!o) return missing();
  const user = await getSessionUser();
  const members = await repo.listOrgMembers(o.org_id);
  const isMember = !!user && members.some((m) => m.user_id === user.id);
  if (o.status === "draft" && !isMember) return missing();
  const [dto] = await withOrgs([o]);
  const matches = isMember ? await repo.listOfferMatches({ offerId: o.id }) : [];
  const viewer = user ? await getCurrentProfile() : null;
  const isDesigner = viewer?.role === "designer";
  const myMatch = isDesigner ? ((await repo.listOfferMatches({ designerId: viewer.id })).find((m) => m.offer_id === o.id) ?? null) : null;
  const myApp = isDesigner ? ((await repo.listApplications({ offerId: o.id, designerId: viewer.id }))[0] ?? null) : null;
  const myWorks = isDesigner && !myApp ? await toWorkCards(await repo.listWorksByOwner(viewer.id, { publishedOnly: true })) : [];
  const responses = isMember && viewer ? await buildResponses(viewer, o) : null;
  const profiles = new Map((await repo.listProfiles(matches.map((m) => m.designer_id))).map((p) => [p.id, p]));
  return ok({
    offer: dto,
    isMember,
    isDesigner,
    myMatch: myMatch ? { score: myMatch.score, why_uz: myMatch.why_uz } : null,
    myStage: myApp?.stage ?? null,
    myWorks: myWorks.map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url })),
    responses: responses ? plain(responses.responses) : null,
    summary: responses?.summary?.summary_uz ?? null,
    matches: matches.flatMap((m) => {
      const p = profiles.get(m.designer_id);
      return p ? [{ designer_id: m.designer_id, score: m.score, why_uz: m.why_uz, handle: p.handle, full_name: p.full_name, avatar_url: p.avatar_url, city: p.city }] : [];
    }),
  });
};

// ---------- community ----------

const FEED_FILTERS: FeedFilter[] = ["all", "following", "seeking", "wip"];
const community = async (q: PageQuery) => {
  const viewer = await viewerOrNull();
  const repo = getRepo();
  const news = q.filter === "news";
  const filter = FEED_FILTERS.find((f) => f === q.filter) ?? "all";
  const posts = news ? await hydratePosts(viewer, await repo.listPosts({ kinds: ["news"], limit: 30 })) : await feed(viewer, filter);
  const [rooms, contests, suggestions, myWorks] = await Promise.all([
    roomsOverview(viewer),
    withOrgs(await repo.listOffers({ type: "contest", status: ["open"] })),
    viewer?.role === "designer" ? collaboratorSuggestions(viewer) : Promise.resolve([]),
    viewer?.role === "designer" ? repo.listWorksByOwner(viewer.id, { publishedOnly: true }).then(toWorkCards) : Promise.resolve([]),
  ]);
  const c = contests[0];
  return ok({
    news,
    filter,
    meId: viewer?.id ?? null,
    posts: plain(posts),
    rooms: rooms.slice(0, 4).map((r) => ({ id: r.id, slug: r.slug, members: r.members, title: r.title })),
    contest: c ? { id: c.id, title_uz: c.title_uz, prize_uz: c.prize_uz, orgName: c.org?.name ?? null } : null,
    suggestions: suggestions.map((s) => ({ id: s.id, why_uz: s.why_uz, profile: { full_name: s.profile.full_name, avatar_url: s.profile.avatar_url, handle: s.profile.handle } })),
    myWorks: myWorks.map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url })),
  });
};

const rooms = async () => ok({ rooms: await roomsOverview(await viewerOrNull()) });

const room = async (q: PageQuery) => {
  const slug = q.slug ?? "";
  const repo = getRepo();
  const r = await repo.getConversationBySlug(slug);
  if (!r || r.kind !== "room") return missing();
  const viewer = await viewerOrNull();
  const members = await repo.listConversationMembers(r.id);
  const joined = !!viewer && members.some((m) => m.user_id === viewer.id);
  const [msgs, pinnedWorks, memberProfiles, myWorks] = await Promise.all([
    joined ? repo.listMessages(r.id, { limit: 50 }).then(hydrateMessages) : Promise.resolve([]),
    toWorkCards((await Promise.all((r.pinned?.work_ids ?? []).map((id) => repo.getWork(id)))).filter((w): w is NonNullable<typeof w> => !!w && w.status === "published")),
    repo.listProfiles(members.map((m) => m.user_id)),
    joined && viewer?.role === "designer" ? repo.listWorksByOwner(viewer.id, { publishedOnly: true }).then(toWorkCards) : Promise.resolve([]),
  ]);
  if (joined) await repo.markRead(r.id, viewer!.id);
  return ok({
    slug,
    room: { id: r.id, title_uz: r.title_uz, description_uz: r.description_uz, pinned: r.pinned ?? null },
    memberCount: members.length,
    viewer: viewer ? { id: viewer.id, role: viewer.role } : null,
    joined,
    messages: plain(msgs) as unknown as ChatMessage[],
    pinnedWorks,
    partners: viewer ? memberProfiles.filter((p) => p.id !== viewer.id && p.role === "designer").map((p) => ({ id: p.id, full_name: p.full_name })) : [],
    members: memberProfiles.slice(0, 12).map((p) => ({ id: p.id, full_name: p.full_name, avatar_url: p.avatar_url, handle: p.handle, title: p.specialties?.[0] ?? null })),
    myWorks: myWorks.map((w) => ({ id: w.id, slug: w.slug, title: w.title, cover_url: w.cover_url })),
  });
};

const contests = async () => {
  const list = await withOrgs(await getRepo().listOffers({ type: "contest", status: ["open", "judged"] }));
  return ok({ contests: list });
};

const CONTEST_TABS = ["ishlar", "reyting", "mening"] as const;
const contest = async (q: PageQuery) => {
  const id = q.id ?? "";
  const tab = CONTEST_TABS.find((t) => t === q.tab) ?? "ishlar";
  const repo = getRepo();
  const o = await repo.getOffer(id);
  if (!o || o.type !== "contest" || o.status === "draft") return missing();
  const [orgRow, members, apps, viewer] = await Promise.all([repo.getOrg(o.org_id), repo.listOrgMembers(o.org_id), repo.listApplications({ offerId: id }), viewerOrNull()]);
  const isMember = !!viewer && members.some((m) => m.user_id === viewer.id);
  const designers = await repo.listProfiles(apps.map((a) => a.designer_id));
  const works = await toWorkCards((await Promise.all(apps.flatMap((a) => a.work_ids).map((w) => repo.getWork(w)))).filter((w): w is NonNullable<typeof w> => !!w));
  const myVotes = viewer ? await repo.listVotes({ offerId: id, voterId: viewer.id }) : [];
  const myScores = isMember ? (await repo.listJudgeScores(apps.map((a) => a.id))).filter((s) => s.judge_id === viewer!.id) : [];
  const judges = await repo.listProfiles(members.map((m) => m.user_id));
  const myMatch = viewer?.role === "designer" ? (await repo.listOfferMatches({ designerId: viewer.id })).find((m) => m.offer_id === id) : null;
  const myApp = viewer ? apps.find((a) => a.designer_id === viewer.id) : null;
  const myWorks = viewer?.role === "designer" && !myApp ? await toWorkCards(await repo.listWorksByOwner(viewer.id, { publishedOnly: true })) : [];
  // design v2 score cards: average judge score per entry (public once given, like the final result)
  const allScores = await repo.listJudgeScores(apps.map((a) => a.id));
  const avg = new Map<string, number>();
  for (const a of apps) {
    const xs = allScores.filter((s) => s.application_id === a.id).map((s) => s.score);
    if (xs.length) avg.set(a.id, xs.reduce((x, y) => x + y, 0) / xs.length);
  }
  const entry = (a: Application) => ({ id: a.id, designer_id: a.designer_id, work_ids: a.work_ids, vote_count: a.vote_count, final_score: a.final_score ?? null, judge_avg: avg.get(a.id) ?? null });
  return ok({
    id,
    tab,
    offer: { title_uz: o.title_uz, brief: o.brief, status: o.status, prize_uz: o.prize_uz, judge_weight: o.judge_weight, submissions_close_at: o.submissions_close_at, deadline: o.deadline },
    orgName: orgRow?.name ?? null,
    isMember,
    viewer: viewer ? { id: viewer.id, role: viewer.role } : null,
    apps: apps.map(entry),
    designers: designers.map((p) => ({ id: p.id, full_name: p.full_name, avatar_url: p.avatar_url })),
    works,
    myVoteIds: myVotes.map((v) => v.application_id),
    myScores: myScores.map((s) => ({ application_id: s.application_id, score: s.score })),
    judges: judges.map((j) => ({ id: j.id, full_name: j.full_name, avatar_url: j.avatar_url })),
    myMatchScore: myMatch?.score ?? null,
    hasApplied: !!myApp,
    myWorks: myWorks.map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url })),
  });
};

// ---------- fair ----------

const fairs = async () => {
  const events = await getRepo().listEvents();
  if (events.length === 1) return go(`/yarmarka/${events[0].slug}`);
  return ok({ events: events.map((e) => ({ id: e.id, slug: e.slug, title_uz: e.title_uz, starts_at: e.starts_at, venue_uz: e.venue_uz })) });
};

const fair = async (q: PageQuery) => {
  const repo = getRepo();
  const event = await repo.getEventBySlug(q.slug ?? "");
  if (!event) return missing();
  const viewer = await viewerOrNull();
  const [participants, slots, openOffers] = await Promise.all([repo.listParticipants(event.id), repo.listSlots(event.id), repo.listOffers({ status: ["open"] })]);
  const orgIds = [...new Set(participants.filter((p) => p.role === "business" && p.org_id).map((p) => p.org_id!))];
  const orgs = await repo.listOrgs(orgIds);
  const recs = viewer?.role === "designer" ? await recommendBusinesses(viewer, event) : [];
  return ok({
    event,
    viewerRole: viewer?.role ?? null,
    registered: !!viewer && participants.some((p) => p.profile_id === viewer.id),
    orgs,
    designerCount: participants.filter((p) => p.role === "designer").length,
    openOfferCount: openOffers.filter((o) => orgIds.includes(o.org_id)).length,
    recs: plain(recs),
    mine: viewer ? slots.filter((s) => s.booked_by === viewer.id).map((s) => ({ id: s.id, starts_at: s.starts_at, org_id: s.org_id })) : [],
  });
};

export const LOADERS = {
  header,
  home,
  katalog,
  work,
  "handle-link": handleLink,
  designer,
  org,
  "sign-in": signIn,
  "new-profile": newProfile,
  "first-works": firstWorks,
  "new-org": newOrg,
  studio,
  ideas,
  editor,
  messages,
  chat,
  offers,
  "new-offer": newOffer,
  offer,
  community,
  rooms,
  room,
  contests,
  contest,
  fairs,
  fair,
} satisfies Record<string, (q: PageQuery) => Promise<PageResult<unknown>>>;

export type PageName = keyof typeof LOADERS;
export type PageDataOf<N extends PageName> = Data<(typeof LOADERS)[N]>;
