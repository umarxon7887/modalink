import { handle, requireMyOrg } from "@/lib/api";

/** Placeholder until stage 3 (matching). */
export const POST = handle(async () => {
  await requireMyOrg();
  return Response.json({ count: 0, designers: [] });
});
