/**
 * Design v2 seed (docs/design-v2/DESIGN-V2.md §4): 40 fictional designers × 5 works (real AI images from
 * public/media), 4 organizations (Ikat Atelier, Atlas Moda, SilkRoad Apparel, Nafis Studio), open offers
 * with 17 kanban applications, the "Yangi avlod atlas tanlovi" contest, the "Zamonaviy atlas" idea room,
 * feed posts with a poll, the "Yosh dizaynerlar yarmarkasi" fair, notifications and a direct chat.
 *
 * Local JSON store by default; Supabase when NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set.
 * Idempotent: every entity is looked up (handle / slug / title) before it is created.
 *
 * Demo logins (local mode: any email, no password):
 *   designer  malika@demo.modalink.uz  → Malika Rahimova
 *   business  ikat@demo.modalink.uz    → Ikat Atelier (Jahongir Olimov)
 *
 * Run: npm run seed            (npm run seed:legacy = the original 9-designer seed used by e2e)
 */
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { demoStructureBrief } from "../lib/ai/demo.ts";
import { getRepo } from "../lib/data/index.ts";
import { localUserId } from "../lib/data/local-id.ts";
import type { Offer, Organization, Work } from "../lib/data/types.ts";
import { makeSlots } from "../lib/fair.ts";
import { keywordsFromTags, matchDesigners } from "../lib/match-service.ts";
import type { Tags } from "../lib/schemas/analyze.ts";
import type { OfferType } from "../lib/schemas/platform.ts";
import { DESIGNERS_V2, type SeedDesignerV2 } from "../lib/seed-v2/designers.ts";
import { makeSlug } from "../lib/slug.ts";
import { computeStyleSummary } from "../lib/style-summary.ts";
import { supabaseEnabled } from "../lib/supabase/env.ts";
import { adminClient } from "../lib/supabase/server.ts";

const repo = getRepo();
process.env.DEMO_DELAY_MS = "0";
console.log(`seed-v2: seeding into the ${repo.kind} store…`);

// ---------- helpers ----------

/** Deterministic PRNG so re-runs and fresh stores look the same. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20270124);
const int = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
const DAY = 86400_000;
const now = Date.now();
const ago = (days: number, hours = 0) => new Date(now - days * DAY - hours * 3600_000).toISOString();
const pad = (n: number) => String(n).padStart(2, "0");

async function userIdFor(email: string): Promise<string> {
  if (!supabaseEnabled()) return localUserId(email);
  const sb = adminClient();
  const { data, error } = await sb.auth.admin.createUser({ email, email_confirm: true });
  if (data.user) return data.user.id;
  for (let page = 1; page < 20; page++) {
    const list = await sb.auth.admin.listUsers({ page, perPage: 1000 });
    const found = list.data.users.find((u) => u.email === email);
    if (found) return found.id;
    if (list.data.users.length < 1000) break;
  }
  throw error ?? new Error("cannot create seed user " + email);
}

const mediaBytes = (rel: string) => readFile(`public/media/${rel}.webp`);
const stored = new Set<string>();
/** Copies a public/media image into the file store once (works & posts live in storage like user uploads). */
async function storeMedia(rel: string, path: string) {
  if (stored.has(path)) return path;
  await repo.putFile(path, await mediaBytes(rel), "image/webp");
  stored.add(path);
  return path;
}

// ---------- vocabulary ----------

const STYLE_EN: Record<string, string> = {
  "Zamonaviy etno": "ethno", Minimalizm: "minimalist", Klassika: "classic", "Haute couture": "couture", Romantik: "romantic",
  Avangard: "avant-garde", Oversize: "oversize", Resort: "resort", "Ko'cha uslubi": "streetwear", Eko: "eco",
};
const TAG_EN: Record<string, string> = {
  Ikat: "adras ikat", Atlas: "satin", Adras: "adras ikat", Ipak: "silk", Paxta: "cotton", Denim: "denim", Jun: "wool",
  Kashta: "embroidery", Suzani: "suzani embroidery", Kapsula: "capsule", Lookbook: "lookbook", "Qo'l mehnati": "handmade",
  "Gender-neytral": "gender neutral", Upcycling: "upcycling", Draping: "draping", "Tabiiy mato": "natural fabric",
  Tikuvchilik: "tailoring", "3D": "3d", Trikotaj: "knit jersey",
};
const FABRIC_TAGS = new Set(["Ikat", "Atlas", "Adras", "Ipak", "Paxta", "Denim", "Jun", "Trikotaj"]);
const GARMENT: Record<string, { en: string; uz: string }[]> = {
  "Ayollar kiyimi": [{ en: "chapan", uz: "Chopon" }, { en: "dress", uz: "Ko'ylak" }],
  "Erkaklar modasi": [{ en: "jacket", uz: "Kurtka" }, { en: "chapan", uz: "Chopon" }],
  "Ko'cha uslubi": [{ en: "jacket", uz: "Kurtka" }, { en: "pants", uz: "Shim" }],
  Aksessuarlar: [{ en: "accessory", uz: "Aksessuar" }, { en: "bag", uz: "Sumka" }],
  "Bolalar kiyimi": [{ en: "dress", uz: "Ko'ylak" }, { en: "jacket", uz: "Kurtka" }],
  Uniseks: [{ en: "jacket", uz: "Kurtka" }, { en: "chapan", uz: "Chopon" }],
  Trikotaj: [{ en: "knitwear", uz: "Trikotaj" }, { en: "dress", uz: "Ko'ylak" }],
  "Kostyum dizayni": [{ en: "suit", uz: "Kostyum" }, { en: "jacket", uz: "Kurtka" }],
  "To'y liboslari": [{ en: "dress", uz: "Ko'ylak" }, { en: "chapan", uz: "Chopon" }],
  "Barqaror moda": [{ en: "dress", uz: "Ko'ylak" }, { en: "pants", uz: "Shim" }],
};
const PALETTES = [
  [{ hex: "#7654C4", name_en: "violet", name_uz: "binafsha" }, { hex: "#B76E50", name_en: "terracotta", name_uz: "terrakota" }, { hex: "#E8DDC8", name_en: "ivory", name_uz: "fil suyagi" }],
  [{ hex: "#527763", name_en: "green", name_uz: "yashil" }, { hex: "#E8DDC8", name_en: "ivory", name_uz: "fil suyagi" }, { hex: "#B76E50", name_en: "terracotta", name_uz: "terrakota" }],
  [{ hex: "#8C2F39", name_en: "red", name_uz: "bordo" }, { hex: "#C9A227", name_en: "gold", name_uz: "oltin" }, { hex: "#1F4E9C", name_en: "blue", name_uz: "ko'k" }],
  [{ hex: "#D8C3A5", name_en: "beige", name_uz: "bej" }, { hex: "#F4EFE6", name_en: "white", name_uz: "oq" }, { hex: "#8A6A4F", name_en: "brown", name_uz: "jigarrang" }],
  [{ hex: "#2B2B2E", name_en: "black", name_uz: "qora" }, { hex: "#9C5A7A", name_en: "plum", name_uz: "olxo'ri" }, { hex: "#E8DDC8", name_en: "ivory", name_uz: "fil suyagi" }],
] as const;
const SEASONS = [
  { en: "spring", uz: "bahor" }, { en: "summer", uz: "yoz" }, { en: "autumn", uz: "kuz" }, { en: "winter", uz: "qish" },
];
const FILL_TITLES = ["Hovli sukunati", "Bahor nafasi", "Shahar ritmi", "Oq tun", "Sukunat talqini", "Registon tongi", "Anor guli", "Ipak izlari", "Tong shamoli", "Oltin kuz", "Moviy gumbaz", "Sabo lookbook"];
const MOTIFS = ["Ikat", "Atlas", "Suzani", "Adras", "Ipak", "Kashta"];
const KIND_EN: Record<string, string> = { Kolleksiya: "collection", "AI render": "ai render", Eksperiment: "experiment", Kapsula: "capsule", Eskiz: "sketch", Lookbook: "lookbook" };

