import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import type { CurrentUser } from "./auth";
import { DIMENSIONS, type Dimension } from "./matching";
import {
  computeBadges,
  NO_SHOW_SUSPENSION_DAYS,
  NO_SHOW_WINDOW_DAYS,
  NO_SHOWS_TO_SUSPEND,
  REPORTS_TO_SUSPEND,
  avgReview,
  type Badge,
  type InsiderStats,
} from "./rules";

type Tx = Prisma.TransactionClient;

// ---------------------------------------------------------------------------
// Public user fields: never load password hashes or private contact data into lists.
// ---------------------------------------------------------------------------

export const publicUserFields = {
  id: true,
  name: true,
  avatar: true,
  role: true,
  roles: true,
  city: true,
  homeCity: true,
  neighborhood: true,
  country: true,
  gender: true,
  bio: true,
  languages: true,
  profile: true,
  verificationLevel: true,
  foundingInsider: true,
  videoIntroUrl: true,
  acceptsNewExplorers: true,
  allowTwinSuggestion: true,
  linkedProfile: true,
  availability: true,
  suspendedUntil: true,
  lifetimePoints: true,
  createdAt: true,
} as const satisfies Prisma.UserSelect;

export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUserFields }>;

/** Loads a meetup only if the user is one of its two participants (server-side authorization). */
export async function getMeetupForUser(user: CurrentUser, id: string) {
  const m = await db.meetup.findUnique({
    where: { id },
    include: {
      // phone is loaded but rendered only when phoneVisible() says so
      explorer: { select: { ...publicUserFields, phone: true } },
      insider: { select: { ...publicUserFields, phone: true } },
      place: true,
      messages: { orderBy: { createdAt: "asc" } },
      reviews: true,
    },
  });
  if (!m) return null;
  if (m.explorerId !== user.id && m.insiderId !== user.id) return null;
  return m;
}

// ---------------------------------------------------------------------------
// Points: every award goes through here (balance + lifetime + ledger in one transaction).
// ---------------------------------------------------------------------------

export async function awardPoints(tx: Tx, userId: string, amount: number, reason: string, refId?: string) {
  if (amount <= 0) return;
  await tx.user.update({ where: { id: userId }, data: { points: { increment: amount }, lifetimePoints: { increment: amount } } });
  await tx.pointsEntry.create({ data: { userId, amount, reason, refId } });
}

// ---------------------------------------------------------------------------
// Blocks and suspensions
// ---------------------------------------------------------------------------

/** Ids hidden from this user in both directions (blocking is mutual). */
export async function blockedIds(userId: string): Promise<Set<string>> {
  const rows = await db.block.findMany({
    where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    select: { blockerId: true, blockedId: true },
  });
  return new Set(rows.map((r) => (r.blockerId === userId ? r.blockedId : r.blockerId)));
}

export async function isBlockedBetween(a: string, b: string) {
  const n = await db.block.count({
    where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
  });
  return n > 0;
}

/** Two independent open reports suspend the profile until a team review. */
export async function applyReportThreshold(tx: Tx, targetId: string) {
  const open = await tx.report.count({ where: { targetId, status: "OPEN" } });
  if (open >= REPORTS_TO_SUSPEND) {
    await tx.user.update({
      where: { id: targetId },
      data: { suspendedUntil: new Date("2999-01-01"), suspendReason: "REPORTS" },
    });
  }
}

/** 3 no-shows in 90 days: 30-day suspension. */
export async function applyNoShowRule(tx: Tx, userId: string) {
  const since = new Date(Date.now() - NO_SHOW_WINDOW_DAYS * 86400_000);
  const n = await tx.reliabilityEvent.count({ where: { userId, kind: "NO_SHOW", createdAt: { gte: since } } });
  if (n >= NO_SHOWS_TO_SUSPEND) {
    await tx.user.update({
      where: { id: userId },
      data: { suspendedUntil: new Date(Date.now() + NO_SHOW_SUSPENSION_DAYS * 86400_000), suspendReason: "NO_SHOWS" },
    });
  }
}

// ---------------------------------------------------------------------------
// Stats shown on profiles: reliability, response time, ratings, badges
// ---------------------------------------------------------------------------

export type UserStats = InsiderStats & { badges: Badge[]; agreed: number };

function startOfMonth(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), 1);
}

/** Top Insider of the area = most points in the neighbourhood in the last 30 days. */
async function topOfAreaIds(city: string): Promise<Set<string>> {
  const since = new Date(Date.now() - 30 * 86400_000);
  const rows = await db.pointsEntry.groupBy({
    by: ["userId"],
    where: { createdAt: { gte: since }, user: { city, role: "INSIDER" } },
    _sum: { amount: true },
  });
  const users = await db.user.findMany({ where: { id: { in: rows.map((r) => r.userId) } }, select: { id: true, neighborhood: true } });
  const best = new Map<string, { id: string; pts: number }>();
  for (const r of rows) {
    const area = users.find((u) => u.id === r.userId)?.neighborhood;
    if (!area) continue;
    const pts = r._sum.amount ?? 0;
    const cur = best.get(area);
    if (!cur || pts > cur.pts) best.set(area, { id: r.userId, pts });
  }
  return new Set([...best.values()].map((b) => b.id));
}

