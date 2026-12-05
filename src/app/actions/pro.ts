"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { DIMENSIONS, LANGUAGES } from "@/lib/matching";
import { POINTS } from "@/lib/rules";
import { awardPoints } from "@/lib/queries";
import { maskContactInfo } from "@/lib/privacy";
import { getT } from "@/i18n/server";
import type { FormState } from "./auth";

async function myAgency() {
  const user = await requireUser("PRO_GUIDE");
  const agency = await db.agency.findUnique({ where: { ownerId: user.id } });
  return { user, agency };
}

async function ownTour(tourId: string) {
  const { agency } = await myAgency();
  if (!agency) return null;
  const tour = await db.tour.findUnique({ where: { id: tourId } });
  return tour && tour.agencyId === agency.id ? tour : null;
}

const TourSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(5).max(100),
  description: z.string().trim().min(20).max(2000),
  descriptionEn: z.string().trim().max(2000).optional(),
  category: z.enum(DIMENSIONS),
  durationValue: z.coerce.number().positive().max(60),
  durationUnit: z.enum(["hours", "days"]),
  price: z.coerce.number().int().min(0).max(5000),
  maxGroup: z.coerce.number().int().min(1).max(200),
  photos: z.string().trim().max(200).optional(),
  active: z.literal("on").optional(),
});

/** Create or update a tour of the signed-in Pro Guide's own agency. */
export async function saveTour(_prev: FormState, formData: FormData): Promise<FormState> {
  const { agency } = await myAgency();
  const { t } = await getT();
  if (!agency) return { error: t("pro.noAgency") };
  const parsed = TourSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("pro.form.errInvalid") };
  const languages = formData.getAll("languages").filter((l): l is (typeof LANGUAGES)[number] => (LANGUAGES as readonly string[]).includes(String(l)));
  if (languages.length === 0) return { error: t("pro.form.errLang") };
  const tags: Record<string, number> = {};
  for (const d of DIMENSIONS) {
    const v = Math.round(Number(formData.get(`tag_${d}`) ?? 0));
    if (v > 0) tags[d] = Math.min(3, v);
  }
  const d = parsed.data;
  const durationMinutes = Math.round(d.durationUnit === "days" ? d.durationValue * 1440 : d.durationValue * 60);
  const photos = (d.photos ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, 8)
    .join(",");
  const data = {
    title: d.title,
    description: maskContactInfo(d.description).text,
    descriptionEn: maskContactInfo(d.descriptionEn ?? "").text,
    category: d.category,
    tags: JSON.stringify(tags),
    durationMinutes,
    price: d.price,
    maxGroup: d.maxGroup,
    languages: languages.join(","),
    photos,
    active: d.active === "on",
  };

  if (d.id) {
    const tour = await ownTour(d.id);
    if (!tour) return { error: t("common.errors.notAllowed") };
    await db.tour.update({ where: { id: tour.id }, data });
    revalidatePath(`/pro/tours/${tour.id}`);
    revalidatePath("/pro");
    return { ok: true };
  }
  const tour = await db.tour.create({ data: { ...data, agencyId: agency.id, city: agency.city } });
  revalidatePath("/pro");
  redirect(`/pro/tours/${tour.id}`);
}

const SlotSchema = z.object({ tourId: z.string().min(1), startsAt: z.string().min(1), capacity: z.coerce.number().int().min(1).max(200) });

export async function addSlot(_prev: FormState, formData: FormData): Promise<FormState> {
  const { t } = await getT();
  const parsed = SlotSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("common.errors.required") };
  const tour = await ownTour(parsed.data.tourId);
  if (!tour) return { error: t("common.errors.notAllowed") };
  const startsAt = new Date(parsed.data.startsAt);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) return { error: t("pro.slots.errSlot") };
  await db.tourSlot.create({ data: { tourId: tour.id, startsAt, capacity: parsed.data.capacity } });
  revalidatePath(`/pro/tours/${tour.id}`);
  return { ok: true };
}

export async function removeSlot(formData: FormData) {
  const slotId = String(formData.get("slotId") ?? "");
  const slot = await db.tourSlot.findUnique({ where: { id: slotId }, include: { _count: { select: { bookings: { where: { status: { in: ["PENDING", "CONFIRMED"] } } } } } } });
  if (!slot) return;
  const tour = await ownTour(slot.tourId);
  if (!tour || slot._count.bookings > 0) return;
  await db.tourSlot.delete({ where: { id: slot.id } });
  revalidatePath(`/pro/tours/${tour.id}`);
}

/**
 * Pro Guide confirms or rejects a paid booking. Rejection = refund (simulated).
 * A confirmed booking that came through an Insider's link earns that Insider points, once.
 */
export async function respondBooking(formData: FormData) {
  const { agency } = await myAgency();
  if (!agency) return;
  const bookingId = String(formData.get("bookingId") ?? "");
  const decision = formData.get("decision");
  if (decision !== "confirm" && decision !== "reject") return;
  const booking = await db.booking.findUnique({ where: { id: bookingId }, include: { tour: true } });
  if (!booking || booking.tour.agencyId !== agency.id || booking.status !== "PENDING") return;

  await db.$transaction(async (tx) => {
    const updated = await tx.booking.updateMany({
      where: { id: booking.id, status: "PENDING" },
      data: { status: decision === "confirm" ? "CONFIRMED" : "REJECTED", respondedAt: new Date() },
    });
    if (updated.count === 0 || decision !== "confirm" || !booking.referrerId) return;
    const already = await tx.pointsEntry.count({ where: { reason: "TOUR_REFERRAL", refId: booking.id } });
    if (already === 0) await awardPoints(tx, booking.referrerId, POINTS.tourReferral, "TOUR_REFERRAL", booking.id);
  });
  revalidatePath("/pro/bookings");
  revalidatePath(`/bookings/${booking.id}`);
}

const ContactsSchema = z.object({
  phone: z.string().trim().max(30).regex(/^[+\d\s()/-]*$/),
  website: z.string().trim().max(120).regex(/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/\S*)?$|^$/i),
  instagram: z.string().trim().max(40).regex(/^@?[\w.]*$/),
});

/** Pathmaker contacts. Wanderers see them only after paying for a booking (anti-bypass). */
export async function saveContacts(_prev: FormState, formData: FormData): Promise<FormState> {
  const { agency } = await myAgency();
  const { t } = await getT();
  if (!agency) return { error: t("pro.noAgency") };
  const parsed = ContactsSchema.safeParse({
    phone: formData.get("phone") ?? "",
    website: formData.get("website") ?? "",
    instagram: formData.get("instagram") ?? "",
  });
  if (!parsed.success) return { error: t("pro.contacts.errInvalid") };
  const d = parsed.data;
  await db.agency.update({
    where: { id: agency.id },
    data: { phone: d.phone || null, website: d.website || null, instagram: d.instagram ? d.instagram.replace(/^@?/, "@") : null },
  });
  revalidatePath("/pro");
  return { ok: true };
}