const SERVICES: Record<string, { title_uz: string; price_from: number; price_to: number | null; days: number }[]> = {
  default: [
    { title_uz: "Kolleksiya dizayni", price_from: 5_000_000, price_to: 12_000_000, days: 30 },
    { title_uz: "Kapsula kolleksiya", price_from: 3_000_000, price_to: 6_000_000, days: 21 },
    { title_uz: "Lookbook va AI render", price_from: 1_000_000, price_to: 2_500_000, days: 7 },
  ],
  Aksessuarlar: [
    { title_uz: "Aksessuar liniyasi", price_from: 4_000_000, price_to: 9_000_000, days: 28 },
    { title_uz: "Sumka va sharf dizayni", price_from: 1_500_000, price_to: 3_500_000, days: 14 },
    { title_uz: "Tech pack va prototip", price_from: 1_200_000, price_to: null, days: 10 },
  ],
};
const SKILLS = ["Kolleksiya dizayni", "Eskiz", "CLO 3D", "Adobe Illustrator", "Trend tahlili", "Mato tanlash", "Konstruksiya", "Draping", "Lookbook", "Kashta"];

function slugHandle(name: string) {
  return name.toLowerCase().replace(/[ʼ`’']/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// ---------- designers & works ----------

const designerIds = new Map<string, string>(); // handle → id
const worksByDesigner = new Map<string, Work[]>();

function workPlan(d: SeedDesignerV2) {
  const titles = new Set<string>();
  const out: { k: number; title: string; kind: string; year: number; tags: string[]; likes: number; days: number }[] = [];
  const kindFor = ["Kolleksiya", "Lookbook", "AI render", "Eskiz", "Kapsula"];
  for (let k = 1; k <= 5; k++) {
    const src = k <= 3 ? d.works[k - 1] : undefined;
    let title = src?.title ?? "";
    if (!title) {
      if (k === 4) title = `${out[0]?.title ?? "Kolleksiya"} — eskiz`;
      else if (k === 3) title = `${pick(MOTIFS)} detallari`;
      else if (k === 5) title = `${d.city} lookbook`;
      else title = pick(FILL_TITLES);
    }
    while (titles.has(title)) title = pick(FILL_TITLES);
    titles.add(title);
    out.push({
      k,
      title,
      kind: k === 4 ? "Eskiz" : (src?.kind ?? kindFor[k - 1]),
      year: src?.year ?? pick([2025, 2026, 2026]),
      tags: src?.tags ?? [...d.tags.slice(0, 2), pick(MOTIFS)].filter((x, i, a) => a.indexOf(x) === i),
      likes: src?.likes ?? int(40, 720),
      days: src?.days ?? int(0, 58),
    });
  }
  return out;
}

function buildTags(d: SeedDesignerV2, w: { kind: string; tags: string[]; k: number }): { tags: Tags; tags_uz: Tags } {
  const g = GARMENT[d.spec]?.[w.k % 2] ?? { en: "dress", uz: "Ko'ylak" };
  const fabricsUz = w.tags.filter((t) => FABRIC_TAGS.has(t));
  const pal = PALETTES[(d.n + w.k) % PALETTES.length].slice(0, 3);
  const season = SEASONS[(d.n + w.k) % 4];
  const kwUz = [w.kind, ...w.tags.filter((t) => !FABRIC_TAGS.has(t))];
  return {
    tags: {
      style: [STYLE_EN[d.style] ?? "ethno"],
      garment_type: g.en,
      fabric: fabricsUz.map((f) => TAG_EN[f] ?? f.toLowerCase()),
      colors: [...pal],
      season: [season.en],
      occasion: [w.k === 5 ? "festive" : "casual"],
      keywords: [KIND_EN[w.kind] ?? "collection", ...w.tags.map((t) => TAG_EN[t] ?? t.toLowerCase()), d.spec === "Erkaklar modasi" ? "menswear" : d.spec === "Aksessuarlar" ? "accessories" : "womenswear"],
    },
    tags_uz: {
      style: [d.style],
      garment_type: g.uz,
      fabric: fabricsUz,
      colors: [...pal],
      season: [season.uz],
      occasion: [w.k === 5 ? "bayram" : "kundalik"],
      keywords: kwUz,
    },
  };
}

async function seedDesigner(d: SeedDesignerV2) {
  const nn = pad(d.n);
  const existing = await repo.getProfileByHandle(d.handle);
  if (existing) {
    designerIds.set(d.handle, existing.id);
    worksByDesigner.set(d.handle, await repo.listWorksByOwner(existing.id, { publishedOnly: true }));
    return false;
  }
  const email = d.handle === "malika-rahimova" ? "malika@demo.modalink.uz" : `${d.handle}@seed.modalink.local`;
  const id = await userIdFor(email);
  designerIds.set(d.handle, id);
  const skills = [d.spec === "Aksessuarlar" ? "Aksessuar dizayni" : "Kolleksiya dizayni", ...SKILLS.filter((_, i) => (i + d.n) % 3 === 0).slice(0, 5)];
  await repo.insertProfile({
    id,
    handle: d.handle,
    full_name: d.name,
    avatar_url: `/media/faces/d${nn}.webp`,
    city: d.city,
    school: d.school,
    grad_year: d.year,
    open_to: d.ready ? ["freelance", "fulltime"] : ["contest", "internship"],
    specialties: [...new Set([d.spec, ...skills])],
    contact_url: `https://t.me/${d.handle.replace(/-/g, "_")}`,
    role: "designer",
  });

  const plan = workPlan(d);
  const works: Work[] = [];
  const tagged: { tags: Tags; tags_uz: Tags }[] = [];
  for (const w of plan) {
    const t = buildTags(d, w);
    tagged.push(t);
    const work = await repo.createWork(id, w.title);
    // files live at {owner}/{work}/{file} like user uploads (file route + storage policies check this)
    const sketchPath = await storeMedia(`works/d${nn}-4`, `${id}/${work.id}/sketch-d${nn}.webp`);
    const sketchId = randomUUID();
    await repo.createVersion({ id: sketchId, work_id: work.id, parent_id: null, kind: "sketch", image_path: sketchPath, prompt_uz: null, prompt_en: null, params: { kind: w.kind, year: w.year }, model: null });
    let coverId = sketchId;
    const story = [sketchId];
    if (w.k !== 4) {
      const renderPath = await storeMedia(`works/d${nn}-${w.k}`, `${id}/${work.id}/render-d${nn}-${w.k}.webp`);
      coverId = randomUUID();
      await repo.createVersion({
        id: coverId, work_id: work.id, parent_id: sketchId, kind: "render", image_path: renderPath,
        prompt_uz: `${d.style.toLowerCase()} uslubida ${t.tags_uz.garment_type.toLowerCase()}, ${w.tags.join(", ").toLowerCase()}`, prompt_en: null,
        params: { kind: w.kind, year: w.year, style: STYLE_EN[d.style] }, model: "seed-v2",
      });
      story.push(coverId);
    }
    const published = ago(w.days, int(0, 20));
    const desc =
      w.k === 4
        ? `"${plan[0].title}" kolleksiyasining qo'lda chizilgan eskizi: siluet, bel chizig'i va qatlamlar. Keyingi bosqich — AI render va mato tanlash.`
        : `${d.style} uslubidagi ${d.spec.toLowerCase()} loyihasi. ${w.tags.join(", ")} motivlari zamonaviy siluetda: kundalik hayot va bayram uchun moslashgan, tabiiy matolardan.`;
    const updated = await repo.updateWork(work.id, {
      slug: makeSlug(w.title),
      title: w.title,
      description: desc,
      garment_type: t.tags.garment_type,
      status: "published",
      visibility: "public",
      cover_version_id: coverId,
      current_version_id: coverId,
      story_version_ids: story,
      tags: t.tags,
      tags_uz: t.tags_uz,
      advice: {
        strengths: [`${w.tags[0]} motivi zamonaviy siluet bilan uyg'un`, "Rang palitrasi bir butun, kolleksiya sifatida o'qiladi"],
        improvements: ["Detal kadrlarini (tikuv, mato teksturasi) qo'shing", "Narx diapazoni va ishlab chiqarish muddatini yozing"],
        business_fit: [d.spec === "Erkaklar modasi" ? "Erkaklar brendlari va atelyelar" : "Milliy naqshli ayollar kiyimi brendlari", "Kichik partiyali kapsula buyurtmalari"],
      },
      published_at: published,
      likes_count: w.likes,
    });
    works.push(updated);
  }
  worksByDesigner.set(d.handle, works);
  const services = d.spec === "Aksessuarlar" ? SERVICES.Aksessuarlar : SERVICES.default;
  await repo.updateProfile(id, {
    style_summary: computeStyleSummary(tagged),
    follower_count: d.followers,
    services,
    favorite_work_id: works[0].id,
    favorite_quote: `Har bir ${d.tags[0]?.toLowerCase() ?? "naqsh"} — bu hikoya. Men uni bugungi kun tiliga ko'chiraman.`,
    badges: d.verified ? ["verified"] : [],
    education_uz: `${d.school}, ${d.year}-yil bitiruvchisi.\n${d.spec} bo'yicha ${int(2, 5)} yillik tajriba, ${int(2, 6)} ta kapsula kolleksiya.`,
  });
  return true;
}

