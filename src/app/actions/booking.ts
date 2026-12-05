"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getRequestForUser, matchUsers, contactVisible } from "@/lib/queries";
import { quote, POINTS } from "@/lib/pricing";
import { maskContactInfo } from "@/lib/privacy";
import type { FormState } from "./auth";

const RequestSchema = z.object({
  experienceId: z.string().min(1),
  date: z.string().min(1, "Izaberite datum"),
  groupSize: z.coerce.number().int().min(1).max(20),
  note: z.string().trim().max(500).optional(),
});

/** Tourist sends a booking request for one of a host's experiences. */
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
  if (groupSize > exp.maxGroup) return { error: `Najviše ${exp.maxGroup} osoba za ovu turu` };

  const q = quote(exp.pricePerPerson, groupSize);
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
      totalPrice: q.total,
      platformFee: q.fee,
      matchScore: m?.score ?? 0,
      messages: cleanNote ? { create: { senderId: tourist.id, body: cleanNote } } : undefined,
    },
  });
  redirect(`/requests/${req.id}`);
}

const IdSchema = z.object({ requestId: z.string().min(1) });

/** Host accepts or declines a pending request. */
export async function respondToRequest(formData: FormData) {
  const host = await requireUser("LOCAL");
  const { requestId } = IdSchema.parse(Object.fromEntries(formData));
  const accept = formData.get("decision") === "accept";
  const req = await getRequestForUser(host, requestId);
  if (!req || req.localId !== host.id || req.status !== "PENDING") return;
  await db.tourRequest.update({
    where: { id: req.id },
    data: { status: accept ? "ACCEPTED" : "DECLINED" },
  });
  revalidatePath(`/requests/${req.id}`);
}

/**
 * Tourist pays (simulated). In production this is a Stripe Checkout session with
 * the money held until the tour happens, then paid out minus commission (Stripe Connect).
 */
export async function payRequest(formData: FormData) {
  const tourist = await requireUser("TOURIST");
  const { requestId } = IdSchema.parse(Object.fromEntries(formData));
  const req = await getRequestForUser(tourist, requestId);
  if (!req || req.touristId !== tourist.id || req.status !== "ACCEPTED") return;
  await db.tourRequest.update({ where: { id: req.id }, data: { status: "PAID" } });
  revalidatePath(`/requests/${req.id}`);
}

/** Host marks the tour as done; earns points. */
export async function completeRequest(formData: FormData) {
  const host = await requireUser("LOCAL");
  const { requestId } = IdSchema.parse(Object.fromEntries(formData));
  const req = await getRequestForUser(host, requestId);
  if (!req || req.localId !== host.id || req.status !== "PAID") return;
  await db.$transaction([
    db.tourRequest.update({ where: { id: req.id }, data: { status: "COMPLETED" } }),
    db.user.update({ where: { id: host.id }, data: { points: { increment: POINTS.completedTour } } }),
  ]);
  revalidatePath(`/requests/${req.id}`);
}

/** Either side cancels before the tour (refund handling would go here). */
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

const ReviewSchema = z.object({
  requestId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(500).optional(),
});

/** Only the tourist of a COMPLETED booking can review, once: every review is verified. */
export async function leaveReview(formData: FormData) {
  const tourist = await requireUser("TOURIST");
  const parsed = ReviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return;
  const req = await getRequestForUser(tourist, parsed.data.requestId);
  if (!req || req.touristId !== tourist.id || req.status !== "COMPLETED" || req.review) return;
  await db.$transaction([
    db.review.create({
      data: {
        requestId: req.id,
        authorId: tourist.id,
        targetId: req.localId,
        rating: parsed.data.rating,
        comment: parsed.data.comment ?? "",
      },
    }),
    ...(parsed.data.rating === 5
      ? [db.user.update({ where: { id: req.localId }, data: { points: { increment: POINTS.fiveStarReview } } })]
      : []),
  ]);
  revalidatePath(`/requests/${req.id}`);
}
