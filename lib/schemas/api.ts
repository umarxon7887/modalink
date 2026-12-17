import { z } from "zod";
import { COLOR_FAMILY_VALUES } from "@/lib/color-family";
import { CITIES } from "@/lib/tags-dict";
import { Tags } from "./analyze";

const uuid = z.string().uuid();

export const ProfileInput = z.object({
  full_name: z.string().trim().min(2).max(80),
  handle: z.string().trim().toLowerCase().regex(/^[a-z0-9][a-z0-9-]{2,29}$/),
  city: z.enum(CITIES as [string, ...string[]]),
  school: z.string().trim().max(120).optional().default(""),
  grad_year: z.coerce.number().int().min(1990).max(2035).optional(),
  contact_url: z.string().trim().max(200).optional().default(""),
  open_to: z.array(z.enum(["freelance", "internship", "fulltime", "contest"])).default([]),
  role: z.enum(["designer", "business"]).default("designer"),
});

const GARMENT = z.enum(["dress", "blouse", "pants", "skirt", "jacket", "chopon"]);
const EDITOR_MODE = z.enum(["eskiz", "lekalo", "ai"]);

/**
 * works.studio_doc (docs/eskiz-studio §2). Layers/zones are checked loosely here (stage 2 owns their editing);
 * `reference` is never taken from the client — the server sets it from a version the user owns.
 */
export const StudioDocInput = z
  .object({
    v: z.literal(1),
    units: z.literal("cm"),
    paper: z.object({ preset: z.enum(["A3", "A4", "infinite"]), w_cm: z.number().min(0).max(500), h_cm: z.number().min(0).max(500), px_per_cm: z.number().positive().max(400) }),
    garment: GARMENT,
    template: z.object({ figure: z.enum(["female", "male", "child"]), view: z.enum(["front", "back", "side"]), heads: z.union([z.literal(9), z.literal(10)]) }).nullable(),
    layers: z.array(z.record(z.string(), z.unknown())).max(64),
    zones: z.array(z.record(z.string(), z.unknown())).max(64),
    pattern: z.record(z.string(), z.unknown()).nullable(),
  })
  .strip();

export const CreateWorkInput = z.object({
  title: z.string().trim().max(80).optional(),
  garment_type: GARMENT.optional(),
  last_mode: EDITOR_MODE.optional(),
  paper: z.enum(["A3", "A4", "infinite"]).optional(),
  template: z.object({ figure: z.enum(["female", "male", "child"]), view: z.enum(["front", "back"]) }).nullable().optional(),
  /** "Qo'lda chizishda davom etish": a version (e.g. an AI idea) shown at 30 % under the drawing. */
  reference_version_id: uuid.optional(),
});

export const PatchWorkInput = z
  .object({
    title: z.string().trim().min(1).max(80),
    current_version_id: uuid.nullable(),
    cover_version_id: uuid.nullable(),
    story_version_ids: z.array(uuid).max(20),
    tags_uz: Tags,
    garment_type: z.string().max(40),
    studio_doc: StudioDocInput,
    last_mode: EDITOR_MODE,
  })
  .partial();

export const RenderInput = z.object({
  work_id: uuid,
  sketch_version_id: uuid,
  description_uz: z.string().trim().max(400).default(""),
  style: z.string().max(40).default("Minimal"),
  garment_type: z.enum(["dress", "blouse", "pants", "skirt", "jacket", "chopon"]).default("dress"),
});

export const VariantsInput = z.object({
  work_id: uuid,
  base_version_id: uuid,
  palettes: z.array(z.object({ name: z.string().max(60), hex: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(1).max(4) })).length(4),
});

export const EditInput = z.object({
  work_id: uuid,
  base_version_id: uuid,
  mask_png: z.string().startsWith("data:image/png;base64,").max(8_000_000),
  instruction_uz: z.string().trim().min(1).max(200),
});

export const FabricInput = z
  .object({
    work_id: uuid,
    base_version_id: uuid,
    fabric: z.string().max(40).optional(),
    print_image: z.string().regex(/^data:image\/(png|jpeg);base64,/).max(14_000_000).optional(),
  })
  .refine((v) => v.fabric || v.print_image, { message: "fabric or print_image required" });

export const AnalyzeInput = z.object({ work_id: uuid, version_id: uuid });

export const TranslateInput = z.object({ text_uz: z.string().trim().min(1).max(400) });

export const PublishInput = z.object({
  title: z.string().trim().min(1).max(80),
  description: z.string().trim().max(600).default(""),
  tags_uz: Tags.optional(),
  cover_version_id: uuid,
  story_version_ids: z.array(uuid).min(1).max(20),
  visibility: z.enum(["public", "link"]),
});

export const SearchFiltersInput = z.object({
  garment_type: z.string().max(40).optional(),
  style: z.string().max(40).optional(),
  city: z.array(z.string().max(40)).max(8).optional(),
  season: z.string().max(20).optional(),
  fabric: z.string().max(40).optional(),
  color: z.enum(COLOR_FAMILY_VALUES).optional(),
  grad_year: z.number().int().min(1990).max(2035).optional(),
  ready: z.boolean().optional(),
});

export const SearchInput = z.object({
  query_uz: z.string().trim().max(200).default(""),
  filters: SearchFiltersInput.default({}),
  mode: z.enum(["works", "designers"]).default("works"),
  sort: z.enum(["new", "popular", "for_me", "views"]).default("new"),
  /** after the user removes an "understood" chip, the client re-sends the edited parse instead of re-asking AI */
  parsed_override: z.object({ keywords_en: z.array(z.string().max(60)).max(30), filters: SearchFiltersInput }).optional(),
});

export const SaveInput = z.object({ work_id: uuid });

export const ServiceInput = z.object({
  title_uz: z.string().trim().min(2).max(80),
  price_from: z.number().int().min(0).max(1_000_000_000).nullable(),
  price_to: z.number().int().min(0).max(1_000_000_000).nullable(),
  days: z.number().int().min(1).max(365).nullable(),
});

/** PATCH /api/profile (platform §7): services, favourite work + quote, education, open_to. */
export const ProfilePatch = z
  .object({
    services: z.array(ServiceInput).max(6),
    favorite_work_id: z.string().uuid().nullable(),
    favorite_quote: z.string().trim().max(240).nullable(),
    education_uz: z.string().trim().max(600).nullable(),
    open_to: z.array(z.enum(["freelance", "internship", "fulltime", "contest"])),
  })
  .partial();

export const FollowInput = z
  .object({ profile_id: z.string().uuid().optional(), org_id: z.string().uuid().optional() })
  .refine((v) => !!v.profile_id !== !!v.org_id, { message: "exactly one target" });
