import type { EditorMode, StudioDoc } from "@/lib/studio/doc";
import type { Look } from "@/lib/demo-art/garment";
import type { Advice, Tags } from "@/lib/schemas/analyze";
import type { Brief, OfferTags, OfferType } from "@/lib/schemas/platform";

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
  role: "designer" | "business";
  created_at: string;
  // platform spec §6 (0003)
  follower_count?: number;
  services?: Service[];
  favorite_work_id?: string | null;
  favorite_quote?: string | null;
  badges?: string[];
  education_uz?: string | null;
}

export interface Service {
  title_uz: string;
  price_from: number | null;
  price_to: number | null;
  days: number | null;
}

export type OrgKind = "brand" | "atelier" | "factory" | "store" | "event_organizer";

export interface Organization {
  id: string;
  slug: string;
  name: string;
  kind: OrgKind;
  city: string | null;
  founded_year: number | null;
  size: string | null;
  logo_url: string | null;
  website: string | null;
  description_uz: string | null;
  looking_for_uz: string | null;
  tags: string[] | null;
  verified: boolean;
  created_at: string;
}

export interface OrgMember {
  org_id: string;
  user_id: string;
  role: "owner" | "member";
}

export interface OrgNews {
  id: string;
  org_id: string;
  body_uz: string;
  published_on: string;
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
  collaborators?: string[];
  /** Eskiz studio document (docs/eskiz-studio §2); null for works made before it. */
  studio_doc?: StudioDoc | null;
  /** Mode the editor was last left in ("eskiz" | "lekalo" | "ai"). */
  last_mode?: EditorMode | null;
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
  /** unique views (all time) — design v2 cards and "Ko'p ko'rilgan" sorting */
  views?: number;
  owner?: (Pick<Profile, "handle" | "full_name" | "city" | "avatar_url"> & { verified?: boolean; ready?: boolean }) | null;
};
export type WorkDetailDTO = WorkCardDTO & { versions: VersionDTO[] };

export type OfferStatus = "draft" | "open" | "in_progress" | "closed" | "judged";

export interface Offer {
  id: string;
  org_id: string;
  created_by: string | null;
  type: OfferType;
  status: OfferStatus;
  title_uz: string;
  raw_request: string | null;
  brief: Brief;
  tags: OfferTags | null;
  tags_uz: OfferTags | null;
  budget_uzs: number | null;
  deadline: string | null;
  location_uz: string | null;
  embedding?: number[] | null;
  prize_uz: string | null;
  banner_path: string | null;
  judge_weight: number;
  submissions_close_at: string | null;
  published_at: string | null;
  created_at: string;
}

export interface OfferMatch {
  offer_id: string;
  designer_id: string;
  score: number;
  why_uz: string | null;
  work_ids: string[];
  notified_at: string | null;
}

export type NotificationKind = "message" | "offer_match" | "application" | "stage_change" | "contest_result" | "meeting";

export interface Notification {
  id: string;
  user_id: string;
  kind: NotificationKind;
  title_uz: string;
  body_uz: string | null;
  href: string | null;
  read_at: string | null;
  created_at: string;
}

export type ApplicationStage = "new" | "reviewed" | "interview" | "selected" | "rejected";

export interface Application {
  id: string;
  offer_id: string;
  designer_id: string;
  message_uz: string | null;
  price_uzs: number | null;
  days: number | null;
  work_ids: string[];
  stage: ApplicationStage;
  vote_count: number;
  judge_score: number | null;
  final_score: number | null;
  created_at: string;
}

export interface Conversation {
  id: string;
  kind: "direct" | "room" | "offer";
  slug: string | null;
  title_uz: string | null;
  description_uz: string | null;
  offer_id: string | null;
  pinned: {
    work_ids?: string[];
    palette?: string[];
    rules_uz?: string[];
    /** design v2 idea room: moodboard images (/media/… or file paths), tags, about text and project tasks */
    moodboard?: string[];
    tags?: string[];
    about_uz?: string;
    tasks?: { title_uz: string; due: string; done: boolean }[];
  } | null;
  created_by: string | null;
  created_at: string;
  last_message_at: string | null;
}

export interface ConversationMember {
  conversation_id: string;
  user_id: string;
  last_read_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string | null;
  kind: "text" | "work" | "brief" | "ai" | "system";
  body: string | null;
  work_ids: string[] | null;
  payload: Record<string, unknown> | null;
  created_at: string;
}

export interface Follow {
  follower_id: string;
  target_profile_id: string | null;
  target_org_id: string | null;
  created_at: string;
}

export type PostKind = "post" | "seeking_partner" | "wip_poll" | "news";

export interface PollOption {
  version_id?: string | null;
  label: string;
  image_path?: string | null;
}

export interface Post {
  id: string;
  author_id: string | null;
  kind: PostKind;
  body_uz: string | null;
  image_paths: string[];
  work_ids: string[];
  poll: { options: PollOption[]; votes: Record<string, number> } | null;
  like_count: number;
  comment_count: number;
  created_at: string;
}

export interface PostComment {
  id: string;
  post_id: string;
  author_id: string | null;
  body_uz: string;
  created_at: string;
}

export interface Vote {
  offer_id: string;
  application_id: string;
  voter_id: string;
  created_at: string;
}

export interface JudgeScore {
  application_id: string;
  judge_id: string;
  score: number;
}

export interface FairEvent {
  id: string;
  slug: string;
  title_uz: string | null;
  description_uz: string | null;
  cover_path: string | null;
  starts_at: string | null;
  ends_at: string | null;
  venue_uz: string | null;
  registration_open: boolean;
  program: { time: string; title_uz: string; place_uz?: string }[] | null;
}

export interface EventParticipant {
  event_id: string;
  profile_id: string;
  org_id: string | null;
  role: "designer" | "business";
}

export interface EventSlot {
  id: string;
  event_id: string;
  org_id: string;
  starts_at: string;
  booked_by: string | null;
}
