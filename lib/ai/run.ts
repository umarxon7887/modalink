import "server-only";
import { randomUUID } from "node:crypto";
import { ApiError } from "@/lib/api-error";
import { consume, creditsLeft, DAILY_LIMIT } from "@/lib/credits";
import { getRepo } from "@/lib/data";
import type { Profile, Version, VersionKind, VersionParams, Work } from "@/lib/data/types";
import { isDemoMode } from "./config";

export interface AiJobCtx {
  profile: Profile;
  work: Work | null;
  task: string; // render | variants | edit | fabric | analyze | search | translate | org_autofill | brief | match | ...
  cost: number; // credits on success
}

/**
 * Wraps one AI task (spec §4.1): ai_jobs log (ok | error | demo + latency), credit counter,
 * Uzbek error mapping. `fn` returns the model name it used.
 */
export async function runAiJob<T>(ctx: AiJobCtx, fn: (demo: boolean) => Promise<{ value: T; model: string }>): Promise<{ value: T; warning_uz?: string }> {
  const repo = getRepo();
  const demo = isDemoMode();
  const started = Date.now();
  // Spec (platform §1): the daily limit is enforced, not just shown.
  if (ctx.cost > 0 && creditsLeft(ctx.profile.credits_used_today, ctx.profile.credits_reset_at) < ctx.cost) {
    throw new ApiError("limit_reached", `Bugungi ${DAILY_LIMIT} ta bepul AI generatsiya tugadi. Ertaga yana urinib ko'ring.`);
  }
  try {
    const { value, model } = await fn(demo);
    await repo
      .logAiJob({ user_id: ctx.profile.id, work_id: ctx.work?.id ?? null, task: ctx.task, model, status: demo ? "demo" : "ok", latency_ms: Date.now() - started, error: null })
      .catch(() => undefined);
    let warning_uz: string | undefined;
    if (ctx.cost > 0) {
      const next = consume(ctx.profile.credits_used_today, ctx.profile.credits_reset_at, ctx.cost);
      await repo.updateProfile(ctx.profile.id, { credits_used_today: next.credits_used_today, credits_reset_at: next.credits_reset_at });
      const left = DAILY_LIMIT - next.credits_used_today;
      if (left <= 3) warning_uz = left > 0 ? `Bugun yana ${left} ta bepul generatsiya qoldi.` : `Bugungi ${DAILY_LIMIT} ta bepul generatsiya tugadi.`;
    }
    return { value, warning_uz };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    await repo
      .logAiJob({ user_id: ctx.profile.id, work_id: ctx.work?.id ?? null, task: ctx.task, model: null, status: "error", latency_ms: Date.now() - started, error: msg.slice(0, 500) })
      .catch(() => undefined);
    if (e instanceof ApiError) throw e;
    console.error(`[ai:${ctx.task}]`, e);
    throw new ApiError("ai_failed", "Natija chiqmadi, qaytadan urinib ko'ring.");
  }
}

/** Store a generated PNG and its `versions` row. */
export async function saveGeneratedVersion(args: {
  profile: Profile;
  work: Work;
  png: Buffer;
  kind: VersionKind;
  parentId: string | null;
  promptUz: string | null;
  promptEn: string | null;
  params: VersionParams | null;
  model: string;
  maskPng?: Buffer | null;
}): Promise<Version> {
  const repo = getRepo();
  const id = randomUUID();
  const base = `${args.work.owner_id}/${args.work.id}/${id}`; // owner folder, also for collaborators
  await repo.putFile(`${base}.png`, args.png, "image/png");
  let maskPath: string | null = null;
  if (args.maskPng) {
    maskPath = `${base}-mask.png`;
    await repo.putFile(maskPath, args.maskPng, "image/png");
  }
  return repo.createVersion({
    id,
    work_id: args.work.id,
    parent_id: args.parentId,
    kind: args.kind,
    image_path: `${base}.png`,
    mask_path: maskPath,
    prompt_uz: args.promptUz,
    prompt_en: args.promptEn,
    params: args.params,
    model: args.model,
  });
}

/** Load a version that must belong to `work`, with its image bytes. */
export async function loadOwnVersion(work: Work, versionId: string): Promise<{ version: Version; png: Buffer }> {
  const repo = getRepo();
  const version = await repo.getVersion(versionId);
  if (!version || version.work_id !== work.id) throw new ApiError("validation", "Versiya topilmadi.");
  const file = await repo.readFile(version.image_path);
  if (!file) throw new ApiError("not_found", "Versiya rasmi topilmadi.");
  return { version, png: file.bytes };
}
