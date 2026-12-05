"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { bookingQuote, hasPass } from "@/lib/pass";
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
 * Stripe Connect pays the Pro Guide minus our commission). The booking starts PENDING
 * until the Pro Guide confirms; a rejection means a refund.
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
      const tour = await tx.tour.findUnique({ where: { id: tourId }, include: { agency: true } });
      if (!tour || !tour.active || tour.agency.status !== "APPROVED") throw new BookingError(t("guided.booking.errTour"));
      const slot = await tx.tourSlot.findUnique({
        where: { id: slotId },
        include: { bookings: { where: { status: { not: "REJECTED" } }, select: { groupSize: true } } },
      });
      if (!slot || slot.tourId !== tour.id || slot.startsAt.getTime() <= Date.now()) throw new BookingError(t("guided.booking.errSlot"));
      const free = slot.capacity - slot.bookings.reduce((n, b) => n + b.groupSize, 0);
      if (groupSize > free || groupSize > tour.maxGroup) throw new BookingError(t("guided.booking.errSeats"));
      const q = bookingQuote(tour.price, groupSize, tour.agency.commissionRate, hasPass(explorer));
      const b = await tx.booking.create({
        data: {
          tourId: tour.id,
          slotId: slot.id,
          explorerId: explorer.id,
          groupSize,
          totalPrice: q.total,
          commission: q.commission,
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