let createdDesigners = 0;
for (const d of DESIGNERS_V2) if (await seedDesigner(d)) createdDesigners++;
console.log(`seed-v2: ${createdDesigners} designers created (${DESIGNERS_V2.length} total, 5 works each)`);

const did = (h: string) => designerIds.get(h)!;
const w0 = (h: string, i = 0) => worksByDesigner.get(h)?.[i];
const allHandles = DESIGNERS_V2.map((d) => d.handle);
const MALIKA = "malika-rahimova";

// views: a few unique views per work so "Ko'p ko'rilgan" sorting has real data
if (createdDesigners > 0) {
  const day = new Date().toISOString().slice(0, 10);
  for (const h of allHandles)
    for (const w of worksByDesigner.get(h) ?? []) {
      const n = int(2, 7);
      for (let i = 0; i < n; i++) await repo.recordView(w.id, `seed-${i}`, ago(int(0, 6)).slice(0, 10) || day);
    }
}

// ---------- organizations ----------

interface OrgSeed {
  slug: string;
  name: string;
  kind: Organization["kind"];
  city: string;
  founded_year: number;
  size: string;
  verified: boolean;
  website: string | null;
  logo_url: string | null;
  owner: { email: string; name: string; handle: string; title: string; avatar: string | null };
  team?: { email: string; name: string; handle: string; title: string; avatar: string }[];
  description_uz: string;
  looking_for_uz: string;
  tags: string[];
  news: string[];
}

