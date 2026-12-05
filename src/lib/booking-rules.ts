/**
 * Guided bookings: what makes booking in the app better than booking directly
 * (concept doc, "Guided: sigurnost po razumnoj ceni" and "Loš dan"). Pure functions, unit-tested.
 *
 * - Escrow: we hold the money; the Pathmaker gets it only after the tour starts.
 * - Free cancellation up to 24h before the start, full refund, for every in-app booking.
 * - "Loš dan" (City Pass): once per trip, when free cancellation no longer applies
 *   (under 24h) but at least 2h before the start: move to another slot of the same tour
 *   (preferred, the agency loses nothing) or cancel with a refund.
 * - Refund guarantee: "not held as described", reported within 24h after the tour ends.
 * - Commission: 0% while the agency is in its first 6 months (commissionFreeUntil), otherwise its rate (12-15%).
 */

const H = 3_600_000;

export const FREE_CANCEL_HOURS = 24;
export const BAD_DAY_MIN_HOURS = 2;
export const PROBLEM_REPORT_HOURS = 24;
/** Statuses that hold seats and can still be cancelled. */
export const ACTIVE_BOOKING_STATUSES = ["PENDING", "CONFIRMED"] as const;

export type BookingState = {
  status: string;
  startsAt: Date;
  durationMinutes: number;
  problemReportedAt?: Date | null;
};

export function isActiveBooking(status: string) {
  return (ACTIVE_BOOKING_STATUSES as readonly string[]).includes(status);
}

export function tourEnd(startsAt: Date, durationMinutes: number) {
  return new Date(startsAt.getTime() + durationMinutes * 60_000);
}

function hoursLeft(b: BookingState, now: Date) {
  return (b.startsAt.getTime() - now.getTime()) / H;
}

/** Free cancellation (full refund): active booking, at least 24h before the start. */
export function canCancelFree(b: BookingState, now = new Date()) {
  return isActiveBooking(b.status) && hoursLeft(b, now) >= FREE_CANCEL_HOURS;
}

export type BadDayContext = { hasPass: boolean; usedThisTrip: boolean };

export type BadDayCheck = { ok: true } | { ok: false; reason: "noPass" | "used" | "useFree" | "tooLate" | "inactive" };

/** "Loš dan": City Pass, once per trip, under 24h but at least 2h before the start. */
export function badDayCheck(b: BookingState, ctx: BadDayContext, now = new Date()): BadDayCheck {
  if (!isActiveBooking(b.status)) return { ok: false, reason: "inactive" };
  const left = hoursLeft(b, now);
  if (left >= FREE_CANCEL_HOURS) return { ok: false, reason: "useFree" };
  if (left < BAD_DAY_MIN_HOURS) return { ok: false, reason: "tooLate" };
  if (!ctx.hasPass) return { ok: false, reason: "noPass" };
  if (ctx.usedThisTrip) return { ok: false, reason: "used" };
  return { ok: true };
}

/** The trip a "Loš dan" belongs to: the Wanderer's trip dates, else the pass period, else the last 7 days. */
export function tripWindow(
  u: { tripStart: Date | null; tripEnd: Date | null; passPurchasedAt?: Date | null; passUntil: Date | null },
  now = new Date(),
): { from: Date; to: Date } {
  if (u.tripStart && u.tripEnd) return { from: u.tripStart, to: new Date(u.tripEnd.getTime() + 24 * H) };
  if (u.passUntil && u.passPurchasedAt) return { from: u.passPurchasedAt, to: u.passUntil };
  return { from: new Date(now.getTime() - 7 * 24 * H), to: new Date(now.getTime() + 7 * 24 * H) };
}

/** Was a "Loš dan" already used in this trip? Counts the moment it was used (cancelledAt or the move). */
export function badDayUsed(bookings: { badDay: boolean; usedAt: Date | null }[], window: { from: Date; to: Date }) {
  return bookings.some((b) => b.badDay && b.usedAt && b.usedAt >= window.from && b.usedAt <= window.to);
}

/** Refund guarantee: confirmed tour that has ended, reported within 24h after the end, once. */
export function canReportProblem(b: BookingState, now = new Date()) {
  if (b.status !== "CONFIRMED" || b.problemReportedAt) return false;
  const end = tourEnd(b.startsAt, b.durationMinutes).getTime();
  return now.getTime() >= end && now.getTime() - end <= PROBLEM_REPORT_HOURS * H;
}

/** Only Wanderers who booked here and whose tour has ended may review it. */
export function canReviewTour(b: BookingState, now = new Date()) {
  return b.status === "CONFIRMED" && now.getTime() >= tourEnd(b.startsAt, b.durationMinutes).getTime();
}

/** A slot the booking may be moved to on a "Loš dan": same tour, later than 2h from now, enough free seats. */
export function canMoveTo(slot: { startsAt: Date; free: number; id: string }, currentSlotId: string, groupSize: number, now = new Date()) {
  return slot.id !== currentSlotId && slot.startsAt.getTime() - now.getTime() >= BAD_DAY_MIN_HOURS * H && slot.free >= groupSize;
}

/** Our commission: 0 during the commission-free period, otherwise rounded share of the total. */
export function commissionFor(total: number, rate: number, commissionFreeUntil: Date | null | undefined, now = new Date()) {
  if (commissionFreeUntil && commissionFreeUntil > now) return 0;
  return Math.round(total * rate);
}

/** New average after one more review (tour.rating / reviewCount are kept denormalised for the catalog). */
export function addRating(avg: number, count: number, rating: number) {
  const n = count + 1;
  return { rating: Math.round(((avg * count + rating) / n) * 10) / 10, reviewCount: n };
}