/** Stats for many users at once (list pages). Works for Insiders and Explorers. */
export async function statsFor(userIds: string[], city?: string): Promise<Map<string, UserStats>> {
  const out = new Map<string, UserStats>();
  if (userIds.length === 0) return out;
  const [meetups, reviews, events, spots, top] = await Promise.all([
    db.meetup.findMany({
      where: { OR: [{ insiderId: { in: userIds } }, { explorerId: { in: userIds } }] },
      select: { insiderId: true, explorerId: true, status: true, topic: true, startsAt: true, language: true, createdAt: true, respondedAt: true },
    }),
    db.review.findMany({ where: { targetId: { in: userIds } }, select: { targetId: true, punctuality: true, communication: true, safety: true, profileMatch: true, meetup: { select: { reviews: { select: { id: true } }, endsAt: true } } } }),
    db.reliabilityEvent.findMany({ where: { userId: { in: userIds } }, select: { userId: true, kind: true } }),
    db.hiddenSpot.groupBy({ by: ["authorId"], where: { authorId: { in: userIds }, status: "APPROVED" }, _count: true }),
    city ? topOfAreaIds(city) : Promise.resolve(new Set<string>()),
  ]);
  const now = Date.now();
  for (const id of userIds) {
    const mine = meetups.filter((m) => m.insiderId === id || m.explorerId === id);
    const held = mine.filter((m) => m.status === "COMPLETED");
    const agreed = mine.filter((m) => ["CONFIRMED", "COMPLETED", "NO_SHOW"].includes(m.status) || (m.status === "CANCELLED" && m.startsAt));
    const topicCounts: Partial<Record<Dimension, number>> = {};
    for (const m of held) if ((DIMENSIONS as readonly string[]).includes(m.topic)) topicCounts[m.topic as Dimension] = (topicCounts[m.topic as Dimension] ?? 0) + 1;
    const responded = mine.filter((m) => m.insiderId === id && m.respondedAt);
    const avgResponseMin = responded.length
      ? Math.round(responded.reduce((s, m) => s + (m.respondedAt!.getTime() - m.createdAt.getTime()) / 60_000, 0) / responded.length)
      : null;
    // Only published reviews count (both sides reviewed or the 7-day window closed)
    const rs = reviews.filter(
      (r) => r.targetId === id && (r.meetup.reviews.length >= 2 || (r.meetup.endsAt && now > r.meetup.endsAt.getTime() + 7 * 86400_000)),
    );
    const avgRating = rs.length ? rs.reduce((s, r) => s + avgReview(r), 0) / rs.length : 0;
    const ev = events.filter((e) => e.userId === id);
    const stats: InsiderStats = {
      held: held.length,
      topicCounts,
      avgRating,
      reviewCount: rs.length,
      eveningMeetups: held.filter((m) => m.startsAt && m.startsAt.getHours() >= 20).length,
      languagesUsed: new Set(held.map((m) => m.language)).size,
      avgResponseMin,
      reliability: agreed.length ? held.length / agreed.length : null,
      lateCancels: ev.filter((e) => e.kind === "LATE_CANCEL").length,
      noShows: ev.filter((e) => e.kind === "NO_SHOW").length,
      approvedSpots: spots.find((s) => s.authorId === id)?._count ?? 0,
      topOfArea: top.has(id),
    };
    out.set(id, { ...stats, badges: computeBadges(stats), agreed: agreed.length });
  }
  return out;
}

export async function statsForOne(userId: string, city?: string): Promise<UserStats> {
  return (await statsFor([userId], city)).get(userId)!;
}

/** Monthly leaderboard (resets on the 1st): points earned this month by city, optionally by area. */
export async function leaderboard(city: string, area?: string, limit = 10) {
  const rows = await db.pointsEntry.groupBy({
    by: ["userId"],
    where: { createdAt: { gte: startOfMonth() }, amount: { gt: 0 }, user: { city, role: "INSIDER", ...(area ? { neighborhood: area } : {}) } },
    _sum: { amount: true },
    orderBy: { _sum: { amount: "desc" } },
    take: limit,
  });
  const users = await db.user.findMany({
    where: { id: { in: rows.map((r) => r.userId) } },
    select: { id: true, name: true, avatar: true, neighborhood: true, foundingInsider: true },
  });
  return rows.map((r, i) => ({ rank: i + 1, points: r._sum.amount ?? 0, user: users.find((u) => u.id === r.userId)! }));
}
