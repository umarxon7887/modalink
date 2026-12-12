/** Error type shared by route handlers and server libraries (no Next/session imports). */
export type ErrorCode =
  | "unauthorized" | "validation" | "ai_timeout" | "ai_failed" | "limit_reached" | "not_found" | "forbidden" | "conflict"
  | "forbidden_role" | "already_exists" | "closed" | "vote_limit";

export class ApiError extends Error {
  constructor(public code: ErrorCode, public message_uz: string) {
    super(message_uz);
  }
}

