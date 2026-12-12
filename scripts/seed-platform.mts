/**
 * Platform seed (spec §6 "Seed (kengaytirish)"): 5 fictional organizations, 6 open offers (+ the demo
 * offer gets 9 responses), 1 active contest with 8 entries and votes, 4 idea rooms with messages,
 * 10 posts (1 poll, 2 news). Fictional names only. Idempotent: skipped when "atlas-moda" exists.
 */
import { demoStructureBrief } from "../lib/ai/demo.ts";
import { getRepo } from "../lib/data/index.ts";
import { localUserId } from "../lib/data/local-id.ts";
import type { Profile } from "../lib/data/types.ts";
import { keywordsFromTags, matchDesigners } from "../lib/match-service.ts";
import type { OfferType } from "../lib/schemas/platform.ts";
import { supabaseEnabled } from "../lib/supabase/env.ts";
import { adminClient } from "../lib/supabase/server.ts";

const repo = getRepo();
process.env.DEMO_DELAY_MS = "0";

async function userId(email: string): Promise<string> {
  if (!supabaseEnabled()) return localUserId(email);
  const sb = adminClient();
  const { data } = await sb.auth.admin.createUser({ email, email_confirm: true });
  if (data.user) return data.user.id;
  const list = await sb.auth.admin.listUsers({ perPage: 1000 });
  return list.data.users.find((u) => u.email === email)!.id;
}

const ORGS = [
  { slug: "atlas-moda", name: "Atlas Moda", kind: "brand", city: "Toshkent", founded_year: 2016, size: "50–100", verified: true, owner: "Akmal Yo'ldoshev",
    description_uz: "Milliy naqshlarni zamonaviy ayollar kiyimida qayta talqin qiladigan toshkentlik brend. Adras va atlasdan kundalik ko'ylak va choponlar.",
    looking_for_uz: "Milliy naqshni minimal siluet bilan uyg'unlashtira oladigan yosh dizaynerlar.", tags: ["womenswear", "national patterns", "adras"] },
  { slug: "nur-textile", name: "Nur Textile", kind: "factory", city: "Namangan", founded_year: 2009, size: "200+", verified: true, owner: "Bahrom Nurmatov",
    description_uz: "Trikotaj va paxta matolar fabrikasi. Kichik brendlar uchun buyurtma asosida tikamiz.", looking_for_uz: "Texnik eskiz va tech pack tayyorlay oladigan konstruktorlar.", tags: ["factory", "knitwear", "cotton"] },
  { slug: "urban-bukhara", name: "Urban Bukhara", kind: "brand", city: "Buxoro", founded_year: 2021, size: "10–50", verified: true, owner: "Laylo Ergasheva",
    description_uz: "Buxoro ko'chalaridan ilhomlangan streetwear brendi.", looking_for_uz: "Streetwear va grafik print bo'yicha dizaynerlar.", tags: ["streetwear", "prints"] },
  { slug: "silk-kokand", name: "Silk Kokand", kind: "atelier", city: "Farg'ona", founded_year: 2012, size: "10–50", verified: true, owner: "Dilshod Qo'qonov",
    description_uz: "Ipak va atlasdan kechki liboslar tikadigan atelye.", looking_for_uz: "Kechki libos va klassik bichimni yaxshi biladigan dizaynerlar.", tags: ["silk", "eveningwear"] },
  { slug: "ekomoda", name: "EkoModa", kind: "store", city: "Samarqand", founded_year: 2020, size: "1–10", verified: false, owner: "Gulnoza Sattorova",
    description_uz: "Tabiiy matolardan kiyimlar sotadigan Samarqanddagi do'kon.", looking_for_uz: "Zig'ir va paxta bilan ishlaydigan minimalist dizaynerlar.", tags: ["linen", "sustainable", "minimalist"] },
] as const;

const OFFERS: { org: string; type: OfferType; text: string }[] = [
  { org: "atlas-moda", type: "freelance", text: "Bahor uchun milliy naqshli 5 ta ko'ylak eskizi kerak, byudjet 3 mln so'm, 2 hafta" },
  { org: "nur-textile", type: "internship", text: "Trikotaj kurtka uchun texnik eskiz va tech pack, amaliyot 1 oy, Namangan" },
  { org: "urban-bukhara", type: "fulltime", text: "Streetwear kurtka va shim kolleksiyasi uchun doimiy dizayner, byudjet 8 mln so'm oyiga" },
  { org: "silk-kokand", type: "freelance", text: "Ipak kechki ko'ylak eskizlari, 3 ta model, byudjet 2 mln so'm, 10 kun" },
  { org: "ekomoda", type: "freelance", text: "Yozgi zig'ir ko'ylak va shim, minimal uslub, byudjet 1,5 mln so'm, 2 hafta" },
  { org: "atlas-moda", type: "fair", text: "Yosh dizaynerlar yarmarkasida stendimizga milliy naqshli kapsula taqdimoti, 1 oy" },
];