const ORGS: OrgSeed[] = [
  {
    slug: "ikat-atelier", name: "Ikat Atelier", kind: "brand", city: "Toshkent", founded_year: 2019, size: "11–50", verified: true, website: "https://ikatatelier.example",
    logo_url: "/media/brands/ikat-atelier.webp",
    owner: { email: "ikat@demo.modalink.uz", name: "Jahongir Olimov", handle: "jahongir-olimov", title: "Brend direktor", avatar: "/media/team/2.webp" },
    team: [
      { email: "dilnoza.k@seed.modalink.local", name: "Dilnoza Karimova", handle: "dilnoza-karimova-ikat", title: "Bosh dizayner", avatar: "/media/team/1.webp" },
      { email: "sevara.a@seed.modalink.local", name: "Sevara Alimova", handle: "sevara-alimova-ikat", title: "Hamkorlik menejeri", avatar: "/media/team/3.webp" },
    ],
    description_uz: "Ikat Atelier — O'zbekistonning boy to'qimachilik merosidan ilhomlangan, zamonaviy va barqaror moda brendi. Yosh dizaynerlar bilan hamkorlikda yangi kolleksiyalar yaratadi.",
    looking_for_uz: "Ikat va atlasni zamonaviy siluetda talqin qila oladigan, AI render va lookbook bilan ishlaydigan yosh dizaynerlar.",
    tags: ["ikat", "womenswear", "sustainable"],
    news: ["Ikat Atelier yozgi atlas kapsulasi uchun yosh dizaynerlar bilan hamkorlik boshladi.", "Yosh dizaynerlar yarmarkasida B-zalda stendimiz bo'ladi — 1:1 uchrashuvlarga yoziling."],
  },
  {
    slug: "atlas-moda", name: "Atlas Moda", kind: "brand", city: "Toshkent", founded_year: 2016, size: "50–100", verified: true, website: "https://atlasmoda.example", logo_url: null,
    owner: { email: "atlas@demo.modalink.uz", name: "Akmal Yo'ldoshev", handle: "akmal-yoldoshev", title: "Bosh direktor", avatar: null },
    description_uz: "Milliy naqshlarni zamonaviy ayollar kiyimida qayta talqin qiladigan toshkentlik brend. Adras va atlasdan kundalik ko'ylak va choponlar.",
    looking_for_uz: "Milliy naqshni minimal siluet bilan uyg'unlashtira oladigan yosh dizaynerlar.",
    tags: ["womenswear", "national patterns", "adras"],
    news: ["Atlas Moda \"Yangi avlod atlas tanlovi\"ni e'lon qildi — bosh sovrin 30 mln so'm."],
  },
  {
    slug: "silkroad-apparel", name: "SilkRoad Apparel", kind: "factory", city: "Namangan", founded_year: 2011, size: "200+", verified: true, website: "https://silkroad.example", logo_url: null,
    owner: { email: "silkroad@demo.modalink.uz", name: "Bahrom Nurmatov", handle: "bahrom-nurmatov", title: "Ishlab chiqarish direktori", avatar: null },
    description_uz: "Ipak va paxtadan kiyim ishlab chiqaruvchi fabrika. Kichik brendlar uchun 50 donadan buyurtma qabul qilamiz.",
    looking_for_uz: "Texnik eskiz va tech pack tayyorlay oladigan konstruktor-dizaynerlar.",
    tags: ["factory", "silk", "menswear"],
    news: ["SilkRoad Apparel erkaklar ikat kurtkalari uchun yangi liniya ochmoqda."],
  },
  {
    slug: "nafis-studio", name: "Nafis Studio", kind: "atelier", city: "Samarqand", founded_year: 2020, size: "1–10", verified: false, website: null, logo_url: null,
    owner: { email: "nafis@demo.modalink.uz", name: "Gulnoza Sattorova", handle: "gulnoza-sattorova", title: "Asoschi", avatar: null },
    description_uz: "To'y va kechki liboslarga ixtisoslashgan Samarqanddagi atelye.",
    looking_for_uz: "Kashta va draping bo'yicha kuchli, to'y liboslari tajribasiga ega dizaynerlar.",
    tags: ["eveningwear", "wedding", "embroidery"],
    news: ["Nafis Studio bahorgi to'y mavsumi uchun yangi kolleksiya tayyorlamoqda."],
  },
];

const orgs = new Map<string, { org: Organization; owner: string }>();
for (const o of ORGS) {
  let org = await repo.getOrgBySlug(o.slug);
  const ownerId = await userIdFor(o.owner.email);
  if (!(await repo.getProfile(ownerId)))
    await repo.insertProfile({ id: ownerId, handle: o.owner.handle, full_name: o.owner.name, avatar_url: o.owner.avatar, city: o.city, role: "business", specialties: [o.owner.title] });
  if (!org) {
    org = await repo.createOrg({
      slug: o.slug, name: o.name, kind: o.kind, city: o.city, founded_year: o.founded_year, size: o.size, logo_url: o.logo_url, website: o.website,
      description_uz: o.description_uz, looking_for_uz: o.looking_for_uz, tags: o.tags, verified: o.verified,
    });
    for (const n of o.news) await repo.addOrgNews(org.id, n);
  } else if (o.logo_url && !org.logo_url) {
    org = await repo.updateOrg(org.id, { logo_url: o.logo_url });
  }
  const members = await repo.listOrgMembers(org.id);
  if (!members.some((m) => m.user_id === ownerId)) await repo.addOrgMember({ org_id: org.id, user_id: ownerId, role: members.length ? "member" : "owner" });
  for (const t of o.team ?? []) {
    const tid = await userIdFor(t.email);
    if (!(await repo.getProfile(tid))) await repo.insertProfile({ id: tid, handle: t.handle, full_name: t.name, avatar_url: t.avatar, city: o.city, role: "business", specialties: [t.title] });
    if (!members.some((m) => m.user_id === tid)) await repo.addOrgMember({ org_id: org.id, user_id: tid, role: "member" });
  }
  const owner = (await repo.listOrgMembers(org.id)).find((m) => m.role === "owner")?.user_id ?? ownerId;
  orgs.set(o.slug, { org, owner });
}
console.log(`seed-v2: ${orgs.size} organizations`);

// ---------- offers ----------

