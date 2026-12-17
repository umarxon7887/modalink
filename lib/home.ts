import "server-only";
/**
 * Signed-in home dashboard ("Bosh sahifa", docs/bosh-sahifa/TUZILMA.md): what a designer or a
 * business should do today. Built only from existing tables — no new columns.
 */
import { conversationsFor } from "@/lib/chat";
import { creditsLeft, DAILY_LIMIT, todayIso } from "@/lib/credits";
import { getRepo } from "@/lib/data";
import { toWorkCards } from "@/lib/data/dto";
import type { Application, ApplicationStage, Offer, Profile, Work } from "@/lib/data/types";

const DAY = 86400_000;
const dayIso = (offset: number, now = new Date()) => todayIso(new Date(now.getTime() - offset * DAY));
const daysLeft = (iso: string | null, now = new Date()) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / DAY)) : null);

const STAGE_UZ: Record<ApplicationStage, string> = { new: "Yuborildi", reviewed: "Ko'rildi", interview: "Suhbatga taklif", selected: "Tanlandi", rejected: "Rad etildi" };

/** Draft stage shown on "Davom ettiring": editor mode first, else the kind of the current version. */
function draftStage(w: Work, kind: string | undefined) {
  if (w.last_mode === "lekalo") return { label: "Lekalo", next: "Bichimni yakunlang", progress: 45 };
  if (w.last_mode === "ai" || kind === "render" || kind === "edit") return { label: "AI render", next: "Variantlardan birini tanlang", progress: 65 };
  if (kind === "variant" || kind === "fabric") return { label: "Variantlar", next: "Portfolioga chiqarish qoldi", progress: 85 };
  return { label: "Eskiz", next: "Render qilishga tayyor", progress: 30 };
}

async function nextFair(now = new Date()) {
  const events = await getRepo().listEvents();
  const upcoming = events.filter((e) => e.starts_at && e.starts_at >= now.toISOString()).sort((a, b) => a.starts_at!.localeCompare(b.starts_at!));
  const e = upcoming[0] ?? null;
  return e ? { slug: e.slug, title: e.title_uz ?? "Yarmarka", starts_at: e.starts_at, venue: e.venue_uz, registration_open: e.registration_open, id: e.id } : null;
}

async function inbox(userId: string) {
  const items = await conversationsFor(userId, ["direct", "offer", "room"]);
  return { unread: items.reduce((s, c) => s + c.unread, 0), items: items.slice(0, 3) };
}

// ---------------------------------------------------------------- designer

