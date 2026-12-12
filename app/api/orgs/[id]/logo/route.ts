import sharp from "sharp";
import { ApiError, handle, requireOrgMember } from "@/lib/api";
import { getRepo } from "@/lib/data";
import { normaliseUpload } from "@/lib/images";

type Ctx = RouteContext<"/api/orgs/[id]/logo">;
const path = (orgId: string) => `public/orgs/${orgId}/logo.png`;

/** GET — the organization's logo (stable URL in both storage modes). */
export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const file = await getRepo().readFile(path(id));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.bytes), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=300", "X-Content-Type-Options": "nosniff" },
  });
}

/** POST multipart `file` — upload / replace the logo (org members only, spec §4.6). PNG/JPG, cropped to 256 px. */
export const POST = handle(async (req: Request, ctx: Ctx) => {
  const { id } = await ctx.params;
  await requireOrgMember(id);
  const form = await req.formData().catch(() => {
    throw new ApiError("validation", "Rasm fayli topilmadi.");
  });
  const file = form.get("file");
  if (!(file instanceof Blob)) throw new ApiError("validation", "Rasm fayli topilmadi.");
  const png = await normaliseUpload(Buffer.from(await file.arrayBuffer()), { max: 1024 });
  const square = await sharp(png).resize(256, 256, { fit: "cover" }).png().toBuffer();
  const repo = getRepo();
  await repo.putFile(path(id), square, "image/png");
  const org = await repo.updateOrg(id, { logo_url: `/api/orgs/${id}/logo?v=${Date.now()}` });
  return Response.json({ org }, { status: 201 });
});