const CONTEST = {
  org: "atlas-moda",
  text: "Bahor kapsulasi tanlovi: milliy naqsh va zamonaviy siluetdagi ko'ylak, 1 ta ish, 3 hafta",
  title: "Bahor kapsulasi: milliy naqsh tanlovi",
  prize: "5 mln so'm + Atlas Moda'da amaliyot",
};

const RESPONSES = [
  { h: "dilnoza-k", price: 2_800_000, days: 12, msg: "Milliy naqsh va adras bilan ko'p ishlaganman — 5 ta eskizni 12 kunda tayyorlayman." },
  { h: "shahzoda-a", price: 3_000_000, days: 14, msg: "Bahorgi adras ko'ylagim shu briefga juda yaqin. Pastel va ko'k-oltin variantlarini taklif qilaman." },
  { h: "malika-r", price: 1_900_000, days: 7, msg: "Minimal siluetni tez beraman: 7 kunda 5 ta eskiz va AI render." },
  { h: "aziza-t", price: 3_200_000, days: 14, msg: "Ipak va adrasni uyg'unlashtirgan klassik variantlar." },
  { h: "nilufar-x", price: 2_500_000, days: 10, msg: "Xorazm naqshlarini zamonaviy ko'ylakka ko'chiraman." },
  { h: "kamola-y", price: 2_200_000, days: 9, msg: "Bel chizig'i va proporsiyaga e'tibor beraman." },
  { h: "sevara-m", price: 2_000_000, days: 10, msg: "Pastel ranglar va zig'ir bilan yengil bahor kolleksiyasi." },
  { h: "jasur-n", price: 1_500_000, days: 6, msg: "Konstruktor sifatida eskiz bilan birga lekalo tayyorlab beraman." },
  { h: "otabek-s", price: 2_100_000, days: 9, msg: "Grafik naqsh va milliy motivlarni aralashtirgan variantlar." },
];

const ROOMS = [
  { slug: "milliy-naqsh", title: "Milliy naqsh", desc: "Adras, atlas, ikat va suzani — zamonaviy kiyimda", palette: ["#1F4E9C", "#C9A227", "#E8D9A8", "#8C2F39"] },
  { slug: "eko-moda", title: "Eko-moda", desc: "Tabiiy matolar, qayta ishlash va sekin moda", palette: ["#C2A385", "#E8D9A8", "#BFE3D0"] },
  { slug: "streetwear-uz", title: "Streetwear UZ", desc: "Ko'cha uslubi va grafik printlar", palette: ["#2B2B2E", "#FFB400", "#3D5AFE"] },
  { slug: "diplom-ishlari", title: "Diplom ishlari", desc: "Bitiruv kolleksiyalari ustida birga ishlaymiz", palette: ["#F4C7C3", "#CFC6EA", "#F5F5F7"] },
];

