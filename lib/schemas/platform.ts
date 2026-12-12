import { z } from "zod";

/** AI outputs for the platform (spec §5). */
export const OrgAutofill = z.object({
  description_uz: z.string(),
  tags: z.array(z.string()),
  looking_for_uz: z.string(),
});
export type OrgAutofill = z.infer<typeof OrgAutofill>;

export const ORG_KINDS = ["brand", "atelier", "factory", "store", "event_organizer"] as const;
export const ORG_KIND_UZ: Record<(typeof ORG_KINDS)[number], string> = {
  brand: "Brend",
  atelier: "Atelye",
  factory: "Fabrika",
  store: "Do'kon",
  event_organizer: "Tadbir tashkilotchisi",
};

export const OrgInput = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{1,48}$/),
  kind: z.enum(ORG_KINDS),
  city: z.string().trim().max(40).optional().default(""),
  founded_year: z.coerce.number().int().min(1900).max(2030).optional(),
  size: z.string().trim().max(20).optional().default(""),
  website: z.string().trim().max(200).optional().default(""),
  description_uz: z.string().trim().max(1200).optional().default(""),
  looking_for_uz: z.string().trim().max(600).optional().default(""),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
});

export const OrgPatch = OrgInput.omit({ slug: true }).partial();

export const OrgAutofillInput = z
  .object({ website: z.string().trim().url().max(300).optional(), text: z.string().trim().max(1500).optional() })
  .refine((v) => v.website || v.text, { message: "website or text required" });
