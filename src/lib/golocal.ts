import "server-only";
import { maxGroupSize } from "./pass";
import { db } from "./db";
import type { CurrentUser } from "./auth";
import { match, parseProfile, sharedLanguages, type Dimension, type MatchResult } from "./matching";
import { parseAvailability, tripOverlaps } from "./availability";
import { blockedIds, publicUserFields, statsFor, type PublicUser, type UserStats } from "./queries";
import { BADGE_FOR_TOPIC, isSuspended, type Badge } from "./rules";

/** Trust fields shown at first glance (verification label, weekend toggle). Not private. */
export const trustFields = {
  verificationPath: true,
  verifiedAt: true,
  freeThisWeekend: true,
  acceptsDocOnly: true,
} as const;

export type TrustInfo = { verificationPath: string | null; verifiedAt: Date | null; freeThisWeekend: boolean; acceptsDocOnly: boolean };

/** Go Local's own categories (concept doc: agencies don't offer these; Guided stays for history and landmarks). */
export const GO_LOCAL_CATEGORIES = ["nightlife", "hidden", "food"] as const satisfies readonly Dimension[];
export type GoLocalCategory = (typeof GO_LOCAL_CATEGORIES)[number];
export function isGoLocalCategory(v: unknown): v is GoLocalCategory {
  return typeof v === "string" && (GO_LOCAL_CATEGORIES as readonly string[]).includes(v);
}

export async function trustInfo(ids: string[]): Promise<Map<string, TrustInfo>> {
  const rows = await db.user.findMany({ where: { id: { in: ids } }, select: { id: true, ...trustFields } });
  return new Map(rows.map(({ id, ...r }) => [id, r]));
}

export type RankedInsider = {
  insider: PublicUser & TrustInfo;
  match: MatchResult;
  languages: string[];
  stats: UserStats;
  /** Shared badge for the explanation, e.g. "Insider is a Foodie" */
  explainBadge: Badge | null;
};

export type GoLocalFilters = {
  sameGender?: boolean;
  foundingOnly?: boolean;
  /** For Wrapped "twin": only Insiders who allowed being suggested */
  twinOnly?: boolean;
  /** Go Local category: only Ourbanites who rate this dimension 2+ */
  category?: GoLocalCategory;
};

/**
 * Go Local ranking (concept doc, "Algoritam"):
 * 1. Hard filters: same city, shared language, trip dates overlap availability, Insider level 2+,
 *    not suspended, not blocked; Insiders who do not accept new Explorers are hidden from
 *    Explorers without earlier meetups.
 * 2. Score: 0.6 cos + 0.3 style + 0.1 format.
 * 3. Order: score, then rating, then faster response. Rating never enters the percentage.
 */
export async function rankInsiders(explorer: CurrentUser, filters: GoLocalFilters = {}): Promise<RankedInsider[]> {
  const me = parseProfile(explorer.profile);
  if (!me) return [];
  const [candidates, blocked, myHeld] = await Promise.all([
    db.user.findMany({
      where: {
        // Ourbanites of this city, including dual accounts that are in Wanderer mode right now (their home city is parked)
        OR: [
          { role: "INSIDER", city: explorer.city },
          { role: "EXPLORER", roles: { contains: "INSIDER" }, homeCity: explorer.city },
        ],
        verificationLevel: { gte: 2 },
        profile: { not: null },
        id: { not: explorer.id },
        ...(filters.foundingOnly ? { foundingInsider: true } : {}),
        ...(filters.sameGender && explorer.gender ? { gender: explorer.gender } : {}),
        ...(filters.twinOnly ? { allowTwinSuggestion: true } : {}),
      },
      select: { ...publicUserFields, ...trustFields },
    }),
    blockedIds(explorer.id),
    db.meetup.count({ where: { explorerId: explorer.id, status: "COMPLETED" } }),
  ]);

  const eligible = candidates.filter((u) => {
    if (blocked.has(u.id) || isSuspended(u)) return false;
    if (sharedLanguages(explorer.languages, u.languages).length === 0) return false;
    if (!tripOverlaps(explorer.tripStart, explorer.tripEnd, parseAvailability(u.availability))) return false;
    if (!u.acceptsNewExplorers && myHeld === 0) return false;
    if (filters.category && (parseProfile(u.profile)?.interests[filters.category] ?? 0) < 2) return false;
    return true;
  });

  const stats = await statsFor(
    eligible.map((u) => u.id),
    explorer.city,
  );

  const ranked = eligible
    .map((u) => {
      const p = parseProfile(u.profile)!;
      const m = match(me, p);
      const s = stats.get(u.id)!;
      const explainBadge = m.topShared.map((d) => BADGE_FOR_TOPIC[d]).find((b): b is Badge => !!b && s.badges.includes(b)) ?? null;
      return { insider: u, match: m, languages: sharedLanguages(explorer.languages, u.languages), stats: s, explainBadge };
    })
    .sort(
      (a, b) =>
        b.match.score - a.match.score ||
        b.stats.avgRating - a.stats.avgRating ||
        (a.stats.avgResponseMin ?? 9999) - (b.stats.avgResponseMin ?? 9999),
    );
  return ranked;
}

// ---------------------------------------------------------------------------
// Vouches ("Poznajem ovu osobu"): trust before the first reviews.
// Only verified (level 2+) users with at least one held meetup, max 3 given per person,
// not for themselves, once per pair. Shown on a profile only until it has published reviews.
// ---------------------------------------------------------------------------

export const MAX_VOUCHES_GIVEN = 3;

export async function canGiveVouches(user: { id: string; verificationLevel: number }) {
  if (user.verificationLevel < 2) return { ok: false as const, given: 0 };
  const [held, given] = await Promise.all([
    db.meetup.count({ where: { status: "COMPLETED", OR: [{ explorerId: user.id }, { insiderId: user.id }] } }),
    db.vouch.count({ where: { fromId: user.id } }),
  ]);
  return { ok: held > 0 && given < MAX_VOUCHES_GIVEN, given, held };
}

export async function vouchInfo(viewer: { id: string; verificationLevel: number }, targetId: string) {
  const [vouches, mine, eligibility] = await Promise.all([
    db.vouch.findMany({ where: { toId: targetId }, orderBy: { createdAt: "asc" }, include: { from: { select: { name: true } } } }),
    db.vouch.findUnique({ where: { fromId_toId: { fromId: viewer.id, toId: targetId } } }),
    canGiveVouches(viewer),
  ]);
  return {
    names: vouches.map((v) => v.from.name),
    count: vouches.length,
    already: !!mine,
    canVouch: viewer.id !== targetId && !mine && eligibility.ok,
    limitReached: !mine && (eligibility.given ?? 0) >= MAX_VOUCHES_GIVEN,
  };
}

/** Go Local group size: 1-4; a group City Pass (3-4 people) allows one request for up to 6. */
export const MAX_GROUP = 4;
export const MAX_GROUP_WITH_GROUP_PASS = 6;
/** Same rule as src/lib/pass.ts maxGroupSize (single source of truth). */
export function maxGroupFor(user: { passUntil: Date | null; passPeople: number }, now = new Date()) {
  return maxGroupSize(user, now);
}
