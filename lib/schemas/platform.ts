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

// ---- offers & AI brief (spec §4.7, §5.2) ----
export const OFFER_TYPES = ["freelance", "internship", "fulltime", "contest", "fair"] as const;
export type OfferType = (typeof OFFER_TYPES)[number];
export const OFFER_TYPE_UZ: Record<OfferType, string> = {
  freelance: "Frilans loyiha",
  internship: "Amaliyot",
  fulltime: "Doimiy ish",
  contest: "Tanlov",
  fair: "Yarmarkaga taklif",
};

export const Brief = z.object({
  type: z.enum(OFFER_TYPES),
  title_uz: z.string(),
  deliverables_uz: z.string(),
  garment_type: z.string(),
  fabric: z.array(z.string()),
  deadline: z.string().nullable(),
  budget_uzs: z.number().nullable(),
  location_uz: z.string(),
  description_uz: z.string(),
});
export type Brief = z.infer<typeof Brief>;

export const OfferTags = z.object({
  style: z.array(z.string()),
  garment_type: z.string(),
  fabric: z.array(z.string()),
  season: z.array(z.string()),
  keywords: z.array(z.string()),
});
export type OfferTags = z.infer<typeof OfferTags>;

export const BriefQuestion = z.object({ id: z.string(), question_uz: z.string(), options_uz: z.array(z.string()) });
export type BriefQuestion = z.infer<typeof BriefQuestion>;

export const BriefResult = z.object({ brief: Brief, tags: OfferTags, tags_uz: OfferTags, questions: z.array(BriefQuestion) });
export type BriefResult = z.infer<typeof BriefResult>;

export const RefineResult = z.object({ brief: Brief });

export const BriefInput = z.object({
  text: z.string().trim().min(10).max(2000),
  type: z.enum(OFFER_TYPES),
  image: z.string().regex(/^data:image\/(png|jpeg);base64,/).max(8_000_000).optional(),
});

export const RefineInput = z.object({
  brief: Brief,
  question_id: z.string().max(60),
  question_uz: z.string().max(300),
  answer: z.string().trim().min(1).max(200),
});

export const OfferCreateInput = z.object({
  type: z.enum(OFFER_TYPES),
  raw_request: z.string().max(2000).default(""),
  brief: Brief,
  tags: OfferTags,
  tags_uz: OfferTags,
  prize_uz: z.string().trim().max(200).optional(),
  submissions_close_at: z.string().datetime({ offset: true }).optional(),
  judge_weight: z.number().min(0).max(1).optional(),
});

// ---- explainMatches (spec §5.2). Structured outputs need an object root, so the array is wrapped in {items}. ----
export const MatchExplanation = z.object({ id: z.string(), score_adj: z.number().int(), why_uz: z.string() });
export const MatchExplanations = z.object({ items: z.array(MatchExplanation) });
export type MatchExplanation = z.infer<typeof MatchExplanation>;

export interface ExplainCandidate {
  id: string;
  city: string | null;
  open_to: string[];
  style_summary: string | null;
  works: { title: string; tags: import("@/lib/schemas/analyze").Tags | null; tags_uz: import("@/lib/schemas/analyze").Tags | null }[];
}

// ---- responses (spec §4.8, §5) ----
export const ResponsesSummary = z.object({ summary_uz: z.string(), best_ids: z.array(z.string()) });
export type ResponsesSummary = z.infer<typeof ResponsesSummary>;
export const BestWorks = z.object({ work_ids: z.array(z.string()) });

export const ApplicationInput = z.object({
  message_uz: z.string().trim().min(5).max(1000),
  price_uzs: z.number().int().min(0).max(10_000_000_000).nullable().optional(),
  days: z.number().int().min(1).max(365).nullable().optional(),
  work_ids: z.array(z.string().uuid()).min(1).max(3),
});
export const STAGES = ["new", "reviewed", "interview", "selected", "rejected"] as const;
export const STAGE_UZ: Record<(typeof STAGES)[number], string> = {
  new: "Yangi",
  reviewed: "Ko'rib chiqildi",
  interview: "Suhbat",
  selected: "Tanlandi",
  rejected: "Rad etildi",
};

// ---- community AI (spec §5) ----
export const CollaboratorSuggestions = z.object({ items: z.array(z.object({ id: z.string(), why_uz: z.string() })) });
export type CollaboratorSuggestion = z.infer<typeof CollaboratorSuggestions>["items"][number];

export const PriceAdvice = z.object({ price_from: z.number().int(), price_to: z.number().int(), days: z.number().int(), why_uz: z.string() });
export type PriceAdvice = z.infer<typeof PriceAdvice>;
