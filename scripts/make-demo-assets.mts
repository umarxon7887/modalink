/**
 * Generates the offline demo assets in public/demo/ (spec §0 rule 5, §10):
 *   sketch.png          the scripted demo sketch (replace with your real hand-drawn sketch)
 *   render.png          DEMO_MODE result for "Eskizdan render" (replace with a real render of that sketch)
 *   templates/*.svg     F9 silhouette outlines
 *   seed/*.png          24 Katalog seed images
 *   analyze.json        DEMO_MODE advisor + tags for the demo garment
 * Run: npm run demo-assets
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { analyzeLook } from "../lib/demo-art/analyze.ts";
import { GARMENTS, garmentSvg } from "../lib/demo-art/garment.ts";
import { DEMO_LOOK, SEED_WORKS } from "../lib/demo-art/seed-data.ts";

const OUT = path.join(process.cwd(), "public", "demo");
const png = (svg: string) => sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();

await mkdir(path.join(OUT, "templates"), { recursive: true });
await mkdir(path.join(OUT, "seed"), { recursive: true });

await writeFile(path.join(OUT, "sketch.png"), await png(garmentSvg(DEMO_LOOK, "sketch")));
await writeFile(path.join(OUT, "render.png"), await png(garmentSvg(DEMO_LOOK, "render")));
for (const g of GARMENTS) await writeFile(path.join(OUT, "templates", `${g}.svg`), garmentSvg({ garment: g, colors: [] }, "template"));
for (const [i, w] of SEED_WORKS.entries()) {
  await writeFile(path.join(OUT, "seed", `${String(i + 1).padStart(2, "0")}-${w.look.garment}.png`), await png(garmentSvg(w.look, "render", 768)));
}
await writeFile(path.join(OUT, "analyze.json"), JSON.stringify(analyzeLook(DEMO_LOOK, { style: "minimalist", title_uz: "Pastel zig'ir yozgi ko'ylak" }), null, 2));
console.log("demo assets written to", OUT);

// Tool-card before/after thumbnails for the Studio home (spec §3.1).
await mkdir(path.join(OUT, "tools"), { recursive: true });
const T = 360;
const thumb = (svg: string) => sharp(Buffer.from(svg)).resize(T, T).png({ compressionLevel: 9 }).toBuffer();
const tools: Record<string, string> = {
  "render-before": garmentSvg(DEMO_LOOK, "sketch"),
  "render-after": garmentSvg(DEMO_LOOK, "render"),
  "brush-after": garmentSvg({ ...DEMO_LOOK, sleeve: "long" }, "render"),
  "fabric-before": garmentSvg({ garment: "chopon", colors: ["#1F4E9C", "#C9A227"], pattern: "solid" }, "render"),
  "fabric-after": garmentSvg({ garment: "chopon", colors: ["#1F4E9C", "#C9A227", "#E8D9A8"], pattern: "adras" }, "render"),
  advisor: garmentSvg({ garment: "blouse", colors: ["#CFC6EA"], pattern: "silk", sleeve: "long" }, "render"),
  moodboard: garmentSvg({ garment: "skirt", colors: ["#A0522D", "#D9C5A0"], pattern: "stripes" }, "render"),
};
for (const [name, svg] of Object.entries(tools)) await writeFile(path.join(OUT, "tools", `${name}.png`), await thumb(svg));
// brush "before": render with the purple mask stroke over the right sleeve
const mask = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><path d="M650 230 L720 268 L700 330 L640 310 Z" fill="none" stroke="#7D3FC9" stroke-opacity="0.5" stroke-width="70" stroke-linejoin="round"/></svg>`;
await writeFile(
  path.join(OUT, "tools", "brush-before.png"),
  await sharp(await sharp(Buffer.from(garmentSvg(DEMO_LOOK, "render"))).composite([{ input: Buffer.from(mask) }]).png().toBuffer()).resize(T, T).png().toBuffer(),
);
// variants: 2x2 grid
const pal = [["#1F4E9C", "#C9A227"], ["#F4C7C3"], ["#C9A227", "#0E2A5C"], ["#BFE3D0"]];
const cells = await Promise.all(pal.map((c) => sharp(Buffer.from(garmentSvg({ ...DEMO_LOOK, colors: c }, "render", T / 2))).png().toBuffer()));
await writeFile(
  path.join(OUT, "tools", "variants.png"),
  await sharp({ create: { width: T, height: T, channels: 3, background: "#F2F2F2" } })
    .composite(cells.map((input, i) => ({ input, left: (i % 2) * (T / 2), top: Math.floor(i / 2) * (T / 2) })))
    .png()
    .toBuffer(),
);
console.log("tool thumbnails written");