interface OfferSeed {
  org: string;
  type: OfferType;
  title: string;
  text: string;
  budget: number | null;
  deadline: string;
  location: string;
  deliverables: string;
  daysAgo: number;
}
const OFFERS: OfferSeed[] = [
  {
    org: "ikat-atelier", type: "freelance", title: "Yozgi atlas — kapsula to'plam", daysAgo: 3, budget: 120_000_000, deadline: "2027-01-12", location: "Toshkent / masofaviy", deliverables: "8–12 look, texnik eskiz va materiallar ro'yxati",
    text: "Yozgi mavsum uchun zamonaviy, milliy motivlardan ilhomlangan ayollar kiyimlari kapsulasini yaratmoqchimiz. 8-12 ta look, kundalik uslub, tabiiy matolar, atlas va ikat. Byudjet 50-120 mln so'm, 4-6 hafta.",
  },
  {
    org: "ikat-atelier", type: "internship", title: "Eko-liniya: tadqiqot va dizayn", daysAgo: 6, budget: 8_000_000, deadline: "2027-02-05", location: "Toshkent", deliverables: "Tadqiqot hisobot + 4 ta eskiz",
    text: "Paxta va zig'irdan barqaror eko-liniya uchun tadqiqot va eskizlar, amaliyot 1 oy, Toshkent.",
  },
  {
    org: "ikat-atelier", type: "freelance", title: "Ikat aksessuarlar: sumka va sharf", daysAgo: 9, budget: 18_000_000, deadline: "2027-02-10", location: "Masofaviy", deliverables: "1–2 sumka, 2 sharf, tech pack",
    text: "Ikat naqshli sumka va sharf dizayni, 1-2 model, byudjet 18 mln so'm, 3 hafta.",
  },
  {
    org: "atlas-moda", type: "freelance", title: "Kuzgi adras ko'ylaklar seriyasi", daysAgo: 4, budget: 35_000_000, deadline: "2027-02-01", location: "Toshkent", deliverables: "6 ta ko'ylak eskizi va AI render",
    text: "Kuzgi mavsum uchun adras ko'ylaklar seriyasi, 6 ta model, milliy naqsh va minimal siluet, byudjet 35 mln so'm.",
  },
  {
    org: "silkroad-apparel", type: "fulltime", title: "Erkaklar ikat kurtka liniyasi — doimiy dizayner", daysAgo: 7, budget: 14_000_000, deadline: "2027-01-30", location: "Namangan", deliverables: "Doimiy ish, oyiga 14 mln so'm",
    text: "Erkaklar uchun ikat kurtka va chopon liniyasiga doimiy dizayner kerak, Namangan, oyiga 14 mln so'm.",
  },
  {
    org: "nafis-studio", type: "freelance", title: "To'y liboslari: kashta va draping", daysAgo: 11, budget: 45_000_000, deadline: "2027-03-01", location: "Samarqand", deliverables: "5 ta to'y libosi eskizi",
    text: "To'y liboslari kolleksiyasi uchun kashta va draping bilan 5 ta model, ipak va atlas, byudjet 45 mln so'm.",
  },
];

async function ensureOffer(s: OfferSeed): Promise<Offer> {
  const o = orgs.get(s.org)!;
  const found = (await repo.listOffers({ orgId: o.org.id })).find((x) => x.title_uz === s.title);
  if (found) return found;
  const r = await demoStructureBrief(s.text, s.type);
  const offer = await repo.createOffer({
    org_id: o.org.id, created_by: o.owner, type: s.type, status: "open", title_uz: s.title, raw_request: s.text,
    brief: { ...r.brief, title_uz: s.title, budget_uzs: s.budget, deadline: s.deadline, location_uz: s.location, deliverables_uz: s.deliverables, description_uz: s.text },
    tags: r.tags, tags_uz: r.tags_uz, budget_uzs: s.budget, deadline: s.deadline, location_uz: s.location, embedding: null,
    prize_uz: null, banner_path: null, judge_weight: 0.6, submissions_close_at: null, published_at: ago(s.daysAgo),
  });
  const m = await matchDesigners({ profile: null, queryText: `${s.title} ${s.text}`, keywordsEn: keywordsFromTags(r.tags), offerType: s.type, limit: 12 });
  await repo.replaceOfferMatches(offer.id, m.map((x) => ({ designer_id: x.designer.id, score: x.score, why_uz: x.why_uz, work_ids: x.works.map((w) => w.id), notified_at: new Date().toISOString() })));
  return offer;
}

const offers: Offer[] = [];
for (const s of OFFERS) offers.push(await ensureOffer(s));
const yozgi = offers[0];

// 17 applications across the kanban: 6 new, 5 reviewed, 3 interview, 1 selected (Malika), 2 rejected
const APPLICANTS: { h: string; stage: "new" | "reviewed" | "interview" | "selected" | "rejected"; msg: string }[] = [
  { h: "mohira-yusupova", stage: "new", msg: "Lookbook va upcycling bo'yicha tajribam bor — 10 ta lookni 5 haftada beraman." },
  { h: "jasur-karimov", stage: "new", msg: "Adras va qo'l mehnati bilan ishlayman, bolalar uchun ham variant taklif qilaman." },
  { h: "yulduz-yusupova", stage: "new", msg: "Resort uslubida yengil paxta va ikat — yozgi kapsula uchun ideal." },
  { h: "otabek-tojiboyev", stage: "new", msg: "Minimal siluet va denim + ikat uyg'unligi bilan 8 ta look." },
  { h: "lola-akramova", stage: "new", msg: "Zamonaviy etno — jun va atlas bilan kapsula, 6 hafta." },
  { h: "sabina-aliyeva", stage: "new", msg: "Draping va kashta detallari bilan premium kapsula taklif qilaman." },
  { h: "sevara-tursunova", stage: "reviewed", msg: "Aksessuarlar bilan to'liq obraz: sumka va sharf kapsulaga mos." },
  { h: "dilnoza-yusupova", stage: "reviewed", msg: "Suzani va ikat — 12 ta look, AI render bilan 4 haftada." },
  { h: "madina-sattorova", stage: "reviewed", msg: "Avangard elementlar bilan kundalik kapsula, upcycling yondashuvi." },
  { h: "nilufar-mirzayeva", stage: "reviewed", msg: "Oversize siluet va kashta — yosh auditoriya uchun." },
  { h: "aziz-rasulov", stage: "reviewed", msg: "Romantik uslubda adras, erkaklar uchun ham 2 ta look." },
  { h: "maftuna-akramova", stage: "interview", msg: "Atlas bilan 3 ta kapsula qilganman, muddatga 100% rioya." },
  { h: "bekzod-yusupov", stage: "interview", msg: "Uniseks atlas kapsula — gender-neytral bichimlar." },
  { h: "madina-sodiqova", stage: "interview", msg: "Ikat va zig'ir — yengil yozgi lookbook bilan." },
  { h: MALIKA, stage: "selected", msg: "Zamonaviy etno va lookbook — \"Ipak yo'li nafasi\" kolleksiyam shu briefga juda yaqin. 10 ta look, 5 hafta." },
  { h: "otabek-qodirov", stage: "rejected", msg: "Klassik kostyum yondashuvi bilan kapsula." },
  { h: "temur-tojiboyev", stage: "rejected", msg: "Ko'cha uslubida yozgi kapsula." },
];
const existingApps = await repo.listApplications({ offerId: yozgi.id });
for (const [i, a] of APPLICANTS.entries()) {
  const id = designerIds.get(a.h);
  if (!id || existingApps.some((x) => x.designer_id === id)) continue;
  const app = await repo.createApplication({
    offer_id: yozgi.id, designer_id: id, message_uz: a.msg, price_uzs: 50_000_000 + ((i * 7) % 15) * 5_000_000, days: 28 + (i % 4) * 4,
    work_ids: (worksByDesigner.get(a.h) ?? []).slice(0, 3).map((w) => w.id),
  });
  if (a.stage !== "new") await repo.updateApplication(app.id, { stage: a.stage });
}
// a few applications on other offers so designers see "Javoblarim"
for (const [i, h] of ["malika-rahimova", "dilnoza-yusupova", "sevara-tursunova"].entries()) {
  const o = offers[3 + i];
  if (!o || (await repo.listApplications({ offerId: o.id, designerId: did(h) })).length) continue;
  await repo.createApplication({ offer_id: o.id, designer_id: did(h), message_uz: "Briefingiz menga juda yaqin — portfolio ilova qilindi.", price_uzs: 30_000_000, days: 21, work_ids: (worksByDesigner.get(h) ?? []).slice(0, 2).map((w) => w.id) });
}
console.log(`seed-v2: ${offers.length} offers, ${APPLICANTS.length} kanban applications`);

