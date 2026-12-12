import { z } from "zod";

/** Spec §4.2 F5+F6 JSON. Used for Claude structured output and for validating stored tags. */
export const ColorTag = z.object({ hex: z.string(), name_en: z.string(), name_uz: z.string() });

export const Tags = z.object({
  style: z.array(z.string()),
  garment_type: z.string(),
  fabric: z.array(z.string()),
  colors: z.array(ColorTag),
  season: z.array(z.string()),
  occasion: z.array(z.string()),
  keywords: z.array(z.string()),
});
export type Tags = z.infer<typeof Tags>;

export const Advice = z.object({
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  business_fit: z.array(z.string()),
});
export type Advice = z.infer<typeof Advice>;

export const AnalyzeResult = z.object({
  tags: Tags,
  tags_uz: Tags,
  title_uz: z.string(),
  description_uz: z.string(),
  advice_uz: Advice,
});
export type AnalyzeResult = z.infer<typeof AnalyzeResult>;

export const SearchParse = z.object({
  keywords_en: z.array(z.string()),
  filters: z.object({
    garment_type: z.string().optional(),
    style: z.string().optional(),
    city: z.array(z.string()).optional(),
    season: z.string().optional(),
  }),
});
export type SearchParse = z.infer<typeof SearchParse>;