export async function designerHome(me: Profile) {
  const repo = getRepo();
  const now = new Date();
  const [all, matches, apps, follows, mail, fair, rooms] = await Promise.all([
    repo.listWorksByOwner(me.id),
    repo.listOfferMatches({ designerId: me.id }),
    repo.listApplications({ designerId: me.id }),
    repo.listFollows({ profileId: me.id }),
    inbox(me.id),
    nextFair(now),
    repo.listRooms(),
  ]);
  const mine = all.filter((w) => w.owner_id === me.id);
  const published = mine.filter((w) => w.status === "published");

  // Davom ettiring: three most recently touched drafts
  const draftsRaw = mine.filter((w) => w.status === "draft").sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 3);
  const [draftCards, draftVersions] = await Promise.all([toWorkCards(draftsRaw), repo.listVersionsByIds(draftsRaw.flatMap((w) => (w.current_version_id ? [w.current_version_id] : [])))]);
  const kindOf = new Map(draftVersions.map((v) => [v.work_id, v.kind]));
  const drafts = draftCards.map((c, i) => ({ id: c.id, title: c.title, cover_url: c.cover_url, updated_at: draftsRaw[i].updated_at, ...draftStage(draftsRaw[i], kindOf.get(c.id)) }));

  // Siz uchun takliflar: open offers the matcher picked, best first, without the ones already answered
  const applied = new Set(apps.map((a) => a.offer_id));
  const openMatched = await repo.listOffers({ ids: matches.map((m) => m.offer_id), status: ["open"] });
  const mBy = new Map(matches.map((m) => [m.offer_id, m]));
  const offerList = openMatched.filter((o) => !applied.has(o.id)).sort((a, b) => (mBy.get(b.id)?.score ?? 0) - (mBy.get(a.id)?.score ?? 0)).slice(0, 3);
  const orgs = new Map((await repo.listOrgs([...new Set([...offerList.map((o) => o.org_id)])])).map((o) => [o.id, o]));
  const offers = offerList.map((o) => ({
    id: o.id, title: o.title_uz, type: o.type, budget_uzs: o.budget_uzs, prize_uz: o.prize_uz, days_left: daysLeft(o.submissions_close_at ?? o.deadline, now),
    score: mBy.get(o.id)?.score ?? 0, why: mBy.get(o.id)?.why_uz ?? null,
    org: orgs.get(o.org_id) ? { name: orgs.get(o.org_id)!.name, logo_url: orgs.get(o.org_id)!.logo_url } : null,
  }));

  // Arizalarim
  const appOffers = new Map((await repo.listOffers({ ids: apps.map((a) => a.offer_id) })).map((o) => [o.id, o]));
  const appOrgs = new Map((await repo.listOrgs([...new Set([...appOffers.values()].map((o) => o.org_id))])).map((o) => [o.id, o]));
  const count = (s: ApplicationStage) => apps.filter((a) => a.stage === s).length;
  const applications = {
    funnel: [
      { label: "Yuborildi", value: apps.filter((a) => a.stage !== "rejected").length },
      { label: "Ko'rildi", value: count("reviewed") + count("interview") + count("selected") },
      { label: "Suhbat", value: count("interview") + count("selected") },
      { label: "Tanlandi", value: count("selected") },
    ],
    recent: [...apps].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3).map((a) => {
      const o = appOffers.get(a.offer_id);
      return { id: a.id, offer_id: a.offer_id, org: (o && appOrgs.get(o.org_id)?.name) ?? o?.title_uz ?? "Taklif", stage: a.stage, stage_uz: STAGE_UZ[a.stage], created_at: a.created_at };
    }),
  };

  // Profil kuchi
  const checklist = [
    { label: "Profil rasmi", done: !!me.avatar_url, href: `/d/${me.handle}?tahrir=1` },
    { label: "Shahar va mutaxassislik", done: !!me.city && me.specialties.length > 0, href: `/d/${me.handle}?tahrir=1` },
    { label: "Kamida 6 ta chop etilgan ish", done: published.length >= 6, href: "/studio" },
    { label: "\u201CIshga tayyor\u201D holati", done: me.open_to.length > 0, href: `/d/${me.handle}?tahrir=1` },
    { label: "Ta'lim: maktab va bitirish yili", done: !!me.school && !!me.grad_year, href: `/d/${me.handle}?tahrir=1` },
    { label: "Bog'lanish havolasi", done: !!me.contact_url, href: `/d/${me.handle}?tahrir=1` },
  ];
  const strength = Math.round((checklist.filter((c) => c.done).length / checklist.length) * 100);

  // Portfolio · 7 kun: views per day from cumulative "since" counts
  const ids = new Set(published.map((w) => w.id));
  const sum = (m: Map<string, number>) => [...m].reduce((s, [k, v]) => s + (ids.has(k) ? v : 0), 0);
  const cum = await Promise.all(Array.from({ length: 15 }, (_, i) => repo.viewCountsSince(dayIso(i, now)).then(sum)));
  // cum[i] = views since i days ago; oldest → today
  const daily = [6, 5, 4, 3, 2, 1, 0].map((i) => (i === 0 ? cum[0] : cum[i] - cum[i - 1]));
  const views7 = cum[6];
  const viewsPrev = cum[13] - cum[6];
  const [saves7m, saves14m] = await Promise.all([repo.saveCountsSince(new Date(now.getTime() - 7 * DAY).toISOString()), repo.saveCountsSince(new Date(now.getTime() - 14 * DAY).toISOString())]);
  const saves7 = sum(saves7m);
  const savesPrev = sum(saves14m) - saves7;
  const followerProfiles = await repo.listProfiles(follows.map((f) => f.follower_id));
  const bizFollowers = followerProfiles.filter((p) => p.role === "business");
  const bizOrgs = (await Promise.all(bizFollowers.slice(0, 3).map(async (p) => {
    const [m] = await repo.listMemberships(p.id);
    return m ? repo.getOrg(m.org_id) : null;
  }))).filter((o) => !!o).map((o) => ({ name: o!.name, logo_url: o!.logo_url }));

  // Hamjamiyat: the open contest closing soonest + the liveliest idea room
  const contests = (await repo.listOffers({ type: "contest", status: ["open"] })).sort((a, b) => (a.submissions_close_at ?? a.deadline ?? "9").localeCompare(b.submissions_close_at ?? b.deadline ?? "9"));
  const c = contests[0];
  const contest = c
    ? { id: c.id, title: c.title_uz, prize: c.prize_uz, days_left: daysLeft(c.submissions_close_at ?? c.deadline, now), entries: (await repo.listApplications({ offerId: c.id })).length, banner: c.banner_path ? ((await repo.fileUrls([c.banner_path]))[c.banner_path] ?? null) : null, org: (await repo.getOrg(c.org_id))?.name ?? null, applied: applied.has(c.id) }
    : null;
  const room = rooms.sort((a, b) => (b.last_message_at ?? "").localeCompare(a.last_message_at ?? ""))[0];
  const roomInfo = room ? { slug: room.slug, title: room.title_uz ?? room.slug ?? "Xona", members: (await repo.listConversationMembers(room.id)).length } : null;

  return {
    kind: "designer" as const,
    firstName: me.full_name.split(" ")[0],
    handle: me.handle,
    credits: { left: creditsLeft(me.credits_used_today, me.credits_reset_at), limit: DAILY_LIMIT },
    drafts,
    offers,
    applications,
    profile: { strength, checklist },
    stats: { views7, viewsPrev, saves7, savesPrev, followers: follows.length, bizFollowers: bizFollowers.length, daily, orgs: bizOrgs },
    contest,
    room: roomInfo,
    mail,
    fair: fair ? { slug: fair.slug, title: fair.title, starts_at: fair.starts_at, venue: fair.venue, registration_open: fair.registration_open } : null,
  };
}