// ---------- contest ----------

const CONTEST_TITLE = "Yangi avlod atlas tanlovi";
const atlas = orgs.get("atlas-moda")!;
let contest = (await repo.listOffers({ orgId: atlas.org.id, type: "contest" })).find((o) => o.title_uz === CONTEST_TITLE);
if (!contest) {
  const text = "Yangi avlod atlas tanlovi: atlas matosini zamonaviy siluetda talqin qiling. 1 ta loyiha, bosh sovrin 30 mln so'm va Atlas Moda bilan shartnoma.";
  const cr = await demoStructureBrief(text, "contest");
  contest = await repo.createOffer({
    org_id: atlas.org.id, created_by: atlas.owner, type: "contest", status: "open", title_uz: CONTEST_TITLE, raw_request: text,
    brief: { ...cr.brief, title_uz: CONTEST_TITLE, description_uz: text, deadline: "2027-01-20", location_uz: "Masofaviy" },
    tags: cr.tags, tags_uz: cr.tags_uz, budget_uzs: null, deadline: "2027-01-20", location_uz: "Masofaviy", embedding: null,
    prize_uz: "Bosh sovrin 30 mln so'm + shartnoma", banner_path: null, judge_weight: 0.6,
    submissions_close_at: "2027-01-20T18:00:00.000Z", published_at: "2026-12-01T05:00:00.000Z",
  });
  const cm = await matchDesigners({ profile: null, queryText: CONTEST_TITLE, keywordsEn: keywordsFromTags(cr.tags), offerType: "contest", limit: 12 });
  await repo.replaceOfferMatches(contest.id, cm.map((x) => ({ designer_id: x.designer.id, score: x.score, why_uz: x.why_uz, work_ids: x.works.map((w) => w.id), notified_at: null })));
  // one entry per designer (unique offer+designer), Malika keeps hers open for the live demo
  const entries = [];
  for (const [i, h] of allHandles.entries()) {
    if (h === MALIKA) continue;
    const w = w0(h, i % 2);
    if (w) entries.push(await repo.createApplication({ offer_id: contest.id, designer_id: did(h), message_uz: "Tanlov uchun loyiham.", price_uzs: null, days: null, work_ids: [w.id] }));
  }
  for (const [i, voter] of allHandles.entries()) {
    if (voter === MALIKA) continue; // Malika keeps her 3 votes for the demo
    const picks = entries.filter((e) => e.designer_id !== did(voter)).filter((_, j) => (i * 5 + j * 3) % 7 < 2).slice(0, 3);
    for (const e of picks) await repo.addVote({ offer_id: contest.id, application_id: e.id, voter_id: did(voter) });
  }
  for (const [i, e] of entries.entries()) await repo.setJudgeScore({ application_id: e.id, judge_id: atlas.owner, score: 4 + ((i * 7) % 7) });
  console.log(`seed-v2: contest with ${entries.length} entries`);
}

// ---------- idea rooms ----------

