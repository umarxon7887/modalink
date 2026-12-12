import { cookies } from "next/headers";
import { z } from "zod";
import { ApiError, handle, parseJson } from "@/lib/api";
import { localAuthAllowed, signSession } from "@/lib/data/local-session";
import { LOCAL_COOKIE, localUserId } from "@/lib/data/session";
import { supabaseEnabled } from "@/lib/supabase/env";

/** Local demo mode only: email sign-in without a verification mail. */
export const POST = handle(async (req: Request) => {
  if (!localAuthAllowed()) return new Response("Not found", { status: 404 });
  if (supabaseEnabled()) throw new ApiError("forbidden", "Bu rejimda email havola orqali kiring.");
  const { email } = await parseJson(req, z.object({ email: z.string().email() }));
  const id = localUserId(email);
  (await cookies()).set(LOCAL_COOKIE, signSession(id, email.toLowerCase()), {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30, secure: process.env.NODE_ENV === "production",
  });
  return Response.json({ ok: true });
});
