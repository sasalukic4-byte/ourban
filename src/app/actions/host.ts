"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { DIMENSIONS } from "@/lib/matching";
import { POINTS, PREMIUM_PLANS } from "@/lib/pricing";
import { maskContactInfo } from "@/lib/privacy";
import { getSurvey, validateAnswers } from "@/lib/surveys";
import type { FormState } from "./auth";

const ExperienceSchema = z.object({
  title: z.string().trim().min(5, "Naslov je prekratak").max(80),
  description: z.string().trim().min(20, "Opis mora imati bar 20 karaktera").max(600),
  category: z.enum(DIMENSIONS),
  durationMinutes: z.coerce.number().int().min(30).max(720),
  maxGroup: z.coerce.number().int().min(1).max(20),
  area: z.string().trim().min(2).max(60),
});

export async function createExperience(_prev: FormState, formData: FormData): Promise<FormState> {
  const host = await requireUser("LOCAL");
  const parsed = ExperienceSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.experience.create({
    data: { ...parsed.data, description: maskContactInfo(parsed.data.description).text, localId: host.id },
  });
  revalidatePath("/host");
  return {};
}

export async function toggleExperience(formData: FormData) {
  const host = await requireUser("LOCAL");
  const id = String(formData.get("experienceId") ?? "");
  const exp = await db.experience.findUnique({ where: { id } });
  if (!exp || exp.localId !== host.id) return;
  await db.experience.update({ where: { id }, data: { active: !exp.active } });
  revalidatePath("/host");
}

const TipSchema = z.object({
  title: z.string().trim().min(5, "Naslov je prekratak").max(80),
  description: z.string().trim().min(20, "Opis mora imati bar 20 karaktera").max(500),
  category: z.enum(DIMENSIONS),
  area: z.string().trim().min(2).max(60),
});

/** Locals share hidden gems in their own city and earn points. */
export async function createTip(_prev: FormState, formData: FormData): Promise<FormState> {
  const host = await requireUser("LOCAL");
  const parsed = TipSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.$transaction([
    db.tip.create({
      data: { ...parsed.data, city: host.city, description: maskContactInfo(parsed.data.description).text, authorId: host.id },
    }),
    db.user.update({ where: { id: host.id }, data: { points: { increment: POINTS.localTip } } }),
  ]);
  revalidatePath("/tips");
  revalidatePath("/host");
  return {};
}

/** City survey: one response per local, per survey, per city. Points once. */
export async function submitSurvey(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("LOCAL");
  const survey = getSurvey(String(formData.get("surveyId") ?? ""));
  if (!survey) return { error: "Nepoznata anketa" };
  const answers = validateAnswers(survey, Object.fromEntries(formData));
  if (!answers) return { error: "Odgovori na sva pitanja" };

  const done = await db.surveyResponse.findUnique({
    where: { userId_surveyId_city: { userId: user.id, surveyId: survey.id, city: user.city } },
  });
  if (done) return { error: "Ovu anketu si već popunio/la" };

  await db.$transaction([
    db.surveyResponse.create({
      data: { userId: user.id, surveyId: survey.id, city: user.city, answers: JSON.stringify(answers) },
    }),
    db.user.update({ where: { id: user.id }, data: { points: { increment: POINTS.survey } } }),
  ]);
  revalidatePath("/surveys");
  revalidatePath("/host");
  return {};
}

/** Locals spend points on a partner agency voucher; the code is shown to them once issued. */
export async function redeemVoucher(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("LOCAL");
  const voucherId = String(formData.get("voucherId") ?? "");
  const voucher = await db.voucher.findUnique({ where: { id: voucherId } });
  if (!voucher || !voucher.active) return { error: "Vaučer nije dostupan" };

  const code = `LOK-${randomBytes(4).toString("hex").toUpperCase()}`;
  try {
    await db.$transaction(async (tx) => {
      // Conditional decrement: fails if the balance is too low, even with concurrent requests.
      const updated = await tx.user.updateMany({
        where: { id: user.id, points: { gte: voucher.pointsCost } },
        data: { points: { decrement: voucher.pointsCost } },
      });
      if (updated.count === 0) throw new Error("INSUFFICIENT");
      await tx.redemption.create({ data: { voucherId: voucher.id, userId: user.id, code, pointsSpent: voucher.pointsCost } });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "INSUFFICIENT") return { error: "Nemaš dovoljno bodova" };
    throw e;
  }
  revalidatePath("/rewards");
  return {};
}

const ProfileSchema = z.object({
  bio: z.string().trim().max(400),
  phone: z.string().trim().max(30).optional(),
  dataConsent: z.literal("on").optional(),
});

export async function updateProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = ProfileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  await db.user.update({
    where: { id: user.id },
    data: {
      bio: maskContactInfo(parsed.data.bio).text,
      phone: parsed.data.phone || null,
      dataConsent: parsed.data.dataConsent === "on",
    },
  });
  revalidatePath("/profile");
  return {};
}

/**
 * Demo-only identity verification. In production: redirect to a KYC provider
 * (e.g. Onfido / Veriff); we store only the result flag, never ID documents.
 */
export async function simulateVerification() {
  const user = await requireUser();
  await db.user.update({ where: { id: user.id }, data: { verified: true } });
  revalidatePath("/profile");
  revalidatePath("/host");
}

/** Demo-only purchase of a premium pass (production: Stripe Checkout / subscription). */
export async function activatePremium(formData: FormData) {
  const user = await requireUser();
  const plan = PREMIUM_PLANS.find((p) => p.id === formData.get("plan"));
  if (!plan) return;
  const base = user.premiumUntil && user.premiumUntil > new Date() ? user.premiumUntil : new Date();
  await db.user.update({
    where: { id: user.id },
    data: { premiumPlan: plan.id, premiumUntil: new Date(base.getTime() + plan.days * 86400000) },
  });
  revalidatePath("/premium");
}
