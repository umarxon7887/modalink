import "server-only";
import { svgToPng } from "@/lib/images";
import { type ArtMode, garmentSvg, type Look } from "./garment";

/** Rasterise a procedural look to PNG (1024px like the real render output). */
export async function lookPng(look: Look, mode: ArtMode = "render", size = 1024): Promise<Buffer> {
  return svgToPng(garmentSvg(look, mode, size));
}