const ROOM_MEMBERS = [MALIKA, "maftuna-akramova", "jasur-karimov", "sevara-tursunova", "dilnoza-yusupova", "lola-akramova", "madina-sattorova", "nilufar-mirzayeva", "bekzod-yusupov", "yulduz-yusupova", "aziz-rasulov", "mohira-yusupova"];
const ROOMS = [
  {
    slug: "zamonaviy-atlas", title: "\"Zamonaviy atlas\" kapsula", desc: "An'anaviy atlas ruhini zamonaviy siluetlarda qayta talqin qilish",
    members: ROOM_MEMBERS,
    pinned: {
      palette: ["#7654C4", "#B76E50", "#E8DDC8", "#527763", "#A3B18A"],
      moodboard: [1, 2, 3, 4, 5, 6].map((i) => `/media/moodboard/${i}.webp`),
      tags: ["Ayollar", "Atlas", "Barqaror"],
      about_uz: "Atlas motivi ilhomida 6 ta obrazdan iborat zamonaviy kapsula kolleksiya yaratish.",
      tasks: [
        { title_uz: "G'oya va konsepsiya", due: "Bajarildi", done: true },
        { title_uz: "Moodboard va referenslar", due: "20-dek", done: true },
        { title_uz: "Dizayn va prototip", due: "28-dek", done: false },
        { title_uz: "Yakuniy taqdimot", due: "5-yan", done: false },
      ],
    },
    lines: [
      { h: "maftuna-akramova", text: "Salom! Moodboardni yangiladim, rang palitrasi yashil tonlarni ham qo'shdim. Fikringiz?", works: ["sevara-tursunova", "lola-akramova", "dilnoza-yusupova"] },
      { h: "jasur-karimov", text: "Ajoyib! Yashil rang kolleksiyaga zamonaviylik beradi. Eskizning yangi variantini yukladim." },
      { h: null, ai: true, text: "Taklif: yashil atlas + minimal oversize siluet — konsepsiyaga 86% mos keladi." },
      { h: MALIKA, text: "Zo'r! Ertaga 19:00 da onlayn eskiz kechasi qilamizmi?" },
    ],
  },
  {
    slug: "milliy-naqsh-v2", title: "Milliy naqsh", desc: "Adras, atlas, ikat va suzani — zamonaviy kiyimda", members: allHandles.filter((_, i) => i % 2 === 0),
    pinned: { palette: ["#1F4E9C", "#C9A227", "#E8D9A8", "#8C2F39"], moodboard: [3, 2, 1].map((i) => `/media/moodboard/${i}.webp`), tags: ["Ikat", "Suzani"] },
    lines: [{ h: "dilnoza-yusupova", text: "Suzani naqshini kurtka astariga qo'ysak-chi?" }, { h: "aziz-rasulov", text: "Men adras qoldiqlaridan kapsula qilmoqchiman — fikringiz?" }],
  },
  {
    slug: "eko-moda-v2", title: "Eko-moda", desc: "Tabiiy matolar, qayta ishlash va sekin moda", members: allHandles.filter((_, i) => i % 3 === 0),
    pinned: { palette: ["#C2A385", "#E8D9A8", "#BFE3D0"], moodboard: [5, 4].map((i) => `/media/moodboard/${i}.webp`), tags: ["Paxta", "Upcycling"] },
    lines: [{ h: "madina-sattorova", text: "Upcycling uchun eski atlas ko'ylaklarni qayerdan topsa bo'ladi?" }],
  },
  {
    slug: "diplom-ishlari-v2", title: "Diplom ishlari", desc: "Bitiruv kolleksiyalari ustida birga ishlaymiz", members: allHandles.filter((_, i) => i % 4 === 1),
    pinned: { palette: ["#F4C7C3", "#CFC6EA", "#F5F5F7"], moodboard: [6, 1].map((i) => `/media/moodboard/${i}.webp`), tags: ["Diplom"] },
    lines: [{ h: "bekzod-yusupov", text: "Diplom kolleksiyam uchun 3D bichim bo'yicha maslahat kerak." }],
  },
];
for (const r of ROOMS) {
  if (await repo.getConversationBySlug(r.slug)) continue;
  const memberIds = r.members.map(did).filter(Boolean);
  const pinnedWorks = r.members.slice(0, 6).map((h, i) => w0(h, i % 5)?.id).filter((x): x is string => !!x);
  const room = await repo.createConversation(
    { kind: "room", slug: r.slug, title_uz: r.title, description_uz: r.desc, offer_id: null, pinned: { work_ids: pinnedWorks, ...r.pinned }, created_by: memberIds[0] },
    memberIds,
  );
  for (const l of r.lines) {
    if ("ai" in l && l.ai) {
      await repo.addMessage({ conversation_id: room.id, sender_id: null, kind: "ai", body: l.text, work_ids: null, payload: { assistant: true, score: 86 } });
      continue;
    }
    const works = "works" in l && l.works ? l.works.map((h) => w0(h, 1)?.id).filter((x): x is string => !!x) : null;
    await repo.addMessage({ conversation_id: room.id, sender_id: did(l.h!), kind: works ? "work" : "text", body: l.text, work_ids: works, payload: null });
  }
}
console.log(`seed-v2: ${ROOMS.length} idea rooms`);

// ---------- community feed ----------

const existingPosts = await repo.listPosts({ limit: 200 });
const hasPost = (body: string) => existingPosts.some((p) => p.body_uz === body);
async function post(h: string | null, kind: "post" | "seeking_partner" | "news" | "wip_poll", body: string, extra: { images?: string[]; works?: string[]; poll?: { label: string }[] } = {}) {
  if (hasPost(body)) return null;
  const images: string[] = [];
  for (const img of extra.images ?? []) images.push(await storeMedia(img, `public/posts/seed-v2/${img.replace(/\//g, "-")}.webp`));
  return repo.createPost({
    author_id: h ? did(h) : null, kind, body_uz: body, image_paths: images, work_ids: extra.works ?? [],
    poll: extra.poll ? { options: extra.poll.map((o) => ({ label: o.label, image_path: null })), votes: {} } : null,
  });
}
await post(null, "news", "Toshkentda 24–25 yanvar kunlari \"Yosh dizaynerlar yarmarkasi\" bo'lib o'tadi — 64 stend va 30+ brend.");
await post(null, "news", "Ikat Atelier yozgi atlas kapsulasi uchun dizaynerlar qidirmoqda: byudjet 50–120 mln so'm.");
const p1 = await post("dilnoza-yusupova", "post", "Yangi kolleksiyamdan bir nechta kadr! Ilhom manbai — o'zbek atlasining zamonaviy talqini. Sizga qaysi obraz ko'proq yoqdi?", {
  images: ["lenta/post1", "lenta/post2", "lenta/post3", "works/d02-2"],
});
if (p1) {
  await repo.addComment({ post_id: p1.id, author_id: did("jasur-karimov"), body_uz: "3-obraz zo'r chiqibdi — bel qismidagi kamar atlas bilan juda mos. Kapsula uchun hamkorlik qilamizmi?" });
  await repo.addComment({ post_id: p1.id, author_id: did(MALIKA), body_uz: "Ranglar uyg'unligi ajoyib!" });
  for (const h of allHandles.slice(0, 24)) await repo.toggleLike(p1.id, did(h));
}
const FEED = [
  { h: MALIKA, body: "\"Ipak yo'li nafasi\" kolleksiyasi uchun eskizdan AI renderga o'tdim — natija kutganimdan yaxshi chiqdi.", works: [w0(MALIKA, 0), w0(MALIKA, 3)] },
  { h: "sevara-tursunova", body: "Ikat sumka prototipi tayyor. Qaysi tutqich yaxshiroq: charm yoki atlas?", works: [w0("sevara-tursunova", 0), w0("sevara-tursunova", 2)] },
  { h: "jasur-karimov", body: "Bolalar uchun adras kurtka — qo'l mehnati detallari bilan.", works: [w0("jasur-karimov", 0)] },
  { h: "otabek-tojiboyev", body: "Minimalizm + denim: erkaklar kapsulasining birinchi 3 obrazi.", works: [w0("otabek-tojiboyev", 0), w0("otabek-tojiboyev", 1), w0("otabek-tojiboyev", 4)] },
];
for (const f of FEED) {
  const p = await post(f.h, "post", f.body, { works: f.works.filter((w): w is Work => !!w).map((w) => w.id) });
  if (p) for (const h of allHandles.slice(int(0, 10), int(14, 30))) await repo.toggleLike(p.id, did(h));
}
await post("madina-sattorova", "seeking_partner", "Upcycling va avangard bo'yicha kuchliman, milliy naqshni yaxshi biladigan hamkor izlayapman — birgalikda \"Yangi avlod atlas\" tanloviga topshiramiz.");
const poll = await post("lola-akramova", "wip_poll", "Keyingi dizayn challenge mavzusi nima bo'lsin?", {
  poll: [{ label: "Barqaror moda" }, { label: "Milliy meros — zamonaviy talqin" }, { label: "Raqamli moda" }, { label: "Minimalist uslub" }],
});
if (poll) {
  // 46% / 32% / 14% / 8%
  for (const [i, h] of allHandles.entries()) {
    if (h === MALIKA) continue;
    const r = (i * 37) % 100;
    await repo.votePoll(poll.id, did(h), r < 46 ? 0 : r < 78 ? 1 : r < 92 ? 2 : 3);
  }
}
console.log("seed-v2: feed posts, poll and news");

