import { DEFAULT_SLEEVE, GARMENT_LABELS, type GarmentType, type Look, type Pattern } from "./demo-art/garment";

export const categories = [
  { label: "Kiyim turi", options: ["Ko'ylak", "Kostyum", "Kurtka", "Shim", "Bluzka", "Yubka", "Chopon"] },
  { label: "Uslub", options: ["Milliy", "Minimalist", "Klassik", "Streetwear", "Romantik"] },
  { label: "Mavsum", options: ["Bahor", "Yoz", "Kuz", "Qish"] },
  { label: "Mato", options: ["Atlas", "Adras", "Ipak", "Paxta", "Denim", "Trikotaj"] },
  { label: "Kim uchun", options: ["Ayollar", "Erkaklar", "Bolalar", "Uniseks"] },
];

export const palettes = [
  { name: "Zumrad", colors: ["#226957", "#D9B878", "#FAE9D0"] },
  { name: "Samo", colors: ["#426098", "#A8CDE2", "#FAF5EC"] },
  { name: "Anor", colors: ["#9E324E", "#D98D7C", "#EDCFAA"] },
  { name: "Lavanda", colors: ["#8262AF", "#E4CAEF", "#49265B"] },
  { name: "Qum", colors: ["#CEAD8D", "#6B4738", "#F1E5D3"] },
  { name: "Monoxrom", colors: ["#272733", "#EFECE6", "#95949A"] },
];

export type Idea = { title: string; description: string; colors: string[]; garment: GarmentType; prompt: string };

const cloth: [RegExp, Pattern][] = [
  [/naqsh.*(kamay|olib tashla)|naqshsiz|sodda/, "solid"], [/adras|ikat|milliy/, "adras"],
  [/atlas/, "satin"], [/ipak/, "silk"], [/paxta|zig'ir/, "linen"], [/denim|jinsi/, "denim"],
  [/trikotaj|qish/, "knit"], [/chiziq/, "stripes"], [/nuqta/, "dots"],
];

const colorWords: [RegExp, string][] = [
  [/qizil/, "#B52B37"], [/yashil/, "#207355"], [/ko'k|moviy/, "#355B9B"], [/pushti/, "#E9A2B4"],
  [/qora/, "#242332"], [/\boq\b/, "#FCFAF5"], [/sariq/, "#EFC349"], [/binafsha/, "#70409A"],
];

/** Offline previews use the same editable garment vocabulary as Studio. */
export function previewIdea(brief: string, index: number, previous?: Look): { idea: Idea; look: Look } {
  const text = brief.toLowerCase().replace(/[‘’ʻʼ`]/g, "'");
  const choice = (label: string) => text.split("\n").find(line => line.startsWith(label + " — "))?.split(" — ")[1] || text;
  const item = choice("kiyim turi");
  const garment = (Object.keys(GARMENT_LABELS) as GarmentType[]).find(k => item.includes(GARMENT_LABELS[k].uz.toLowerCase()))
    ?? (/kostyum|pidjak/.test(item) ? "jacket" : /libos/.test(item) ? "dress" : previous?.garment ?? "dress");
  const palette = palettes.find(p => choice("palitra").includes(p.name.toLowerCase()));
  const colors = [...(palette?.colors ?? previous?.colors ?? palettes[index].colors)];
  const main = colorWords.find(([re]) => re.test(text))?.[1];
  if (index === 1) [colors[1], colors[2]] = [colors[2], colors[1]];
  if (index === 2) [colors[0], colors[2]] = [colors[2], colors[0]];
  if (main && !palette) colors[0] = main;
  const sleeve = /yengsiz/.test(text) ? "none" : /uzun|qish|kuz/.test(text) ? "long" :
    /qisqa|yoz/.test(text) ? "short" : previous?.sleeve ?? (index === 1 ? "long" : DEFAULT_SLEEVE[garment]);
  const pattern = cloth.find(([re]) => re.test(choice("mato")))?.[1] ?? previous?.pattern ?? (["silk", "adras", "linen"] as const)[index];
  const look: Look = {
    garment, colors, sleeve, pattern,
    pockets: /cho'ntak/.test(text) ? !/olib tashla|cho'ntaksiz/.test(text) : previous?.pockets ?? index === 2,
    belt: /kamar|belbog'/.test(text) ? !/olib tashla|kamarsiz/.test(text) : previous?.belt ?? index === 1,
  };
  const title = [pattern === "silk" ? "Ipak nafasi" : "Nafis chiziqlar", "Zamonaviy meros", "Shahar ritmi"][index];
  const details = [GARMENT_LABELS[garment].uz];
  if (garment !== "pants" && garment !== "skirt") details.push(sleeve === "long" ? "uzun yeng" : sleeve === "short" ? "qisqa yeng" : "yengsiz");
  if (look.belt && ["dress", "chopon"].includes(garment)) details.push("belbog'");
  if (look.pockets) details.push("cho'ntaklar");
  if (pattern === "adras") details.push("ikat naqshi");
  return { idea: { title, description: details.join(" · "), garment, colors, prompt: brief }, look };
}
