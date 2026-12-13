import "server-only";
import { ApiError } from "@/lib/api-error";

/**
 * Image operations with two backends (docs/deploy-cloudflare.md):
 * - Node (`next start`, Docker): sharp, loaded lazily so nothing else depends on it.
 * - Cloudflare Workers: the Images binding (`IMAGES` in wrangler.jsonc) — sharp is a native module and
 *   cannot load there, and transforms done by the binding do not count against the Worker's CPU time.
 */

export const MAX_UPLOAD = 10 * 1024 * 1024;
const MAX_PIXELS = 4096 * 4096;
const PURPLE = "#7D3FC9";

/** Accept only real PNG/JPEG bytes (magic numbers, not the file name). */
export function sniffImage(buf: Buffer): "png" | "jpeg" | null {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  return null;
}

export function dataUrlToBuffer(dataUrl: string): Buffer {
  const i = dataUrl.indexOf(",");
  return Buffer.from(dataUrl.slice(i + 1), "base64");
}

// ---------- backend selection ----------

type Transformer = {
  transform(t: Record<string, unknown>): Transformer;
  draw(img: ReadableStream<Uint8Array> | Transformer, o?: Record<string, unknown>): Transformer;
  output(o: { format: string; background?: string }): Promise<{ image(): ReadableStream<Uint8Array> }>;
};
type Images = {
  info(s: ReadableStream<Uint8Array>): Promise<{ width?: number; height?: number; format: string }>;
  input(s: ReadableStream<Uint8Array>): Transformer;
};

/** The Images binding when running on Cloudflare Workers (OpenNext puts env on this global symbol). */
function cfImages(): Images | null {
  const ctx = (globalThis as Record<symbol, { env?: { IMAGES?: Images } } | undefined>)[Symbol.for("__cloudflare-context__")];
  return ctx?.env?.IMAGES ?? null;
}
const onWorkers = () => typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";

async function sharpLib() {
  return (await import("sharp")).default;
}

function images(): Images {
  const b = cfImages();
  if (!b) throw new ApiError("ai_failed", "Rasm xizmati sozlanmagan (Cloudflare IMAGES binding yo'q).");
  return b;
}
const stream = (b: Buffer | Uint8Array) => new Blob([new Uint8Array(b)]).stream();
const bytes = async (s: ReadableStream<Uint8Array>) => Buffer.from(await new Response(s).arrayBuffer());

// ---------- operations ----------

/** Validate + normalise an upload to a ≤1024px PNG (EXIF-rotated; on white for sketches). */
export async function normaliseUpload(buf: Buffer, opts: { flattenWhite?: boolean; max?: number } = {}): Promise<Buffer> {
  if (buf.length > MAX_UPLOAD) throw new ApiError("validation", "Rasm 10 MB dan oshmasligi kerak.");
  if (!sniffImage(buf)) throw new ApiError("validation", "Faqat PNG yoki JPG rasm yuklang.");
  const max = opts.max ?? 1024;
  try {
    if (onWorkers()) {
      const img = images();
      const info = await img.info(stream(buf));
      if ((info.width ?? 0) * (info.height ?? 0) > MAX_PIXELS) throw new Error("too large");
      const out = await img
        .input(stream(buf))
        .transform({ width: max, height: max, fit: "scale-down" })
        .output({ format: "image/png", ...(opts.flattenWhite ? { background: "#FFFFFF" } : {}) });
      return await bytes(out.image());
    }
    const sharp = await sharpLib();
    let img = sharp(buf, { failOn: "error", limitInputPixels: MAX_PIXELS }).rotate();
    img = img.resize(max, max, { fit: "inside", withoutEnlargement: true });
    if (opts.flattenWhite) img = img.flatten({ background: "#ffffff" });
    return await img.png().toBuffer();
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError("validation", "Rasmni o'qib bo'lmadi. Boshqa fayl tanlang.");
  }
}

/** Square crop (logos). */
export async function coverSquare(png: Buffer, size: number): Promise<Buffer> {
  if (onWorkers()) {
    const out = await images().input(stream(png)).transform({ width: size, height: size, fit: "cover" }).output({ format: "image/png" });
    return bytes(out.image());
  }
  return (await sharpLib())(png).resize(size, size, { fit: "cover" }).png().toBuffer();
}

