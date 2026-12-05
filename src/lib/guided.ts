import "server-only";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { parseLanguages, parseProfile, tourMatch, type Dimension } from "./matching";
import { ACTIVE_BOOKING_STATUSES, badDayUsed, tripWindow } from "./booking-rules";
import { hasPass } from "./pass";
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
  slots: {
    where: { startsAt: { gt: new Date(0) } },
    orderBy: { startsAt: "asc" },
    include: { bookings: { where: { status: { in: [...ACTIVE_BOOKING_STATUSES] } }, select: { groupSize: true } } },
  },
  _count: { select: { recommendations: true, bookings: true } },
} satisfies Prisma.TourInclude;

export type CatalogTour = Prisma.TourGetPayload<{ include: typeof tourInclude }> & {
  match: number | null;
  quality: number;
  score: number;
  badges: ("licensed" | "topRated" | "fastReply" | "insiderPick")[];
  freeSlots: { id: string; startsAt: Date; free: number }[];
};

/**
 * Tours visible to Wanderers: active, agency APPROVED (license checked, level 3) and license not expired.
 * An expired license pauses all of the agency's tours automatically until it is renewed.
 */
export function visibleTourWhere(now = new Date()): Prisma.TourWhereInput {
  return {
    active: true,
    agency: { status: "APPROVED", OR: [{ licenseExpiresAt: null }, { licenseExpiresAt: { gt: now } }] },
  };
}

/** Confirmed / (confirmed + declined) per agency, for the "Recommended" ranking. Null when nobody answered yet. */
async function confirmedShareByAgency(agencyIds: string[]) {
  const rows = await db.booking.groupBy({
    by: ["tourId", "status"],
    where: { tour: { agencyId: { in: agencyIds } }, status: { in: ["CONFIRMED", "REJECTED"] } },
    _count: { _all: true },
  });
  const tours = await db.tour.findMany({ where: { id: { in: [...new Set(rows.map((r) => r.tourId))] } }, select: { id: true, agencyId: true } });
  const agencyOfTour = new Map(tours.map((t) => [t.id, t.agencyId]));
  const acc = new Map<string, { ok: number; all: number }>();
  for (const r of rows) {
    const a = agencyOfTour.get(r.tourId);
    if (!a) continue;
    const cur = acc.get(a) ?? { ok: 0, all: 0 };
    cur.all += r._count._all;
    if (r.status === "CONFIRMED") cur.ok += r._count._all;
    acc.set(a, cur);
  }
  return new Map([...acc.entries()].map(([a, v]) => [a, v.all > 0 ? v.ok / v.all : null]));
}

/** Guided catalog for a city: only tours of APPROVED (licensed, level 3) Pathmakers, future slots only. */
export async function catalog(city: string, profileJson: string | null, f: CatalogFilters = {}): Promise<CatalogTour[]> {
  const profile = parseProfile(profileJson);
  const now = new Date();
  const tours = await db.tour.findMany({
    where: { city, ...visibleTourWhere(now) },
    include: tourInclude,
  });
  const shares = await confirmedShareByAgency([...new Set(tours.map((t) => t.agencyId))]);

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
      confirmedShare: shares.get(t.agencyId) ?? null,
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

/**
 * "Loš dan" context for a Wanderer: City Pass and whether it was already used on this trip.
 * A used day is a booking with badDay = true; its moment is cancelledAt (refund) or the new slot (move).
 */
export async function badDayContext(user: {
  id: string;
  passUntil: Date | null;
  passPurchasedAt: Date | null;
  tripStart: Date | null;
  tripEnd: Date | null;
}, now = new Date()) {
  const used = await db.booking.findMany({
    where: { explorerId: user.id, badDay: true },
    select: { cancelledAt: true, slot: { select: { startsAt: true } } },
  });
  const window = tripWindow(user, now);
  return {
    hasPass: hasPass(user, now),
    usedThisTrip: badDayUsed(used.map((b) => ({ badDay: true, usedAt: b.cancelledAt ?? b.slot.startsAt })), window),
  };
}

/** Free seats per slot (active bookings only). */
export function freeSeats(slot: { capacity: number; bookings: { groupSize: number }[] }) {
  return slot.capacity - slot.bookings.reduce((n, b) => n + b.groupSize, 0);
}
