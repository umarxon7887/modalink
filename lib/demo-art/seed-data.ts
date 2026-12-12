import type { Look } from "./garment";
import type { DemoMeta } from "./analyze";

/** Fictional designers (no real people). */
export const SEED_DESIGNERS = [
  { handle: "malika-r", full_name: "Malika Rahimova", city: "Toshkent", school: "Toshkent to'qimachilik va yengil sanoat instituti", grad_year: 2026, open_to: ["fulltime", "freelance"], specialties: ["dizayner"] },
  { handle: "dilnoza-k", full_name: "Dilnoza Karimova", city: "Samarqand", school: "Samarqand davlat universiteti", grad_year: 2025, open_to: ["freelance"], specialties: ["dizayner", "illyustrator"] },
  { handle: "aziza-t", full_name: "Aziza Tursunova", city: "Buxoro", school: "Buxoro davlat universiteti", grad_year: 2026, open_to: ["internship"], specialties: ["dizayner"] },
  { handle: "jasur-n", full_name: "Jasur Nematov", city: "Toshkent", school: "Milliy rassomlik va dizayn instituti", grad_year: 2025, open_to: ["fulltime"], specialties: ["konstruktor"] },
  { handle: "sevara-m", full_name: "Sevara Mirzayeva", city: "Namangan", school: "Namangan muhandislik-texnologiya instituti", grad_year: 2026, open_to: ["freelance", "internship"], specialties: ["dizayner"] },
  { handle: "kamola-y", full_name: "Kamola Yusupova", city: "Farg'ona", school: "Farg'ona davlat universiteti", grad_year: 2024, open_to: ["fulltime"], specialties: ["dizayner", "konstruktor"] },
  { handle: "otabek-s", full_name: "Otabek Saidov", city: "Andijon", school: "Andijon mashinasozlik instituti", grad_year: 2026, open_to: ["freelance"], specialties: ["illyustrator"] },
  { handle: "nilufar-x", full_name: "Nilufar Xolmatova", city: "Xiva", school: "Urganch davlat universiteti", grad_year: 2025, open_to: ["internship", "freelance"], specialties: ["dizayner"] },
  { handle: "shahzoda-a", full_name: "Shahzoda Alimova", city: "Toshkent", school: "Milliy rassomlik va dizayn instituti", grad_year: 2026, open_to: ["freelance", "contest"], specialties: ["dizayner"] },
];

export interface SeedWork {
  designer: number;
  look: Look;
  meta: DemoMeta;
  daysAgo: number;
}

