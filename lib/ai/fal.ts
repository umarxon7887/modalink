import "server-only";
import { fal } from "@fal-ai/client";
import { ApiError } from "@/lib/api-error";
import { AI_TIMEOUT_MS } from "./config";

let configured = false;
function client() {
  const key = process.env.FAL_KEY;
  if (!key) throw new ApiError("ai_failed", "AI xizmati sozlanmagan (FAL_KEY yo'q). DEMO_MODE=true bilan sinab ko'ring.");
  if (!configured) {
    fal.config({ credentials: key });
    configured = true;
  }
  return fal;
}

class TimeoutError extends Error {}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new TimeoutError("timeout")), ms);
    p.then((v) => (clearTimeout(t), resolve(v)), (e) => (clearTimeout(t), reject(e)));
  });
}

/** Upload local PNG bytes to fal storage so models can read them by URL. */
export async function uploadToFal(png: Buffer): Promise<string> {
  const blob = new Blob([new Uint8Array(png)], { type: "image/png" });
  return client().storage.upload(new File([blob], "input.png", { type: "image/png" }));
}

interface FalImageResult {
  images?: { url: string }[];
}

async function callOnce(endpoint: string, prompt: string, imageUrls: string[]): Promise<Buffer> {
  const input: Record<string, unknown> = { prompt, ...(imageUrls.length ? { image_urls: imageUrls } : {}) };
  if (endpoint.includes("nano-banana")) Object.assign(input, { num_images: 1, output_format: "png", resolution: "1K", aspect_ratio: "1:1" });
  else Object.assign(input, { image_size: { width: 1024, height: 1024 }, output_format: "png" });
  const res = await withTimeout(client().subscribe(endpoint, { input }), AI_TIMEOUT_MS);
  const url = (res.data as FalImageResult)?.images?.[0]?.url;
  if (!url) throw new Error("no image in fal response");
  // fal URLs are temporary: download immediately (spec §4.1)
  const img = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!img.ok) throw new Error(`download failed ${img.status}`);
  return Buffer.from(await img.arrayBuffer());
}

/**
 * Spec §4.1: timeout 90 s, one retry, then the fallback model.
 * Returns the PNG bytes and the endpoint that produced them.
 */
export async function generateImage(models: { primary: string; fallback: string }, prompt: string, imageUrls: string[]): Promise<{ png: Buffer; model: string }> {
  let lastErr: unknown;
  for (const endpoint of [models.primary, models.primary, models.fallback]) {
    try {
      return { png: await callOnce(endpoint, prompt, imageUrls), model: endpoint };
    } catch (e) {
      if (e instanceof ApiError) throw e;
      lastErr = e;
      console.warn(`[fal] ${endpoint} failed:`, e instanceof Error ? e.message : e);
    }
  }
  if (lastErr instanceof TimeoutError) throw new ApiError("ai_timeout", "AI juda uzoq javob berdi. Qaytadan urinib ko'ring.");
  throw new ApiError("ai_failed", "Render chiqmadi, qaytadan urinib ko'ring.");
}
