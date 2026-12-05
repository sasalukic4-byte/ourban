import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { parseLanguages, parseProfile, tourMatch, type Dimension } from "./matching";
import { durationBucket, FAST_REPLY_MINUTES, INSIDER_PICK_THRESHOLD, listingQuality, recommendedScore, type DurationBucket } from "./catalog";

export type CatalogFilters = {
  date?: string; // yyyy-mm-dd: has a free slot that day
  maxPrice?: number;
  duration?: DurationBucket;
  category?: Dimension;
  language?: string;
  sort?: "recommended" | "price" | "rating";
};

const tourInclude = {
  agency: { select: { id: true, name: true, logo: true, status: true, avgResponseMin: true, commissionRate: true } },
  slots: { where: { startsAt: { gt: new Date(0) } }, orderBy: { startsAt: "asc" }, include: { bookings: { where: { status: { not: "REJECTED" } }, select: { groupSize: true } } } },
  _count: { select: { recommendations: true, bookings: true } },
} satisfies Prisma.TourInclude;

export type CatalogTour = Prisma.TourGetPayload<{ include: typeof tourInclude }> & {
  match: number | null;
  quality: number;
  score: number;
  badges: ("licensed" | "topRated" | "fastReply" | "insiderPick")[];
  freeSlots: { id: string; startsAt: Date; free: number }[];
};

/** Guided catalog for a city: only tours of APPROVED (licensed, level 3) Pro Guides, future slots only. */
export async function catalog(city: string, profileJson: string | null, f: CatalogFilters = {}): Promise<CatalogTour[]> {
  const profile = parseProfile(profileJson);
  const now = new Date();
  const tours = await db.tour.findMany({
    where: { city, active: true, agency: { status: "APPROVED" } },
    include: tourInclude,
  });

  const avgByCat = new Map<string, number>();
  for (const cat of new Set(tours.map((t) => t.category))) {
    const same = tours.filter((t) => t.category === cat);
    avgByCat.set(cat, same.reduce((s, t) => s + t.price, 0) / same.length);
  }
  const bestInCat = new Map<string, string>();
  for (const t of tours) {
    const cur = bestInCat.get(t.category);
    const curTour = tours.find((x) => x.id === cur);
    if (t.reviewCount >= 5 && (!curTour || t.rating > curTour.rating)) bestInCat.set(t.category, t.id);
  }

  let list: CatalogTour[] = tours.map((t) => {
    const freeSlots = t.slots
      .filter((s) => s.startsAt > now)
      .map((s) => ({ id: s.id, startsAt: s.startsAt, free: s.capacity - s.bookings.reduce((n, b) => n + b.groupSize, 0) }))
      .filter((s) => s.free > 0);
    const quality = listingQuality({ ...t, slotCount: freeSlots.length }).pct;
    const m = tourMatch(profile, t.tags);
    const badges: CatalogTour["badges"] = ["licensed"];
    if (bestInCat.get(t.category) === t.id) badges.push("topRated");
    if (t.agency.avgResponseMin < FAST_REPLY_MINUTES) badges.push("fastReply");
    if (t._count.recommendations >= INSIDER_PICK_THRESHOLD) badges.push("insiderPick");
    const score = recommendedScore({
      match: m,
      rating: t.rating,
      reviewCount: t.reviewCount,
      quality,
      avgResponseMin: t.agency.avgResponseMin,
      price: t.price,
      categoryAvgPrice: avgByCat.get(t.category) ?? t.price,
    });
    return { ...t, match: m, quality, score, badges, freeSlots };
  });

  if (f.date) {
    const day = f.date;
    list = list.filter((t) => t.freeSlots.some((s) => s.startsAt.toISOString().slice(0, 10) === day));
  }
  if (f.maxPrice) list = list.filter((t) => t.price <= f.maxPrice!);
  if (f.duration) list = list.filter((t) => durationBucket(t.durationMinutes) === f.duration);
  if (f.category) list = list.filter((t) => t.category === f.category);
  if (f.language) list = list.filter((t) => parseLanguages(t.languages).includes(f.language!));

  const sort = f.sort ?? "recommended";
  list.sort((a, b) => (sort === "price" ? a.price - b.price : sort === "rating" ? b.rating - a.rating : b.score - a.score));
  return list;
}
