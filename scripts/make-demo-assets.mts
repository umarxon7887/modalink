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