// ---------- fair ----------

const FAIR_SLUG = "yosh-dizaynerlar-yarmarkasi";
if (!(await repo.getEventBySlug(FAIR_SLUG))) {
  const startsAt = "2027-01-24T05:00:00.000Z"; // 10:00 Tashkent
  const event = await repo.createEvent({
    slug: FAIR_SLUG,
    title_uz: "Yosh dizaynerlar yarmarkasi",
    description_uz: "Ikki kunda 64 stend, 30+ brend va 120 ta 1:1 uchrashuv. Portfoliongizni ko'rsating, bizneslar bilan yuzma-yuz tanishing.",
    cover_path: null,
    starts_at: startsAt,
    ends_at: "2027-01-25T13:00:00.000Z",
    venue_uz: "Toshkent, Ko'rgazma markazi",
    registration_open: true,
    program: [
      { time: "10:00", title_uz: "Ochilish va kurator turi", place_uz: "Asosiy zal" },
      { time: "12:30", title_uz: "Panel: AI va milliy naqsh", place_uz: "Sahna" },
      { time: "15:00", title_uz: "Biznes speed-meeting", place_uz: "B-zal · 40 ta uchrashuv" },
      { time: "18:00", title_uz: "Ko'rgazma-defile", place_uz: "Atrium" },
    ],
  });
  for (const [slug, { org, owner }] of orgs) {
    await repo.addParticipant({ event_id: event.id, profile_id: owner, org_id: org.id, role: "business" });
    await repo.createSlots(event.id, org.id, makeSlots(slug === "ikat-atelier" ? "2027-01-24T10:00:00.000Z" : startsAt, 12));
  }
  for (const h of allHandles.slice(0, 24)) if (h !== MALIKA) await repo.addParticipant({ event_id: event.id, profile_id: did(h), org_id: null, role: "designer" });
  console.log("seed-v2: fair with 4 businesses × 12 slots, 23 designer stands");
}

// ---------- Malika's inbox: direct chat with Ikat Atelier, notifications, follows ----------

const ikat = orgs.get("ikat-atelier")!;
const malikaId = did(MALIKA);
if (!(await repo.findDirect(ikat.owner, malikaId))) {
  const c = await repo.createConversation({ kind: "direct", slug: null, title_uz: null, description_uz: null, offer_id: null, pinned: null, created_by: ikat.owner }, [ikat.owner, malikaId]);
  await repo.addMessage({ conversation_id: c.id, sender_id: ikat.owner, kind: "text", body: "Assalomu alaykum, Malika! \"Ipak yo'li nafasi\" kolleksiyangiz bizga juda yoqdi.", work_ids: null, payload: null });
  await repo.addMessage({ conversation_id: c.id, sender_id: malikaId, kind: "text", body: "Va alaykum assalom! Rahmat, \"Yozgi atlas\" kapsulasi ustida ishlashga tayyorman.", work_ids: null, payload: null });
  await repo.addMessage({ conversation_id: c.id, sender_id: ikat.owner, kind: "text", body: "Ajoyib! Ertaga 11:00 da qisqa uchrashuv qilamizmi? Materiallar ro'yxatini yuboraman.", work_ids: null, payload: null });
  await repo.markRead(c.id, ikat.owner);
}
if (!(await repo.listNotifications(malikaId, 5)).length) {
  await repo.addNotifications([
    { user_id: malikaId, kind: "application", title_uz: "Ikat Atelier profilingizni ko'rdi", body_uz: "\"Yozgi atlas — kapsula to'plam\" taklifi bo'yicha", href: `/t/ikat-atelier` },
    { user_id: malikaId, kind: "offer_match", title_uz: "Yangi mos taklif: \"Kuzgi adras ko'ylaklar seriyasi\"", body_uz: "Atlas Moda · 35 mln so'm", href: `/takliflar/${offers[3].id}` },
    { user_id: malikaId, kind: "stage_change", title_uz: "Arizangiz qabul qilindi", body_uz: "Ikat Atelier · Yozgi atlas kapsula", href: `/takliflar/${yozgi.id}` },
    { user_id: malikaId, kind: "message", title_uz: "Jasur Karimov sizni G'oya xonasiga taklif qildi", body_uz: "\"Zamonaviy atlas\" kapsula", href: "/hamjamiyat/xonalar/zamonaviy-atlas" },
    { user_id: malikaId, kind: "contest_result", title_uz: "Yangi avlod atlas tanlovi ochildi", body_uz: "Bosh sovrin 30 mln so'm + shartnoma", href: contest ? `/hamjamiyat/tanlovlar/${contest.id}` : null },
  ]);
  await repo.addNotifications([
    { user_id: ikat.owner, kind: "application", title_uz: "Yangi ariza: Mohira Yusupova", body_uz: "Yozgi atlas — kapsula to'plam · 92% mos", href: `/takliflar/${yozgi.id}` },
    { user_id: ikat.owner, kind: "application", title_uz: "17 ta ariza — AI solishtirish tayyor", body_uz: "Saralangan dizaynerlarni yonma-yon ko'ring", href: `/takliflar/${yozgi.id}` },
  ]);
}
const follows = await repo.listFollows({ followerId: malikaId });
if (!follows.length) {
  await repo.follow({ follower_id: malikaId, target_org_id: ikat.org.id });
  for (const h of allHandles.slice(1, 6)) await repo.follow({ follower_id: did(h), target_profile_id: malikaId });
  for (const h of allHandles.slice(2, 14)) await repo.follow({ follower_id: did(h), target_org_id: ikat.org.id });
}
const saves = await repo.listSaves(ikat.owner);
if (!saves.length) for (const h of [MALIKA, "maftuna-akramova", "sevara-tursunova"]) { const w = w0(h); if (w) await repo.addSave(ikat.owner, w.id); }

console.log("seed-v2: done. Demo logins: malika@demo.modalink.uz (dizayner), ikat@demo.modalink.uz (biznes)");