/** Shrink to fit max×max on white, as JPEG (portfolio PDF pages). */
export async function shrinkJpeg(buf: Buffer, max: number, quality = 82): Promise<Buffer> {
  if (onWorkers()) {
    const out = await images()
      .input(stream(buf))
      .transform({ width: max, height: max, fit: "scale-down" })
      .output({ format: "image/jpeg", background: "#FFFFFF" });
    return bytes(out.image());
  }
  return (await sharpLib())(buf).resize(max, max, { fit: "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality }).toBuffer();
}

/** Representative colour of an image as #RRGGBB (DEMO_MODE tags). */
export async function dominantHex(png: Buffer): Promise<string> {
  let rgb: number[];
  if (onWorkers()) {
    const out = await images().input(stream(png)).transform({ width: 1, height: 1, fit: "squeeze" }).output({ format: "image/png", background: "#FFFFFF" });
    rgb = await onePixelRgb(await bytes(out.image()));
  } else {
    const { dominant } = await (await sharpLib())(png).stats();
    rgb = [dominant.r, dominant.g, dominant.b];
  }
  return `#${rgb.map((x) => x.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** Rasterise an SVG to PNG (DEMO_MODE procedural art). Not available on Workers (no SVG rasteriser). */
export async function svgToPng(svg: string): Promise<Buffer> {
  if (onWorkers()) {
    throw new ApiError("ai_failed", "Demo rasmlari Cloudflare'da chizilmaydi: FAL_KEY bilan haqiqiy AI'ni yoqing yoki DEMO_MODE'ni Node serverda ishlating.");
  }
  return (await sharpLib())(Buffer.from(svg)).png({ compressionLevel: 8 }).toBuffer();
}

/**
 * F3: turn the brush mask (alpha = painted) into the purple-marked copy of the render
 * (#7D3FC9 at 50%), the second image the edit model receives (spec §7 /api/ai/edit).
 */
export async function purpleMarked(base: Buffer, maskPng: Buffer): Promise<{ marked: Buffer; mask: Buffer }> {
  if (onWorkers()) {
    const img = images();
    const info = await img.info(stream(base));
    const w = info.width ?? 1024;
    const h = info.height ?? 1024;
    const fitted = () => img.input(stream(maskPng)).transform({ width: w, height: h, fit: "squeeze" });
    // purple only where the mask is painted ("atop" keeps the mask's alpha), then 50% over the render
    const purpleTile = img.input(stream(await solidPng(PURPLE)));
    const layer = fitted().draw(purpleTile, { repeat: true, composite: "atop" });
    const marked = await img.input(stream(base)).draw(layer, { opacity: 0.5 }).output({ format: "image/png" });
    const mask = await fitted().output({ format: "image/png" });
    const markedBytes = await bytes(marked.image());
    // wrangler's local Images simulator ignores draw(): never send the model an unmarked render
    if (markedBytes.equals(base)) throw new ApiError("ai_failed", "Belgilangan joyni rasmga tushirib bo'lmadi. Qaytadan urinib ko'ring.");
    return { marked: markedBytes, mask: await bytes(mask.image()) };
  }
  const sharp = await sharpLib();
  const meta = await sharp(base).metadata();
  const w = meta.width ?? 1024;
  const h = meta.height ?? 1024;
  const alpha = await sharp(maskPng).resize(w, h, { fit: "fill" }).ensureAlpha().extractChannel("alpha").toBuffer();
  const halfAlpha = await sharp(alpha).linear(0.5, 0).toBuffer();
  const purple = await sharp({ create: { width: w, height: h, channels: 3, background: PURPLE } })
    .joinChannel(halfAlpha)
    .png()
    .toBuffer();
  const marked = await sharp(base).composite([{ input: purple }]).png().toBuffer();
  const mask = await sharp(alpha).png().toBuffer();
  return { marked, mask };
}

/** Colour of a 1×1 PNG (8-bit RGB, RGBA or palette), decoded by hand. */
async function onePixelRgb(png: Buffer): Promise<number[]> {
  const { inflateSync } = await import("node:zlib");
  let type = 2;
  let palette: Buffer | null = null;
  const idat: Buffer[] = [];
  for (let i = 8; i + 8 <= png.length; ) {
    const len = png.readUInt32BE(i);
    const kind = png.toString("latin1", i + 4, i + 8);
    const data = png.subarray(i + 8, i + 8 + len);
    if (kind === "IHDR") type = data[9];
    else if (kind === "PLTE") palette = Buffer.from(data);
    else if (kind === "IDAT") idat.push(Buffer.from(data));
    i += 12 + len;
  }
  const row = inflateSync(Buffer.concat(idat)); // [filter byte, pixel…]; filters do not change a lone first pixel
  if (type === 3 && palette) return [...palette.subarray(row[1] * 3, row[1] * 3 + 3)];
  if (type === 0 || type === 4) return [row[1], row[1], row[1]];
  return [row[1], row[2], row[3]];
}

/** 1×1 opaque PNG of one colour, built by hand (no image library needed). */
async function solidPng(hex: string): Promise<Buffer> {
  const { deflateSync } = await import("node:zlib");
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const x of buf) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const c = Buffer.alloc(4);
    c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0]); // 1×1, 8-bit RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(Buffer.from([0, r, g, b]))),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
