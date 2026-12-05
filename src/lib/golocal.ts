import "server-only";
import { db } from "./db";
import type { CurrentUser } from "./auth";
import { match, parseProfile, sharedLanguages, type MatchResult } from "./matching";
import { parseAvailability, tripOverlaps } from "./availability";
import { blockedIds, publicUserFields, statsFor, type PublicUser, type UserStats } from "./queries";
import { BADGE_FOR_TOPIC, isSuspended, type Badge } from "./rules";

export type RankedInsider = {
  insider: PublicUser;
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
        role: "INSIDER",
        city: explorer.city,
        verificationLevel: { gte: 2 },
        profile: { not: null },
        id: { not: explorer.id },
        ...(filters.foundingOnly ? { foundingInsider: true } : {}),
        ...(filters.sameGender && explorer.gender ? { gender: explorer.gender } : {}),
        ...(filters.twinOnly ? { allowTwinSuggestion: true } : {}),
      },
      select: publicUserFields,
    }),
    blockedIds(explorer.id),
    db.meetup.count({ where: { explorerId: explorer.id, status: "COMPLETED" } }),
  ]);

  const eligible = candidates.filter((u) => {
    if (blocked.has(u.id) || isSuspended(u)) return false;
    if (sharedLanguages(explorer.languages, u.languages).length === 0) return false;
    if (!tripOverlaps(explorer.tripStart, explorer.tripEnd, parseAvailability(u.availability))) return false;
    if (!u.acceptsNewExplorers && myHeld === 0) return false;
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
