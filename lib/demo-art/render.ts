import "server-only";
import sharp from "sharp";
import { type ArtMode, garmentSvg, type Look } from "./garment";

/** Rasterise a procedural look to PNG (1024px like the real render output). */
export async function lookPng(look: Look, mode: ArtMode = "render", size = 1024): Promise<Buffer> {
  return sharp(Buffer.from(garmentSvg(look, mode, size))).png({ compressionLevel: 8 }).toBuffer();
}
