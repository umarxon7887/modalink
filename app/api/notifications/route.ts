import { handle, requireProfile } from "@/lib/api";
import { getRepo } from "@/lib/data";

/** GET /api/notifications — latest 30 + unread message total for the header. */
export const GET = handle(async () => {
  const me = await requireProfile();
  const repo = getRepo();
  const [items, unread] = await Promise.all([repo.listNotifications(me.id, 30), repo.unreadCounts(me.id)]);
  return Response.json({ notifications: items, unread_messages: [...unread.values()].reduce((a, b) => a + b, 0) });
});