async function main() {
  if (await repo.getOrgBySlug("atlas-moda")) {
    console.log("platform seed: skip (exists)");
    return;
  }
  const designers = new Map<string, Profile>();
  for (const p of await repo.listDesigners(500)) designers.set(p.handle, p);
  const works = await repo.listPublicWorks(500);
  const worksOf = (id: string) => works.filter((w) => w.owner_id === id);

  const orgIds = new Map<string, { id: string; owner: string }>();
  for (const o of ORGS) {
    const uid = await userId(`${o.slug}@seed.modalink.local`);
    if (!(await repo.getProfile(uid))) await repo.insertProfile({ id: uid, handle: `${o.slug}-team`.slice(0, 30), full_name: o.owner, city: o.city, role: "business" });
    const { owner: _owner, ...data } = o;
    const org = await repo.createOrg({ ...data, tags: [...data.tags], logo_url: null, website: null });
    await repo.addOrgMember({ org_id: org.id, user_id: uid, role: "owner" });
    await repo.addOrgNews(org.id, `${o.name} yangi mavsum uchun yosh dizaynerlar bilan hamkorlik boshladi.`);
    orgIds.set(o.slug, { id: org.id, owner: uid });
  }

  const now = Date.now();
  let demoOfferId = "";
  for (const [i, o] of OFFERS.entries()) {
    const r = await demoStructureBrief(o.text, o.type);
    const org = orgIds.get(o.org)!;
    const offer = await repo.createOffer({
      org_id: org.id, created_by: org.owner, type: o.type, status: "open", title_uz: r.brief.title_uz, raw_request: o.text, brief: r.brief,
      tags: r.tags, tags_uz: r.tags_uz, budget_uzs: r.brief.budget_uzs, deadline: r.brief.deadline, location_uz: r.brief.location_uz,
      embedding: null, prize_uz: null, banner_path: null, judge_weight: 0.6, submissions_close_at: null,
      published_at: new Date(now - (i + 1) * 86400_000).toISOString(),
    });
    if (i === 0) demoOfferId = offer.id;
    const m = await matchDesigners({ profile: null, queryText: r.brief.title_uz, keywordsEn: keywordsFromTags(r.tags), offerType: o.type, limit: 12 });
    await repo.replaceOfferMatches(offer.id, m.map((x) => ({ designer_id: x.designer.id, score: x.score, why_uz: x.why_uz, work_ids: x.works.map((w) => w.id), notified_at: new Date().toISOString() })));
  }

  for (const r of RESPONSES) {
    const d = designers.get(r.h);
    if (!d) continue;
    await repo.createApplication({ offer_id: demoOfferId, designer_id: d.id, message_uz: r.msg, price_uzs: r.price, days: r.days, work_ids: worksOf(d.id).slice(0, 3).map((w) => w.id) });
  }

  const cr = await demoStructureBrief(CONTEST.text, "contest");
  const atlas = orgIds.get(CONTEST.org)!;
  const contest = await repo.createOffer({
    org_id: atlas.id, created_by: atlas.owner, type: "contest", status: "open", title_uz: CONTEST.title, raw_request: CONTEST.text,
    brief: { ...cr.brief, title_uz: CONTEST.title }, tags: cr.tags, tags_uz: cr.tags_uz, budget_uzs: null, deadline: cr.brief.deadline,
    location_uz: "Masofaviy", embedding: null, prize_uz: CONTEST.prize, banner_path: null, judge_weight: 0.6,
    submissions_close_at: new Date(now + 10 * 86400_000).toISOString(), published_at: new Date(now - 2 * 86400_000).toISOString(),
  });
  const cm = await matchDesigners({ profile: null, queryText: CONTEST.title, keywordsEn: keywordsFromTags(cr.tags), offerType: "contest", limit: 12 });
  await repo.replaceOfferMatches(contest.id, cm.map((x) => ({ designer_id: x.designer.id, score: x.score, why_uz: x.why_uz, work_ids: x.works.map((w) => w.id), notified_at: null })));
  const entrants = [...designers.values()].filter((d) => d.handle !== "shahzoda-a").slice(0, 8);
  const entries = [];
  for (const d of entrants) {
    const w = worksOf(d.id)[0];
    if (w) entries.push(await repo.createApplication({ offer_id: contest.id, designer_id: d.id, message_uz: "Tanlov uchun ishim.", price_uzs: null, days: null, work_ids: [w.id] }));
  }
  // the demo designer (Shahzoda) keeps her 3 votes for the live demo
  for (const [i, v] of [...designers.values()].filter((x) => x.handle !== "shahzoda-a").entries()) {
    const picks = entries.filter((e) => e.designer_id !== v.id).filter((_, j) => (i + j) % 3 === 0).slice(0, 3);
    for (const e of picks) await repo.addVote({ offer_id: contest.id, application_id: e.id, voter_id: v.id });
  }
  for (const [i, e] of entries.entries()) await repo.setJudgeScore({ application_id: e.id, judge_id: atlas.owner, score: 5 + ((i * 3) % 6) });

  const members = [...designers.values()];
  for (const [ri, r] of ROOMS.entries()) {
    const ms = members.filter((_, i) => ri === 0 || (i + ri) % 2 === 0);
    const room = await repo.createConversation(
      { kind: "room", slug: r.slug, title_uz: r.title, description_uz: r.desc, offer_id: null, pinned: { work_ids: works.slice(ri * 3, ri * 3 + 6).map((w) => w.id), palette: r.palette }, created_by: ms[0].id },
      ms.map((m) => m.id),
    );
    const lines = [
      "Assalomu alaykum! Bugun qaysi mato bilan ishlayapsizlar?",
      "Men adras qoldiqlaridan kapsula qilmoqchiman — fikringiz?",
      "Zo'r g'oya! Rang palitrasini pin qildim.",
      "Ertaga 19:00 da onlayn eskiz kechasi qilamizmi?",
    ];
    for (const [i, text] of lines.entries()) await repo.addMessage({ conversation_id: room.id, sender_id: ms[i % ms.length].id, kind: "text", body: text, work_ids: null, payload: null });
  }

  const d = [...designers.values()];
  const texts = [
    "Bitiruv kolleksiyamning birinchi eskizlari tayyor. Adras + zig'ir — qanday ko'rinadi?",
    "Bugun Studio'da yashil zig'ir ko'ylakni render qildim, natija kutganimdan yaxshi chiqdi.",
    "Kimdir Namangandagi trikotaj fabrikalari bilan ishlaganmi? Tajriba bilan bo'lishing.",
    "Kechki ipak ko'ylak uchun yeng shakli ustida ishlayapman.",
    "Streetwear printlari uchun Buxoro naqshlaridan ilhom oldim.",
    "Yangi kapsula: 3 ta minimal ko'ylak, bitta palitra.",
  ];
  for (const [i, t] of texts.entries()) {
    const a = d[i % d.length];
    await repo.createPost({ author_id: a.id, kind: "post", body_uz: t, image_paths: [], work_ids: worksOf(a.id).slice(0, i % 2 ? 1 : 2).map((w) => w.id), poll: null });
  }
  await repo.createPost({ author_id: d[1].id, kind: "seeking_partner", body_uz: "Milliy naqsh bo'yicha kuchliman, minimal siluet qiladigan hamkor izlayapman — birgalikda tanlovga topshiramiz.", image_paths: [], work_ids: [], poll: null });
  const pa = d[4];
  const opts = [];
  for (const [i, w] of worksOf(pa.id).slice(0, 3).entries()) {
    const v = (await repo.listVersions(w.id)).find((x) => x.kind === "render");
    const f = v ? await repo.readFile(v.image_path) : null;
    if (!v || !f) continue;
    const path = `public/posts/seed-poll/${i}.png`;
    await repo.putFile(path, f.bytes, "image/png");
    opts.push({ version_id: v.id, label: String.fromCharCode(65 + i), image_path: path });
  }
  const poll = await repo.createPost({ author_id: pa.id, kind: "wip_poll", body_uz: "Qaysi biri yaxshiroq? Yozgi kolleksiyaga bittasini tanlayapman.", image_paths: [], work_ids: [], poll: { options: opts, votes: {} } });
  for (const [i, v] of d.slice(0, 6).entries()) await repo.votePoll(poll.id, v.id, i % Math.max(1, opts.length));
  await repo.createPost({ author_id: null, kind: "news", body_uz: "Toshkentda yosh dizaynerlar uchun bahorgi moda haftaligiga ro'yxat ochildi.", image_paths: [], work_ids: [], poll: null });
  await repo.createPost({ author_id: null, kind: "news", body_uz: "Adras va atlas ishlab chiqaruvchilari kichik partiyalar uchun buyurtma qabul qilmoqda.", image_paths: [], work_ids: [], poll: null });

  console.log("platform seed: 5 orgs, 6 offers (+9 responses), 1 contest (8 entries), 4 rooms, 10 posts");
}

