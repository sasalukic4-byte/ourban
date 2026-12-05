"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { bookingQuote, hasPass } from "@/lib/pass";
import {
  ACTIVE_BOOKING_STATUSES,
  addRating,
  badDayCheck,
  canCancelFree,
  canMoveTo,
  canReportProblem,
  canReviewTour,
  commissionFor,
} from "@/lib/booking-rules";
import { badDayContext, freeSeats, visibleTourWhere } from "@/lib/guided";
import { isSuspended } from "@/lib/rules";
import { getT } from "@/i18n/server";
import type { FormState } from "./auth";

const BookSchema = z.object({
  tourId: z.string().min(1),
  slotId: z.string().min(1),
  groupSize: z.coerce.number().int().min(1).max(50),
  ref: z.string().max(40).optional(),
});

class BookingError extends Error {}

/**
 * Guided booking with simulated payment (production: Stripe Checkout in test mode,
 * Stripe Connect pays the Pro Guide minus our commission). Escrow: we hold the money and the
 * Pro Guide is paid only after the tour starts. The booking starts PENDING until the Pro Guide
 * confirms; a rejection means a refund. Tours of agencies with an expired license cannot be booked.
 */
export async function bookTour(_prev: FormState, formData: FormData): Promise<FormState> {
  const explorer = await requireUser("EXPLORER");
  const { t } = await getT();
  if (isSuspended(explorer)) return { error: t("common.suspended") };
  const parsed = BookSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("common.errors.required") };
  const { tourId, slotId, groupSize, ref } = parsed.data;

  // Referral only counts if it really is an Insider (and not the Explorer themself)
  let referrerId: string | null = null;
  if (ref) {
    const r = await db.user.findUnique({ where: { id: ref }, select: { id: true, role: true } });
    if (r && r.role === "INSIDER" && r.id !== explorer.id) referrerId = r.id;
  }

  const code = `BK-${randomBytes(3).toString("hex").toUpperCase()}`;
  let bookingId: string;
  try {
    bookingId = await db.$transaction(async (tx) => {
      const tour = await tx.tour.findFirst({ where: { id: tourId, ...visibleTourWhere() }, include: { agency: true } });
      if (!tour) throw new BookingError(t("guided.booking.errTour"));
      const slot = await tx.tourSlot.findUnique({
        where: { id: slotId },
        include: { bookings: { where: { status: { in: [...ACTIVE_BOOKING_STATUSES] } }, select: { groupSize: true } } },
      });
      if (!slot || slot.tourId !== tour.id || slot.startsAt.getTime() <= Date.now()) throw new BookingError(t("guided.booking.errSlot"));
      const free = freeSeats(slot);
      if (groupSize > free || groupSize > tour.maxGroup) throw new BookingError(t("guided.booking.errSeats"));
      const q = bookingQuote(tour.price, groupSize, tour.agency.commissionRate, hasPass(explorer));
      const b = await tx.booking.create({
        data: {
          tourId: tour.id,
          slotId: slot.id,
          explorerId: explorer.id,
          groupSize,
          totalPrice: q.total,
          // 0 while the agency is commission-free (first 6 months), otherwise its rate
          commission: commissionFor(q.total, tour.agency.commissionRate, tour.agency.commissionFreeUntil),
          discount: q.discount,
          referrerId,
          code,
        },
      });
      return b.id;
    });
  } catch (e) {
    if (e instanceof BookingError) return { error: e.message };
    throw e;
  }
  revalidatePath("/pro/bookings");
  redirect(`/bookings/${bookingId}`);
}

/** An Insider recommends a Pro Guide tour (5+ recommendations -> "Insiders' pick" label). */
export async function recommendTour(formData: FormData) {
  const insider = await requireUser("INSIDER");
  const tourId = z.string().min(1).safeParse(formData.get("tourId"));
  if (!tourId.success) return;
  const tour = await db.tour.findUnique({ where: { id: tourId.data }, select: { id: true } });
  if (!tour) return;
  await db.tourRecommendation.upsert({
    where: { insiderId_tourId: { insiderId: insider.id, tourId: tour.id } },
    create: { insiderId: insider.id, tourId: tour.id },
    update: {},
  });
  revalidatePath(`/guided/${tour.id}`);
}

// ---------------------------------------------------------------------------
// After booking: cancel, "Loš dan", refund guarantee, review.
// Plain form actions; the result is shown on /bookings/[id] through ?m= / ?err=.

const IdSchema = z.string().min(1).max(40);

