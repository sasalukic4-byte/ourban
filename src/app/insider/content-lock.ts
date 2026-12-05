import "server-only";
import { db } from "@/lib/db";
import { CONTENT_LOCK_DAYS, MAX_QUESTIONNAIRES_PER_MONTH, REJECTIONS_TO_LOCK } from "@/lib/rules";

const DAY = 86400_000;

/**
 * Content lock (concept doc): 3 rejected entries (hidden spots + questionnaires) in 30 days
 * lock content entry for 30 days. Returns the date the lock ends, or null if not locked.
 */
export async function contentLockedUntil(userId: string, now = new Date()): Promise<Date | null> {
  const since = new Date(now.getTime() - 30 * DAY);
  const [spots, qs] = await Promise.all([
    db.hiddenSpot.findMany({ where: { authorId: userId, status: "REJECTED", reviewedAt: { gte: since } }, select: { reviewedAt: true } }),
    db.questionnaireResponse.findMany({ where: { userId, status: "REJECTED", reviewedAt: { gte: since } }, select: { reviewedAt: true } }),
  ]);
  const dates = [...spots, ...qs].map((r) => r.reviewedAt!.getTime()).sort((a, b) => b - a);
  if (dates.length < REJECTIONS_TO_LOCK) return null;
  const until = new Date(dates[0] + CONTENT_LOCK_DAYS * DAY);
  return until > now ? until : null;
}

export function startOfMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

/** Questionnaires submitted this calendar month (rejected ones count too: the limit is on submissions). */
export async function questionnairesThisMonth(userId: string, now = new Date()) {
  return db.questionnaireResponse.count({ where: { userId, createdAt: { gte: startOfMonth(now) } } });
}

export const QUESTIONNAIRE_LIMIT = MAX_QUESTIONNAIRES_PER_MONTH;
