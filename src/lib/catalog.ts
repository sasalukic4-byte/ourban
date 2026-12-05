/**
 * Guided catalog: listing quality and the "Recommended" ranking.
 * Pure functions, unit-tested.
 *
 * Recommended = 40% quiz match + 25% rating & review count + 15% listing quality
 *             + 10% responsiveness (average of confirmation speed and share of confirmed bookings)
 *             + 10% price vs similar tours.
 * Paid placements are always labelled and never move other offers.
 */
import { DIMENSIONS, parseLanguages, parseTags } from "./matching";

export type QualityTip = "photos" | "descriptionLong" | "english" | "languages" | "tags" | "slots";

export type TourForQuality = {
  title: string;
  description: string;
  descriptionEn: string;
  photos: string;
  languages: string;
  tags: string;
  slotCount: number;
};

/** Listing completeness 0-100 with tips (e.g. "add 3 more photos and an English description"). */
export function listingQuality(t: TourForQuality): { pct: number; tips: { tip: QualityTip; n?: number }[] } {
  const tips: { tip: QualityTip; n?: number }[] = [];
  let score = 0;
  const photos = t.photos.split(",").filter(Boolean).length;
  score += Math.min(photos, 4) * 6; // 24
  if (photos < 4) tips.push({ tip: "photos", n: 4 - photos });
  if (t.description.trim().length >= 150) score += 20;
  else tips.push({ tip: "descriptionLong" });
  if (t.descriptionEn.trim().length >= 80) score += 16;
  else tips.push({ tip: "english" });
  const langs = parseLanguages(t.languages).length;
  score += Math.min(langs, 2) * 7; // 14
  if (langs < 2) tips.push({ tip: "languages" });
  const tags = parseTags(t.tags);
  const tagCount = DIMENSIONS.filter((d) => tags[d] > 0).length;
  score += Math.min(tagCount, 3) * 4; // 12
  if (tagCount < 3) tips.push({ tip: "tags" });
  if (t.slotCount > 0) score += 14;
  else tips.push({ tip: "slots" });
  return { pct: Math.min(100, score), tips };
}

export type RankInput = {
  match: number | null; // 0-100
  rating: number; // 0-5
  reviewCount: number;
  quality: number; // 0-100
  avgResponseMin: number;
  price: number;
  categoryAvgPrice: number;
  /** Confirmed / (confirmed + declined) bookings of the agency, 0-1. Unknown (no answers yet) = speed only. */
  confirmedShare?: number | null;
};

export const RANK_WEIGHTS = { match: 0.4, rating: 0.25, quality: 0.15, response: 0.1, price: 0.1 } as const;

export function recommendedScore(r: RankInput): number {
  const match = (r.match ?? 50) / 100;
  // rating weighted by confidence: few reviews count less
  const confidence = Math.min(1, Math.log10(1 + r.reviewCount) / 2);
  const rating = (r.rating / 5) * (0.5 + 0.5 * confidence);
  const quality = r.quality / 100;
  const speed = Math.max(0, 1 - r.avgResponseMin / 480);
  const response = r.confirmedShare === undefined || r.confirmedShare === null ? speed : (speed + Math.max(0, Math.min(1, r.confirmedShare))) / 2;
  const price = r.categoryAvgPrice > 0 ? Math.max(0, Math.min(1, 1.5 - r.price / r.categoryAvgPrice)) : 0.5;
  return (
    RANK_WEIGHTS.match * match +
    RANK_WEIGHTS.rating * rating +
    RANK_WEIGHTS.quality * quality +
    RANK_WEIGHTS.response * response +
    RANK_WEIGHTS.price * price
  );
}

export type DurationBucket = "short" | "half" | "full" | "multi";
export function durationBucket(min: number): DurationBucket {
  if (min <= 180) return "short";
  if (min <= 360) return "half";
  if (min < 1440) return "full";
  return "multi";
}

export const INSIDER_PICK_THRESHOLD = 5;
export const FAST_REPLY_MINUTES = 60;
