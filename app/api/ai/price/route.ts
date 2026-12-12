import { z } from "zod";
import { handle, parseJson, requireRole } from "@/lib/api";
import { priceAdvice } from "@/lib/price-service";
import { rateLimit } from "@/lib/rate-limit";
import { ApiError } from "@/lib/api-error";

/** POST /api/ai/price — "AI narx taklif qiladi" for one service (spec §4.3). */
export const POST = handle(async (req: Request) => {
  const me = await requireRole("designer");
  const { title_uz } = await parseJson(req, z.object({ title_uz: z.string().trim().min(2).max(80) }));
  if (!rateLimit(`price:${me.id}`, 10, 60_000)) throw new ApiError("limit_reached", "Biroz kuting va qayta urinib ko'ring.");
  return Response.json({ advice: await priceAdvice(me, title_uz) });
});
