import type { SearchFilters } from "@/lib/search";
import type { WorkSim } from "@/lib/matching";
import type { AiJob, Application, Conversation, EventParticipant, EventSlot, FairEvent, Follow, JudgeScore, Post, PostComment, Vote, ConversationMember, Message, Notification, Offer, OfferMatch, Organization, OrgMember, OrgNews, Profile, Version, Work } from "./types";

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

  createWork(ownerId: string, title?: string, init?: Partial<Pick<Work, "garment_type" | "studio_doc" | "last_mode">>): Promise<Work>;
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

  // ---- organizations (platform §4.6) ----
  createOrg(o: Omit<Organization, "id" | "created_at" | "verified"> & { verified?: boolean }): Promise<Organization>;
  getOrg(id: string): Promise<Organization | null>;
  getOrgBySlug(slug: string): Promise<Organization | null>;
  listOrgs(ids?: string[]): Promise<Organization[]>;
  updateOrg(id: string, patch: Partial<Organization>): Promise<Organization>;
  addOrgMember(m: OrgMember): Promise<void>;
  listOrgMembers(orgId: string): Promise<OrgMember[]>;
  listMemberships(userId: string): Promise<OrgMember[]>;
  addOrgNews(orgId: string, body: string): Promise<OrgNews>;
  listOrgNews(orgId: string): Promise<OrgNews[]>;
  countPlatform(): Promise<{ works: number; designers: number; orgs: number }>;

  // ---- offers (platform §4.7) ----
  createOffer(o: Omit<Offer, "id" | "created_at">): Promise<Offer>;
  getOffer(id: string): Promise<Offer | null>;
  updateOffer(id: string, patch: Partial<Offer>): Promise<Offer>;
  listOffers(q: { orgId?: string; status?: Offer["status"][]; type?: Offer["type"]; ids?: string[] }): Promise<Offer[]>;

  // ---- matching (platform §5.1) ----
  /** Similarity of public published designer works to a query (vector when embedding given, else lexical). */
  workSims(args: { embedding: number[] | null; keywordsEn: string[]; filters: { garment_type?: string; city?: string }; limit: number }): Promise<WorkSim[]>;
  replaceOfferMatches(offerId: string, rows: Omit<OfferMatch, "offer_id">[]): Promise<void>;
  listOfferMatches(q: { offerId?: string; designerId?: string }): Promise<OfferMatch[]>;

  // ---- notifications (platform §4.4) ----
  addNotifications(rows: Omit<Notification, "id" | "created_at" | "read_at">[]): Promise<void>;
  listNotifications(userId: string, limit?: number): Promise<Notification[]>;
  markNotificationsRead(userId: string, ids?: string[]): Promise<void>;

  /** work_id → number of saves since `sinceIso` (Haftaning dizayneri formula). */
  saveCountsSince(sinceIso: string): Promise<Map<string, number>>;
  /** Unique view per (work, viewer, day); returns false when already counted. */
  recordView(workId: string, viewerKey: string, day: string): Promise<boolean>;
  viewCountsSince(sinceDay: string): Promise<Map<string, number>>;
  listDesigners(limit?: number): Promise<Profile[]>;

  // ---- applications (platform §4.8) ----
  createApplication(a: Omit<Application, "id" | "created_at" | "stage" | "vote_count" | "judge_score" | "final_score">): Promise<Application>;
  getApplication(id: string): Promise<Application | null>;
  listApplications(q: { offerId?: string; designerId?: string }): Promise<Application[]>;
  updateApplication(id: string, patch: Partial<Application>): Promise<Application>;

  // ---- conversations & messages (platform §4.4) ----
  createConversation(c: Omit<Conversation, "id" | "created_at" | "last_message_at">, memberIds: string[]): Promise<Conversation>;
  getConversation(id: string): Promise<Conversation | null>;
  getConversationBySlug(slug: string): Promise<Conversation | null>;
  listRooms(): Promise<Conversation[]>;
  findDirect(a: string, b: string): Promise<Conversation | null>;
  listMemberships2(userId: string): Promise<ConversationMember[]>;
  listConversationMembers(conversationId: string): Promise<ConversationMember[]>;
  addConversationMember(conversationId: string, userId: string): Promise<void>;
  markRead(conversationId: string, userId: string): Promise<void>;
  addMessage(m: Omit<Message, "id" | "created_at">): Promise<Message>;
  getMessage(id: string): Promise<Message | null>;
  listMessages(conversationId: string, opts?: { before?: string; after?: string; limit?: number }): Promise<Message[]>;
  /** unread message counts per conversation for a user (messages from others after last_read_at) */
  unreadCounts(userId: string): Promise<Map<string, number>>;
  listConversations(ids: string[]): Promise<Conversation[]>;
  lastMessages(ids: string[]): Promise<Map<string, Message>>;

  // ---- follows (platform §4.3) ----
  follow(f: { follower_id: string; target_profile_id?: string | null; target_org_id?: string | null }): Promise<void>;
  unfollow(f: { follower_id: string; target_profile_id?: string | null; target_org_id?: string | null }): Promise<void>;
  listFollows(q: { followerId?: string; profileId?: string; orgId?: string }): Promise<Follow[]>;

  // ---- community: posts (platform §4.5a) ----
  createPost(p: Omit<Post, "id" | "created_at" | "like_count" | "comment_count">): Promise<Post>;
  getPost(id: string): Promise<Post | null>;
  listPosts(q: { kinds?: Post["kind"][]; authorIds?: string[]; limit?: number }): Promise<Post[]>;
  /** toggles; returns the new like state and count */
  toggleLike(postId: string, userId: string): Promise<{ liked: boolean; count: number }>;
  likedPostIds(userId: string, postIds: string[]): Promise<Set<string>>;
  addComment(c: Omit<PostComment, "id" | "created_at">): Promise<PostComment>;
  listComments(postId: string): Promise<PostComment[]>;
  /** one vote per user per poll (re-voting moves the vote); returns the updated poll */
  votePoll(postId: string, userId: string, idx: number): Promise<Post>;
  myPollVotes(userId: string, postIds: string[]): Promise<Map<string, number>>;

  // ---- contests (platform §4.5c) ----
  addVote(v: Omit<Vote, "created_at">): Promise<void>;
  removeVote(applicationId: string, voterId: string): Promise<void>;
  listVotes(q: { offerId?: string; voterId?: string }): Promise<Vote[]>;
  setJudgeScore(s: JudgeScore): Promise<void>;
  listJudgeScores(applicationIds: string[]): Promise<JudgeScore[]>;

  // ---- fair (platform §4.9) ----
  createEvent(e: Omit<FairEvent, "id">): Promise<FairEvent>;
  getEventBySlug(slug: string): Promise<FairEvent | null>;
  listEvents(): Promise<FairEvent[]>;
  addParticipant(p: EventParticipant): Promise<void>;
  listParticipants(eventId: string): Promise<EventParticipant[]>;
  createSlots(eventId: string, orgId: string, startsAt: string[]): Promise<void>;
  listSlots(eventId: string): Promise<EventSlot[]>;
  getSlot(id: string): Promise<EventSlot | null>;
  /** atomic: books only if still free (returns null when someone else took it) */
  bookSlot(id: string, userId: string): Promise<EventSlot | null>;
  unbookSlot(id: string, userId: string): Promise<void>;

  /** Vector search when `embedding` is given, else tag (lexical) search. Public published works only. */
  searchWorks(args: { embedding: number[] | null; keywordsEn: string[]; filters: SearchFilters; limit: number }): Promise<Work[]>;
}
