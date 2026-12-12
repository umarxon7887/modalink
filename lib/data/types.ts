import type { Look } from "@/lib/demo-art/garment";
import type { Advice, Tags } from "@/lib/schemas/analyze";

export interface StyleSummary {
  styles: { name: string; share: number }[];
  palette: string[];
}

export interface Profile {
  id: string;
  handle: string;
  full_name: string;
  avatar_url: string | null;
  city: string | null;
  school: string | null;
  grad_year: number | null;
  specialties: string[];
  open_to: string[];
  contact_url: string | null;
  style_summary: StyleSummary | null;
  credits_used_today: number;
  credits_reset_at: string; // YYYY-MM-DD
  role: string;
  created_at: string;
}

export type WorkStatus = "draft" | "published";
export type Visibility = "public" | "link";
export type VersionKind = "sketch" | "render" | "variant" | "edit" | "fabric";

export interface Work {
  id: string;
  owner_id: string;
  slug: string | null;
  title: string;
  description: string | null;
  garment_type: string | null;
  status: WorkStatus;
  visibility: Visibility;
  cover_version_id: string | null;
  current_version_id: string | null;
  story_version_ids: string[];
  tags: Tags | null;
  tags_uz: Tags | null;
  advice: Advice | null;
  embedding?: number[] | null;
  likes_count: number;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface VersionParams {
  look?: Look; // procedural art description (demo + seed)
  palette?: { name: string; hex: string[] };
  fabric?: string;
  style?: string;
  garment_type?: string;
  model?: string;
  seed?: number;
  [k: string]: unknown;
}

export interface Version {
  id: string;
  work_id: string;
  parent_id: string | null;
  kind: VersionKind;
  image_path: string;
  mask_path: string | null;
  prompt_uz: string | null;
  prompt_en: string | null;
  params: VersionParams | null;
  model: string | null;
  is_starred: boolean;
  created_at: string;
}

export interface AiJob {
  id: string;
  user_id: string | null;
  work_id: string | null;
  task: string;
  model: string | null;
  status: "ok" | "error" | "demo";
  latency_ms: number | null;
  error: string | null;
  created_at: string;
}

/** What the API returns: rows plus resolved image URLs. */
export type VersionDTO = Version & { image_url: string };
export type WorkCardDTO = Work & {
  cover_url: string | null;
  owner?: Pick<Profile, "handle" | "full_name" | "city" | "avatar_url"> | null;
};
export type WorkDetailDTO = WorkCardDTO & { versions: VersionDTO[] };
