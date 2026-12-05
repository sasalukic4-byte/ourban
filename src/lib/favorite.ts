/**
 * "Lični favorit" (City Pass): out of 3-5 saved tours, pick the one that fits this Wanderer best.
 * This file is the deterministic fallback (and the free review summary). With ANTHROPIC_API_KEY
 * the server asks Claude once with the same inputs; on any problem it uses pickFavorite() below.
 *
 * Day one (no reviews): only the quiz profile vs tags, duration, group size and price.
 * As reviews come in they get more weight (up to 50% at 10+ reviews).
 * Pure functions, unit-tested. Inputs never contain names or contacts.
 */
import { DIMENSIONS, parseTags, tourMatch, type Dimension, type Profile } from "./matching";

export const FAVORITE_MIN = 3;
export const FAVORITE_MAX = 5;

/** Themes we look for in review texts (English and Serbian keywords). */
export const THEMES = {
  smallGroup: [/small group/i, /private/i, /personal/i, /mala grupa/i, /malu grupu/i, /privatn/i, /minivan/i],
  calm: [/\bcalm\b/i, /relax/i, /\bslow\b/i, /miran/i, /opušten/i, /lagan/i],
  stories: [/stor(y|ies)/i, /explained/i, /priče/i, /istorij/i],
  crowded: [/crowded/i, /big group/i, /large group/i, /was full/i, /\bloud\b/i, /gužv/i, /cramped/i],
  late: [/\blate\b/i, /waited/i, /kasn/i, /čekali/i],
  long: [/long day/i, /\ba lot\b/i, /long but/i, /dug dan/i],
} as const;
export type Theme = keyof typeof THEMES;

export type ReviewInput = { rating: number; text: string };
export type FavoriteTourInput = {
  id: string;
  title: string;
  tags: string;
  durationMinutes: number;
  maxGroup: number;
  price: number;
  reviews: ReviewInput[];
};

export function themeCounts(reviews: ReviewInput[]): Record<Theme, number> {
  const out = Object.fromEntries(Object.keys(THEMES).map((k) => [k, 0])) as Record<Theme, number>;
  for (const r of reviews) {
    for (const [k, patterns] of Object.entries(THEMES) as [Theme, readonly RegExp[]][]) {
      if (patterns.some((p) => p.test(r.text))) out[k]++;
    }
  }
  return out;
}

/** Free tier: average, count and the 1-2 most frequent themes (positive or negative). */
export function reviewSummary(reviews: ReviewInput[]): { avg: number | null; count: number; themes: Theme[] } {
  if (reviews.length === 0) return { avg: null, count: 0, themes: [] };
  const avg = Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10;
  const counts = themeCounts(reviews);
  const themes = (Object.keys(counts) as Theme[])
    .filter((k) => counts[k] > 0)
    .sort((a, b) => counts[b] - counts[a])
    .slice(0, 2);
  return { avg, count: reviews.length, themes };
}

/** Categories both the Wanderer and the tour care about (for the reason text). */
export function sharedCategories(profile: Profile | null, tagsJson: string, max = 2): Dimension[] {
  if (!profile) return [];
  const tags = parseTags(tagsJson);
  return DIMENSIONS.filter((d) => profile.interests[d] >= 2 && tags[d] >= 2)
    .sort((a, b) => profile.interests[b] * tags[b] - profile.interests[a] * tags[a])
    .slice(0, max);
}

export type ReasonCode = "match" | "smallGroup" | "calm" | "stories" | "rating" | "budget" | "profileOnly";
export type Warning = { code: "late" | "crowded" | "long" | "bigGroup"; n: number };

export type ScoredTour = {
  id: string;
  title: string;
  score: number;
  reasons: ReasonCode[];
  categories: Dimension[];
  warnings: Warning[];
};

/** Weight of reviews in the final score: grows with the number of reviews, at most 0.5. */
export function reviewWeight(count: number) {
  return Math.min(0.5, count / 20);
}

export function scoreTour(profile: Profile | null, t: FavoriteTourInput, cheapest: number): ScoredTour {
  const reasons: ReasonCode[] = [];
  const warnings: Warning[] = [];
  const match = tourMatch(profile, t.tags) ?? 50;
  const categories = sharedCategories(profile, t.tags);
  if (categories.length > 0) reasons.push("match");

  const relaxed = (profile?.tempo ?? 3) <= 2;
  const wantsSmall = profile ? profile.group !== "group" : false;
  const lowBudget = (profile?.budget ?? 2) === 1;

  // Profile part: quiz match, adjusted for format fit the doc lists (duration, group size, price)
  let profileScore = match;
  if (wantsSmall && t.maxGroup <= 8) profileScore += 8;
  if (wantsSmall && t.maxGroup >= 20) {
    profileScore -= 8;
    warnings.push({ code: "bigGroup", n: t.maxGroup });
  }
  if (relaxed && t.durationMinutes > 360) profileScore -= 6;
  if (lowBudget && cheapest > 0) {
    if (t.price <= cheapest * 1.2) {
      profileScore += 6;
      reasons.push("budget");
    } else profileScore -= Math.min(15, ((t.price - cheapest) / cheapest) * 10);
  }

  // Review part
  const n = t.reviews.length;
  let reviewScore = 0;
  if (n > 0) {
    const avg = t.reviews.reduce((s, r) => s + r.rating, 0) / n;
    const c = themeCounts(t.reviews);
    reviewScore = (avg / 5) * 80;
    if (avg >= 4.7) reasons.push("rating");
    if (c.smallGroup > 0 && wantsSmall) {
      reviewScore += 10;
      reasons.push("smallGroup");
    }
    if (c.calm > 0 && relaxed) {
      reviewScore += 10;
      reasons.push("calm");
    }
    if (c.calm > 0 && (profile?.tempo ?? 3) >= 4) reviewScore -= 5;
    if (c.stories > 0 && profile && profile.interests.history >= 2) {
      reviewScore += 5;
      reasons.push("stories");
    }
    if (c.crowded > 0) {
      reviewScore -= 5 * c.crowded;
      warnings.push({ code: "crowded", n: c.crowded });
    }
    if (c.late > 0) {
      reviewScore -= 4 * c.late;
      warnings.push({ code: "late", n: c.late });
    }
    if (c.long > 0) warnings.push({ code: "long", n: c.long });
  } else {
    reasons.push("profileOnly");
  }

  const w = reviewWeight(n);
  const score = Math.round((1 - w) * profileScore + w * reviewScore);
  return { id: t.id, title: t.title, score, reasons, categories, warnings };
}

/** Best tour first. Ties: more reviews first, then cheaper. */
export function pickFavorite(profile: Profile | null, tours: FavoriteTourInput[]): { best: ScoredTour; ranked: ScoredTour[] } | null {
  if (tours.length === 0) return null;
  const cheapest = Math.min(...tours.map((t) => t.price));
  const byId = new Map(tours.map((t) => [t.id, t]));
  const ranked = tours
    .map((t) => scoreTour(profile, t, cheapest))
    .sort((a, b) => b.score - a.score || byId.get(b.id)!.reviews.length - byId.get(a.id)!.reviews.length || byId.get(a.id)!.price - byId.get(b.id)!.price);
  return { best: ranked[0], ranked };
}