export const SEED_WORKS: SeedWork[] = [
  { designer: 0, daysAgo: 2, look: { garment: "blouse", colors: ["#F7F2EA", "#C2A385"], pattern: "linen" }, meta: { style: "minimalist", title_uz: "Oq zig'ir bluzka" } },
  { designer: 0, daysAgo: 6, look: { garment: "pants", colors: ["#C2A385"], pattern: "linen", pockets: true }, meta: { style: "classic", season: ["spring"], occasion: ["office"], title_uz: "Bej klassik shim" } },
  { designer: 0, daysAgo: 12, look: { garment: "jacket", colors: ["#2B2B2E", "#6E6E73"], pattern: "denim", pockets: true }, meta: { style: "streetwear", season: ["autumn"], title_uz: "Qora denim kurtka" } },
  { designer: 1, daysAgo: 3, look: { garment: "chopon", colors: ["#1F4E9C", "#C9A227", "#E8D9A8"], pattern: "adras" }, meta: { style: "ethno", season: ["autumn", "spring"], occasion: ["festive"], title_uz: "Adras chopon, ko'k-oltin" } },
  { designer: 1, daysAgo: 9, look: { garment: "dress", colors: ["#8C2F39", "#C9A227", "#F1E3B6"], pattern: "adras", sleeve: "long", belt: true }, meta: { style: "ethno", season: ["autumn"], occasion: ["festive"], title_uz: "Bordo adras ko'ylak" } },
  { designer: 1, daysAgo: 20, look: { garment: "skirt", colors: ["#0E2A5C", "#C9A227", "#E8D9A8"], pattern: "adras" }, meta: { style: "ethno", season: ["spring"], title_uz: "Ikat naqshli yubka" } },
  { designer: 2, daysAgo: 4, look: { garment: "dress", colors: ["#E8D9A8", "#A0522D"], pattern: "silk", sleeve: "long" }, meta: { style: "classic", season: ["spring"], occasion: ["evening"], title_uz: "Ipak kechki ko'ylak" } },
  { designer: 2, daysAgo: 11, look: { garment: "chopon", colors: ["#6B4F3A", "#D9C5A0", "#A0522D"], pattern: "adras" }, meta: { style: "ethno", season: ["winter"], title_uz: "Tuproq rangli chopon" } },
  { designer: 2, daysAgo: 18, look: { garment: "blouse", colors: ["#D9C5A0", "#6B4F3A"], pattern: "silk", sleeve: "long" }, meta: { style: "classic", season: ["autumn"], title_uz: "Atlas yengli bluzka" } },
  { designer: 3, daysAgo: 1, look: { garment: "jacket", colors: ["#3D5AFE", "#FFB400"], pattern: "solid", pockets: true }, meta: { style: "streetwear", season: ["spring"], title_uz: "Yorqin bomber kurtka" } },
  { designer: 3, daysAgo: 8, look: { garment: "pants", colors: ["#3A5A8C"], pattern: "denim", pockets: true }, meta: { style: "streetwear", season: ["autumn"], occasion: ["casual"], title_uz: "Keng denim shim" } },
  { designer: 3, daysAgo: 15, look: { garment: "jacket", colors: ["#6E6E73", "#2B2B2E"], pattern: "knit" }, meta: { style: "avant-garde", season: ["winter"], title_uz: "Trikotaj oversize kurtka" } },
  { designer: 4, daysAgo: 5, look: { garment: "dress", colors: ["#BFE3D0"], pattern: "linen" }, meta: { style: "minimalist", season: ["summer"], title_uz: "Yalpiz rang yozgi ko'ylak" } },
  { designer: 4, daysAgo: 14, look: { garment: "skirt", colors: ["#F4C7C3"], pattern: "silk" }, meta: { style: "classic", season: ["summer"], occasion: ["evening"], title_uz: "Pushti ipak yubka" } },
  { designer: 4, daysAgo: 25, look: { garment: "blouse", colors: ["#CFC6EA", "#F5F5F7"], pattern: "dots" }, meta: { style: "classic", season: ["spring"], title_uz: "Lavanda nuqtali bluzka" } },
  { designer: 5, daysAgo: 7, look: { garment: "dress", colors: ["#FF4F5E", "#FFB400"], pattern: "stripes" }, meta: { style: "avant-garde", season: ["summer"], occasion: ["festive"], title_uz: "Yo'l-yo'l yorqin ko'ylak" } },
  { designer: 5, daysAgo: 16, look: { garment: "pants", colors: ["#2B2B2E"], pattern: "solid" }, meta: { style: "minimalist", season: ["autumn"], occasion: ["office"], title_uz: "Qora ofis shimi" } },
  { designer: 5, daysAgo: 30, look: { garment: "dress", colors: ["#F5F5F7", "#2B2B2E"], pattern: "solid", sleeve: "none", belt: true }, meta: { style: "minimalist", season: ["summer"], occasion: ["office"], title_uz: "Oq kamarli ko'ylak" } },
  { designer: 6, daysAgo: 10, look: { garment: "jacket", colors: ["#00A6A6", "#F5F5F7"], pattern: "solid", sleeve: "short" }, meta: { style: "streetwear", season: ["summer"], title_uz: "Qisqa yengli kurtka" } },
  { designer: 6, daysAgo: 22, look: { garment: "skirt", colors: ["#2B2B2E", "#FFB400"], pattern: "stripes" }, meta: { style: "avant-garde", season: ["autumn"], title_uz: "Grafik yubka" } },
  { designer: 6, daysAgo: 28, look: { garment: "blouse", colors: ["#FFB400"], pattern: "knit", sleeve: "none" }, meta: { style: "streetwear", season: ["summer"], title_uz: "Sariq trikotaj top" } },
  { designer: 7, daysAgo: 13, look: { garment: "chopon", colors: ["#00A6A6", "#C9A227", "#F7E3B5"], pattern: "adras" }, meta: { style: "ethno", season: ["spring"], occasion: ["festive"], title_uz: "Xorazm uslubidagi chopon" } },
  { designer: 7, daysAgo: 19, look: { garment: "dress", colors: ["#C2A385", "#6B4F3A"], pattern: "linen", sleeve: "long", pockets: true }, meta: { style: "classic", season: ["autumn"], title_uz: "Uzun yengli zig'ir ko'ylak" } },
  { designer: 7, daysAgo: 26, look: { garment: "pants", colors: ["#E8D9A8"], pattern: "linen" }, meta: { style: "minimalist", season: ["summer"], title_uz: "Yozgi zig'ir shim" } },
  { designer: 8, daysAgo: 3, look: { garment: "dress", colors: ["#1F4E9C", "#C9A227", "#E8D9A8"], pattern: "adras", sleeve: "short" }, meta: { style: "ethno", season: ["spring"], title_uz: "Bahorgi adras ko'ylak" } },
  { designer: 8, daysAgo: 9, look: { garment: "dress", colors: ["#F4C7C3"], pattern: "linen" }, meta: { style: "minimalist", season: ["spring"], title_uz: "Pushti zig'ir ko'ylak" } },
  { designer: 8, daysAgo: 21, look: { garment: "chopon", colors: ["#0E2A5C", "#C9A227", "#F7E3B5"], pattern: "adras", belt: true }, meta: { style: "ethno", season: ["autumn"], occasion: ["festive"], title_uz: "Kamarli adras chopon" } },
];

/** The scripted demo garment (spec §10): linen summer dress, pastel. */
export const DEMO_LOOK: Look = { garment: "dress", colors: ["#EFD9CE"], pattern: "linen", sleeve: "short" };
