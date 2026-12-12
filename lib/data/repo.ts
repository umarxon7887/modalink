import type { SearchFilters } from "@/lib/search";
import type { AiJob, Profile, Version, Work } from "./types";

export type NewVersion = Omit<Version, "id" | "created_at" | "is_starred" | "mask_path"> & {
  id?: string;
  mask_path?: string | null;
  is_starred?: boolean;
};

/** One interface, two backends (local JSON store, Supabase). Route handlers only talk to this. */
export interface Repo {
  kind: "local" | "supabase";

  getProfile(id: string): Promise<Profile | null>;
  getProfileByHandle(handle: string): Promise<Profile | null>;
  listProfiles(ids: string[]): Promise<Profile[]>;
  insertProfile(p: Pick<Profile, "id" | "handle" | "full_name"> & Partial<Profile>): Promise<Profile>;
  updateProfile(id: string, patch: Partial<Profile>): Promise<Profile>;

  createWork(ownerId: string, title?: string): Promise<Work>;
  getWork(id: string): Promise<Work | null>;
  getWorkBySlug(slug: string): Promise<Work | null>;
  listWorksByOwner(ownerId: string, opts?: { publishedOnly?: boolean; publicOnly?: boolean }): Promise<Work[]>;
  listPublicWorks(limit?: number): Promise<Work[]>;
  updateWork(id: string, patch: Partial<Work>): Promise<Work>;

  createVersion(v: NewVersion): Promise<Version>;
  getVersion(id: string): Promise<Version | null>;
  listVersions(workId: string): Promise<Version[]>;
  listVersionsByIds(ids: string[]): Promise<Version[]>;
  updateVersion(id: string, patch: Partial<Version>): Promise<Version>;

  addSave(userId: string, workId: string): Promise<void>;
  removeSave(userId: string, workId: string): Promise<void>;
  listSaves(userId: string): Promise<string[]>;

  logAiJob(job: Omit<AiJob, "id" | "created_at">): Promise<void>;

  putFile(path: string, bytes: Buffer, contentType: string): Promise<void>;
  readFile(path: string): Promise<{ bytes: Buffer; contentType: string } | null>;
  fileUrls(paths: string[]): Promise<Record<string, string>>;

  /** Vector search when `embedding` is given, else tag (lexical) search. Public published works only. */
  searchWorks(args: { embedding: number[] | null; keywordsEn: string[]; filters: SearchFilters; limit: number }): Promise<Work[]>;
}
