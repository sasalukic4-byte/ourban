/**
 * Chat lock (concept doc, trust rule 2): the chat locks automatically 7 days after the meetup ends,
 * unless BOTH sides chose to keep it open. Pure functions, no DB.
 */
export const CHAT_LOCK_DAYS = 7;
const DAY = 86_400_000;

type ChatMeetup = {
  status: string;
  endsAt: Date | null;
  keepChatExplorer: boolean;
  keepChatInsider: boolean;
};

/** When the chat locks, or null if it never locks (no end yet, or both keep it open). */
export function chatLocksAt(m: ChatMeetup): Date | null {
  if (m.keepChatExplorer && m.keepChatInsider) return null;
  if (!m.endsAt) return null;
  if (!["CONFIRMED", "COMPLETED", "NO_SHOW"].includes(m.status)) return null;
  return new Date(m.endsAt.getTime() + CHAT_LOCK_DAYS * DAY);
}

export function chatLocked(m: ChatMeetup, now = new Date()): boolean {
  const at = chatLocksAt(m);
  return !!at && now >= at;
}