// ---------------------------------------------------------------- business

export async function businessHome(me: Profile) {
  const repo = getRepo();
  const now = new Date();
  const [m] = await repo.listMemberships(me.id);
  const org = m ? await repo.getOrg(m.org_id) : null;
  const firstName = me.full_name.split(" ")[0];
  if (!org) return { kind: "business" as const, firstName, org: null };

  const [offersAll, mail, fair] = await Promise.all([repo.listOffers({ orgId: org.id }), inbox(me.id), nextFair(now)]);
  const active = offersAll.filter((o) => o.status === "open" || o.status === "in_progress");
  const appsBy = new Map<string, Application[]>(await Promise.all(offersAll.map(async (o) => [o.id, await repo.listApplications({ offerId: o.id })] as const)));
  const allApps = [...appsBy.values()].flat();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
  const yesterday = new Date(now.getTime() - DAY).toISOString();

  const kpis = {
    active: active.length,
    closingSoon: active.filter((o) => (daysLeft(o.submissions_close_at ?? o.deadline, now) ?? 99) <= 3).length,
    fresh: allApps.filter((a) => a.stage === "new").length,
    freshDay: allApps.filter((a) => a.stage === "new" && a.created_at >= yesterday).length,
    interviews: allApps.filter((a) => a.stage === "interview").length,
    unread: mail.unread,
    selected: allApps.filter((a) => a.stage === "selected").length,
    selectedMonth: allApps.filter((a) => a.stage === "selected" && a.created_at >= monthStart).length,
  };

  const offerRows = active.slice(0, 4).map((o) => {
    const a = appsBy.get(o.id) ?? [];
    const st = (s: ApplicationStage) => a.filter((x) => x.stage === s).length;
    return { id: o.id, title: o.title_uz, type: o.type, days_left: daysLeft(o.submissions_close_at ?? o.deadline, now), stages: [st("new"), st("reviewed"), st("interview"), st("selected")], fresh: st("new"), noBudget: o.type !== "contest" && o.budget_uzs == null };
  });
  const tipOffer = offerRows.find((r) => r.noBudget);

  // AI tavsiyasi: best matched designers across active offers who have not applied yet
  const matchRows = (await Promise.all(active.map((o) => repo.listOfferMatches({ offerId: o.id })))).flat();
  const appliedBy = new Set(allApps.map((a) => `${a.offer_id}:${a.designer_id}`));
  const best = new Map<string, (typeof matchRows)[number]>();
  for (const r of matchRows) if (!appliedBy.has(`${r.offer_id}:${r.designer_id}`) && (best.get(r.designer_id)?.score ?? -1) < r.score) best.set(r.designer_id, r);
  const top = [...best.values()].sort((a, b) => b.score - a.score).slice(0, 4);
  const topProfiles = new Map((await repo.listProfiles(top.map((t) => t.designer_id))).map((p) => [p.id, p]));
  const recommended = top.flatMap((t) => {
    const p = topProfiles.get(t.designer_id);
    return p ? [{ handle: p.handle, name: p.full_name, avatar_url: p.avatar_url, city: p.city, open: p.open_to.length > 0, score: t.score, why: t.why_uz, offer: active.find((o) => o.id === t.offer_id)?.title_uz ?? null }] : [];
  });

  // Yangi javoblar with up to 3 attached works
  const freshApps = allApps.filter((a) => a.stage === "new").sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 3);
  const freshProfiles = new Map((await repo.listProfiles(freshApps.map((a) => a.designer_id))).map((p) => [p.id, p]));
  const responses = await Promise.all(
    freshApps.map(async (a) => {
      const works = (await Promise.all(a.work_ids.slice(0, 3).map((id) => repo.getWork(id)))).filter((w): w is Work => !!w);
      const p = freshProfiles.get(a.designer_id);
      return { id: a.id, offer_id: a.offer_id, offer: offersAll.find((o) => o.id === a.offer_id)?.title_uz ?? "", created_at: a.created_at, designer: p ? { name: p.full_name, handle: p.handle, avatar_url: p.avatar_url } : null, works: (await toWorkCards(works)).map((w) => ({ id: w.id, title: w.title, cover_url: w.cover_url })) };
    }),
  );

  const participants = fair ? await repo.listParticipants(fair.id) : [];
  const contests = offersAll.filter((o: Offer) => o.type === "contest" && o.status !== "draft").slice(0, 2).map((o) => ({ id: o.id, title: o.title_uz, entries: appsBy.get(o.id)?.length ?? 0, closes: o.submissions_close_at ?? o.deadline }));

  return {
    kind: "business" as const,
    firstName,
    org: { name: org.name, slug: org.slug, logo_url: org.logo_url },
    kpis,
    offers: offerRows,
    tip: tipOffer ? { title: tipOffer.title, id: tipOffer.id } : null,
    recommended,
    responses,
    fair: fair ? { slug: fair.slug, title: fair.title, starts_at: fair.starts_at, venue: fair.venue, registered: participants.some((p) => p.org_id === org.id), designers: participants.filter((p) => p.role === "designer").length } : null,
    contests,
  };
}

export type DesignerHome = Awaited<ReturnType<typeof designerHome>>;
export type BusinessHome = Awaited<ReturnType<typeof businessHome>>;
