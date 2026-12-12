import { ApiError, handle, requireProfile } from "@/lib/api";
import { MAX_UPLOAD } from "@/lib/images";
import { importFirstWorks } from "@/lib/onboarding";

export const maxDuration = 300;

/** POST multipart `files` (1–3) — onboarding "3 ta ishingizni yuklang" (spec §4.1). */
export const POST = handle(async (req: Request) => {
  const me = await requireProfile();
  const form = await req.formData().catch(() => {
    throw new ApiError("validation", "Rasm fayllari topilmadi.");
  });
  const blobs = form.getAll("files").filter((f): f is File => f instanceof Blob);
  if (blobs.some((b) => b.size > MAX_UPLOAD)) throw new ApiError("validation", "Har bir rasm 10 MB dan oshmasligi kerak.");
  const result = await importFirstWorks(me, await Promise.all(blobs.map(async (b) => Buffer.from(await b.arrayBuffer()))));
  return Response.json(result, { status: 201 });
});
