"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getRequestForUser, matchUsers, contactVisible } from "@/lib/queries";
import { agencyQuote, POINTS, MAX_REWARDED_TOURS_PER_PAIR } from "@/lib/pricing";
import { maskContactInfo } from "@/lib/privacy";
import { isCity } from "@/lib/cities";
import type { FormState } from "./auth";

/** Tourist picks the city they are travelling to. */
export async function setDestination(formData: FormData) {
  const user = await requireUser("TOURIST");
  const city = formData.get("city");
  if (!isCity(city)) return;
  await db.user.update({ where: { id: user.id }, data: { city } });
  revalidatePath("/", "layout");
}

// ---------------------------------------------------------------------------
// Meetups with locals (free; the local earns points)
// ---------------------------------------------------------------------------

const RequestSchema = z.object({
  experienceId: z.string().min(1),
  date: z.string().min(1, "Izaberite datum"),
  groupSize: z.coerce.number().int().min(1).max(20),
  note: z.string().trim().max(500).optional(),
});

export async function createRequest(_prev: FormState, formData: FormData): Promise<FormState> {
  const tourist = await requireUser("TOURIST");
  const parsed = RequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { experienceId, groupSize, note } = parsed.data;

  const date = new Date(parsed.data.date);
  if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) {
    return { error: "Datum mora biti u budućnosti" };
  }

  const exp = await db.experience.findUnique({ where: { id: experienceId }, include: { local: true } });
  if (!exp || !exp.active) return { error: "Ponuda više nije dostupna" };
  if (groupSize > exp.maxGroup) return { error: `Najviše ${exp.maxGroup} osoba za ovo iskustvo` };

  const open = await db.tourRequest.count({
    where: { touristId: tourist.id, localId: exp.localId, status: { in: ["PENDING", "ACCEPTED"] } },
  });
  if (open > 0) return { error: "Već imaš otvoren zahtev kod ovog lokalca" };

  const m = matchUsers(tourist, exp.local);
  const cleanNote = note ? maskContactInfo(note).text : "";

  const req = await db.tourRequest.create({
    data: {
      touristId: tourist.id,
      localId: exp.localId,
      experienceId: exp.id,
      date,
      groupSize,
      note: cleanNote,
      matchScore: m?.score ?? 0,
      messages: cleanNote ? { create: { senderId: tourist.id, body: cleanNote } } : undefined,
    },
  });
  redirect(`/requests/${req.id}`);
}

const IdSchema = z.object({ requestId: z.string().min(1) });

/** Local accepts or declines. Accepting reveals contacts to both sides. */
export async function respondToRequest(formData: FormData) {
  const host = await requireUser("LOCAL");
  const { requestId } = IdSchema.parse(Object.fromEntries(formData));
  const accept = formData.get("decision") === "accept";
  const req = await getRequestForUser(host, requestId);
  if (!req || req.localId !== host.id || req.status !== "PENDING") return;
  await db.tourRequest.update({ where: { id: req.id }, data: { status: accept ? "ACCEPTED" : "DECLINED" } });
  revalidatePath(`/requests/${req.id}`);
}

const ConfirmSchema = z.object({
  requestId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

/**
 * The TOURIST confirms the meetup happened and rates it. Only then does the local get points.
 * The local cannot award points to themselves; points per tourist-local pair are capped,
 * so friends cannot farm points with fake tours.
 */
export async function confirmTour(formData: FormData) {
  const tourist = await requireUser("TOURIST");
  const parsed = ConfirmSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const req = await getRequestForUser(tourist, parsed.data.requestId);
  if (!req || req.touristId !== tourist.id || req.status !== "ACCEPTED" || req.review) return;
  if (req.date.getTime() > Date.now() + 86400000) return; // cannot confirm a tour days before it happens

  const rewardedBefore = await db.tourRequest.count({
    where: { touristId: tourist.id, localId: req.localId, status: "COMPLETED", pointsAwarded: { gt: 0 } },
  });
  const points =
    rewardedBefore >= MAX_REWARDED_TOURS_PER_PAIR
      ? 0
      : POINTS.confirmedTour + (parsed.data.rating === 5 ? POINTS.fiveStarBonus : 0);

  await db.$transaction([
    db.tourRequest.update({ where: { id: req.id }, data: { status: "COMPLETED", pointsAwarded: points } }),
    db.review.create({
      data: {
        requestId: req.id,
        authorId: tourist.id,
        targetId: req.localId,
        rating: parsed.data.rating,
        comment: parsed.data.comment ? maskContactInfo(parsed.data.comment).text : "",
      },
    }),
    db.user.update({ where: { id: req.localId }, data: { points: { increment: points } } }),
  ]);
  revalidatePath(`/requests/${req.id}`);
}

export async function cancelRequest(formData: FormData) {
  const user = await requireUser();
  const { requestId } = IdSchema.parse(Object.fromEntries(formData));
  const req = await getRequestForUser(user, requestId);
  if (!req || !["PENDING", "ACCEPTED"].includes(req.status)) return;
  await db.tourRequest.update({ where: { id: req.id }, data: { status: "CANCELLED" } });
  revalidatePath(`/requests/${req.id}`);
}

const MessageSchema = z.object({
  requestId: z.string().min(1),
  body: z.string().trim().min(1).max(1000),
});

export async function sendMessage(formData: FormData) {
  const user = await requireUser();
  const parsed = MessageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const req = await getRequestForUser(user, parsed.data.requestId);
  if (!req || ["DECLINED", "CANCELLED"].includes(req.status)) return;
  const body = contactVisible(req.status) ? parsed.data.body : maskContactInfo(parsed.data.body).text;
  await db.message.create({ data: { requestId: req.id, senderId: user.id, body } });
  revalidatePath(`/requests/${req.id}`);
}

// ---------------------------------------------------------------------------
// Verified agency tours (paid through the platform; we earn a commission)
// ---------------------------------------------------------------------------

const AgencyBookingSchema = z.object({
  tourId: z.string().min(1),
  date: z.string().min(1, "Izaberite datum"),
  groupSize: z.coerce.number().int().min(1).max(30),
});

/**
 * Simulated payment. In production: Stripe Checkout, the agency receives the amount
 * minus our commission (Stripe Connect), and gets the booking in its partner dashboard.
 */
export async function bookAgencyTour(_prev: FormState, formData: FormData): Promise<FormState> {
  const tourist = await requireUser("TOURIST");
  const parsed = AgencyBookingSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const date = new Date(parsed.data.date);
  if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) return { error: "Datum mora biti u budućnosti" };

  const tour = await db.agencyTour.findUnique({ where: { id: parsed.data.tourId }, include: { agency: true } });
  if (!tour) return { error: "Tura više nije dostupna" };
  if (parsed.data.groupSize > tour.maxGroup) return { error: `Najviše ${tour.maxGroup} osoba` };

  const q = agencyQuote(tour.price, parsed.data.groupSize, tour.agency.commissionRate);
  const booking = await db.agencyBooking.create({
    data: {
      tourId: tour.id,
      touristId: tourist.id,
      date,
      groupSize: parsed.data.groupSize,
      totalPrice: q.total,
      commission: q.commission,
    },
  });
  redirect(`/bookings/${booking.id}`);
}
