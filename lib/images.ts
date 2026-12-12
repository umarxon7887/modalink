import "server-only";
import sharp from "sharp";
import { ApiError } from "@/lib/api-error";

export const MAX_UPLOAD = 10 * 1024 * 1024;

/** Accept only real PNG/JPEG bytes (magic numbers, not the file name). */
export function sniffImage(buf: Buffer): "png" | "jpeg" | null {
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpeg";
  return null;
}

/** Validate + normalise an upload to a ≤1024px PNG on white (sketches) or untouched size (prints). */
export async function normaliseUpload(buf: Buffer, opts: { flattenWhite?: boolean; max?: number } = {}): Promise<Buffer> {
  if (buf.length > MAX_UPLOAD) throw new ApiError("validation", "Rasm 10 MB dan oshmasligi kerak.");
  if (!sniffImage(buf)) throw new ApiError("validation", "Faqat PNG yoki JPG rasm yuklang.");
  let img = sharp(buf, { failOn: "error", limitInputPixels: 4096 * 4096 }).rotate();
  const max = opts.max ?? 1024;
  img = img.resize(max, max, { fit: "inside", withoutEnlargement: true });
  if (opts.flattenWhite) img = img.flatten({ background: "#ffffff" });
  try {
    return await img.png().toBuffer();
  } catch {
    throw new ApiError("validation", "Rasmni o'qib bo'lmadi. Boshqa fayl tanlang.");
  }
}

export function dataUrlToBuffer(dataUrl: string): Buffer {
  const i = dataUrl.indexOf(",");
  return Buffer.from(dataUrl.slice(i + 1), "base64");
}

/**
 * F3: turn the brush mask (alpha = painted) into the purple-marked copy of the render
 * (#7D3FC9 at 50%), the second image the edit model receives (spec §7 /api/ai/edit).
 */
export async function purpleMarked(base: Buffer, maskPng: Buffer): Promise<{ marked: Buffer; mask: Buffer }> {
  const meta = await sharp(base).metadata();
  const w = meta.width ?? 1024;
  const h = meta.height ?? 1024;
  const alpha = await sharp(maskPng).resize(w, h, { fit: "fill" }).ensureAlpha().extractChannel("alpha").toBuffer();
  const halfAlpha = await sharp(alpha).linear(0.5, 0).toBuffer();
  const purple = await sharp({ create: { width: w, height: h, channels: 3, background: "#7D3FC9" } })
    .joinChannel(halfAlpha)
    .png()
    .toBuffer();
  const marked = await sharp(base).composite([{ input: purple }]).png().toBuffer();
  const mask = await sharp(alpha).png().toBuffer();
  return { marked, mask };
}
