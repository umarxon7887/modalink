/**
 * Design v2 media: modalink-rasmlar/** (jpg/png) → public/media/** (WebP, max 1600px, q80).
 * Keeps sub-folders and base names (faces/d01.jpg → public/media/faces/d01.webp). Idempotent:
 * files whose WebP is newer than the source are skipped.
 * Run: npm run media [-- sourceDir]
 */
import { mkdir, readdir, stat } from "node:fs/promises";
import { dirname, extname, join, relative } from "node:path";
import sharp from "sharp";

const SRC = process.argv[2] ?? "modalink-rasmlar";
const OUT = "public/media";
const MAX = 1600;

async function* walk(dir: string): AsyncGenerator<string> {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* walk(p);
    else if (/\.(jpe?g|png)$/i.test(e.name)) yield p;
  }
}

let done = 0;
let skipped = 0;
for await (const file of walk(SRC)) {
  const rel = relative(SRC, file);
  const out = join(OUT, rel.slice(0, -extname(rel).length) + ".webp");
  const [src, dst] = await Promise.all([stat(file), stat(out).catch(() => null)]);
  if (dst && dst.mtimeMs >= src.mtimeMs) {
    skipped++;
    continue;
  }
  await mkdir(dirname(out), { recursive: true });
  await sharp(file).rotate().resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(out);
  done++;
}
console.log(`optimize-media: ${done} written, ${skipped} up to date → ${OUT}`);