await main();

/** Fair (spec §6): "Yosh dizaynerlar yarmarkasi 2027", all 5 businesses, 12 slots each, some designers. */
async function seedFair() {
  const { makeSlots } = await import("../lib/fair.ts");
  if (await repo.getEventBySlug("yosh-dizaynerlar-2027")) return console.log("fair seed: skip (exists)");
  const startsAt = "2027-03-20T05:00:00.000Z"; // 10:00 Tashkent
  const event = await repo.createEvent({
    slug: "yosh-dizaynerlar-2027",
    title_uz: "Yosh dizaynerlar yarmarkasi 2027",
    description_uz: "Bir kunda o'nlab brend, atelye va fabrika bilan yuzma-yuz tanishing. Har bir suhbat 10 daqiqa — portfoliongizni ko'rsating.",
    cover_path: null,
    starts_at: startsAt,
    ends_at: "2027-03-20T13:00:00.000Z",
    venue_uz: "Toshkent, Moda markazi",
    registration_open: true,
    program: [
      { time: "10:00", title_uz: "Ochilish va bizneslar taqdimoti" },
      { time: "10:30", title_uz: "1:1 uchrashuvlar (10 daqiqalik)" },
      { time: "13:00", title_uz: "Panel: milliy naqsh zamonaviy brendda" },
      { time: "15:00", title_uz: "Tanlov g'oliblarini taqdirlash" },
    ],
  });
  for (const slug of ["atlas-moda", "nur-textile", "urban-bukhara", "silk-kokand", "ekomoda"]) {
    const org = await repo.getOrgBySlug(slug);
    if (!org) continue;
    const [owner] = await repo.listOrgMembers(org.id);
    await repo.addParticipant({ event_id: event.id, profile_id: owner.user_id, org_id: org.id, role: "business" });
    await repo.createSlots(event.id, org.id, makeSlots(startsAt, 12));
  }
  for (const d of (await repo.listDesigners(500)).slice(0, 5)) await repo.addParticipant({ event_id: event.id, profile_id: d.id, org_id: null, role: "designer" });
  console.log("fair seed: 1 event, 5 businesses × 12 slots");
}

await seedFair();
