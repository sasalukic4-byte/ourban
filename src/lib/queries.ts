import "server-only";
import { db } from "./db";
import type { CurrentUser } from "./auth";
import { match, parseInterests, parseLanguages, type MatchResult } from "./matching";

const participantFields = {
  id: true,
  name: true,
  avatar: true,
  country: true,
  verified: true,
  // Contact fields are loaded but rendered only when contactVisible(status) is true.
  phone: true,
  email: true,
} as const;

/** Loads a booking only if the user is one of its two participants (server-side authorization). */
export async function getRequestForUser(user: CurrentUser, id: string) {
  const req = await db.tourRequest.findUnique({
    where: { id },
    include: {
      experience: true,
      // Never load password hashes or other private fields into pages.
      tourist: { select: participantFields },
      local: { select: participantFields },
      messages: { orderBy: { createdAt: "asc" } },
      review: true,
    },
  });
  if (!req) return null;
  if (req.touristId !== user.id && req.localId !== user.id) return null;
  return req;
}

export function matchUsers(
  a: { interests: string | null; languages: string },
  b: { interests: string | null; languages: string },
): MatchResult | null {
  const ia = parseInterests(a.interests);
  const ib = parseInterests(b.interests);
  if (!ia || !ib) return null;
  return match(
    { interests: ia, languages: parseLanguages(a.languages) },
    { interests: ib, languages: parseLanguages(b.languages) },
  );
}

export async function ratingFor(userId: string) {
  const agg = await db.review.aggregate({
    where: { targetId: userId },
    _avg: { rating: true },
    _count: true,
  });
  return { avg: agg._avg.rating ?? 0, count: agg._count };
}

/** What each side may see about the other. Contact only after the local accepted. */
export function contactVisible(status: string) {
  return status === "ACCEPTED" || status === "COMPLETED";
}