async function ownBooking(formData: FormData) {
  const user = await requireUser("EXPLORER");
  const id = IdSchema.safeParse(formData.get("bookingId"));
  if (!id.success) redirect("/bookings");
  const b = await db.booking.findUnique({
    where: { id: id.data },
    include: { slot: true, tour: { select: { id: true, durationMinutes: true } } },
  });
  if (!b || b.explorerId !== user.id) redirect("/bookings");
  const state = { status: b.status, startsAt: b.slot.startsAt, durationMinutes: b.tour.durationMinutes, problemReportedAt: b.problemReportedAt };
  return { user, b, state };
}

function back(id: string, q: string): never {
  revalidatePath(`/bookings/${id}`);
  revalidatePath("/bookings");
  revalidatePath("/pro/bookings");
  redirect(`/bookings/${id}?${q}`);
}

/** Free cancellation (24h+ before the start): full refund. */
export async function cancelBooking(formData: FormData) {
  const { b, state } = await ownBooking(formData);
  if (!canCancelFree(state)) back(b.id, "err=notAllowed");
  await db.booking.update({
    where: { id: b.id },
    data: { status: "CANCELLED", cancelledAt: new Date(), refundAmount: b.totalPrice },
  });
  back(b.id, "m=cancelled");
}

/** "Loš dan" with a refund. City Pass, once per trip, under 24h but 2h+ before the start. */
export async function badDayCancel(formData: FormData) {
  const { user, b, state } = await ownBooking(formData);
  const check = badDayCheck(state, await badDayContext(user));
  if (!check.ok) back(b.id, `err=${check.reason}`);
  await db.booking.update({
    where: { id: b.id },
    data: { status: "CANCELLED", cancelledAt: new Date(), refundAmount: b.totalPrice, badDay: true },
  });
  back(b.id, "m=badDayCancelled");
}

/** "Loš dan" by moving to another slot of the same tour (the agency loses nothing). */
export async function badDayMove(formData: FormData) {
  const { user, b, state } = await ownBooking(formData);
  const check = badDayCheck(state, await badDayContext(user));
  if (!check.ok) back(b.id, `err=${check.reason}`);
  const slotId = IdSchema.safeParse(formData.get("slotId"));
  if (!slotId.success) back(b.id, "err=notAllowed");
  const moved = await db.$transaction(async (tx) => {
    const slot = await tx.tourSlot.findUnique({
      where: { id: slotId.data },
      include: { bookings: { where: { status: { in: [...ACTIVE_BOOKING_STATUSES] } }, select: { groupSize: true } } },
    });
    if (!slot || slot.tourId !== b.tourId) return false;
    if (!canMoveTo({ id: slot.id, startsAt: slot.startsAt, free: freeSeats(slot) }, b.slotId, b.groupSize)) return false;
    await tx.booking.update({ where: { id: b.id }, data: { slotId: slot.id, badDay: true } });
    return true;
  });
  back(b.id, moved ? "m=badDayMoved" : "err=notAllowed");
}

const TextSchema = z.string().trim().min(10).max(1000);

/** Refund guarantee: "not held as described", within 24h after the end. The team checks and refunds. */
export async function reportProblem(formData: FormData) {
  const { b, state } = await ownBooking(formData);
  if (!canReportProblem(state)) back(b.id, "err=notAllowed");
  const note = TextSchema.safeParse(formData.get("note"));
  if (!note.success) back(b.id, "err=text");
  await db.booking.update({ where: { id: b.id }, data: { problemReportedAt: new Date(), problemNote: note.data } });
  back(b.id, "m=problem");
}

/** Only a confirmed, finished in-app booking may review the tour (source APP). One review per booking. */
export async function reviewTour(formData: FormData) {
  const { user, b, state } = await ownBooking(formData);
  if (!canReviewTour(state)) back(b.id, "err=notAllowed");
  const rating = z.coerce.number().int().min(1).max(5).safeParse(formData.get("rating"));
  const text = TextSchema.safeParse(formData.get("text"));
  if (!rating.success) back(b.id, "err=notAllowed");
  if (!text.success) back(b.id, "err=text");
  const ok = await db.$transaction(async (tx) => {
    const existing = await tx.tourReview.findFirst({ where: { bookingId: b.id }, select: { id: true } });
    if (existing) return false;
    const tour = await tx.tour.findUniqueOrThrow({ where: { id: b.tourId }, select: { rating: true, reviewCount: true } });
    await tx.tourReview.create({
      data: { tourId: b.tourId, authorName: user.name, country: user.country, rating: rating.data, text: text.data, source: "APP", bookingId: b.id },
    });
    await tx.tour.update({ where: { id: b.tourId }, data: addRating(tour.rating, tour.reviewCount, rating.data) });
    return true;
  });
  revalidatePath(`/guided/${b.tourId}`);
  back(b.id, ok ? "m=reviewed" : "err=notAllowed");
}
