"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { TIMES } from "@/lib/availability";
import { getQuestionnaire, validateAnswers } from "@/lib/questionnaires";
import { maskContactInfo } from "@/lib/privacy";
import { getT } from "@/i18n/server";
import { contentLockedUntil, QUESTIONNAIRE_LIMIT, questionnairesThisMonth } from "@/app/insider/content-lock";
import type { FormState } from "./auth";

// ---------------------------------------------------------------------------
// Availability: weekdays, parts of the day, max meetups per week
// ---------------------------------------------------------------------------

const AvailabilitySchema = z.object({
  days: z.array(z.coerce.number().int().min(0).max(6)).min(1),
  times: z.array(z.enum(TIMES)).min(1),
  maxPerWeek: z.coerce.number().int().min(1).max(14),
});

export async function saveAvailability(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("INSIDER");
  const { t } = await getT();
  const parsed = AvailabilitySchema.safeParse({
    days: formData.getAll("days"),
    times: formData.getAll("times"),
    maxPerWeek: formData.get("maxPerWeek"),
  });
  if (!parsed.success) return { error: t("insider.avail.errDays") };
  const days = [...new Set(parsed.data.days)].sort();
  const times = [...new Set(parsed.data.times)];
  await db.user.update({
    where: { id: user.id },
    data: { availability: JSON.stringify({ days, times, maxPerWeek: parsed.data.maxPerWeek }) },
  });
  revalidatePath("/insider");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Insider questionnaires: PENDING until a moderator approves; points only after approval
// ---------------------------------------------------------------------------

export async function submitQuestionnaire(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("INSIDER");
  const { t } = await getT();
  const q = getQuestionnaire(String(formData.get("questionnaireId") ?? ""));
  if (!q) return { error: t("common.errors.generic") };

  if (await contentLockedUntil(user.id)) return { error: t("insider.q.errLocked") };
  if ((await questionnairesThisMonth(user.id)) >= QUESTIONNAIRE_LIMIT) return { error: t("insider.q.errLimit") };

  const answers = validateAnswers(q, Object.fromEntries(formData));
  if (!answers) return { error: t("insider.q.errInvalid") };
  // Free text may end up on the hidden spots map: never with contact details.
  for (const [k, v] of Object.entries(answers)) if (typeof v === "string") answers[k] = maskContactInfo(v).text;

  const done = await db.questionnaireResponse.findUnique({
    where: { userId_questionnaireId_city: { userId: user.id, questionnaireId: q.id, city: user.city } },
  });
  if (done) return { error: t("insider.q.errDone") };

  await db.questionnaireResponse.create({
    data: { userId: user.id, questionnaireId: q.id, city: user.city, answers: JSON.stringify(answers), points: q.points, status: "PENDING" },
  });
  revalidatePath("/insider/questionnaires");
  revalidatePath("/insider");
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Vouchers: atomic redeem (conditional decrement), so the balance never goes negative
// ---------------------------------------------------------------------------

export async function redeemVoucher(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("INSIDER");
  const { t } = await getT();
  const voucherId = z.string().min(1).safeParse(formData.get("voucherId"));
  if (!voucherId.success) return { error: t("insider.points.errUnavailable") };
  const voucher = await db.voucher.findUnique({ where: { id: voucherId.data }, include: { agency: { select: { status: true } } } });
  if (!voucher || !voucher.active || voucher.agency.status !== "APPROVED") return { error: t("insider.points.errUnavailable") };

  const code = `LOK-${randomBytes(4).toString("hex").toUpperCase()}`;
  try {
    await db.$transaction(async (tx) => {
      const updated = await tx.user.updateMany({
        where: { id: user.id, points: { gte: voucher.pointsCost } },
        data: { points: { decrement: voucher.pointsCost } },
      });
      if (updated.count === 0) throw new Error("INSUFFICIENT");
      await tx.redemption.create({ data: { voucherId: voucher.id, userId: user.id, code, pointsSpent: voucher.pointsCost } });
      await tx.pointsEntry.create({ data: { userId: user.id, amount: -voucher.pointsCost, reason: "VOUCHER", refId: voucher.id } });
    });
  } catch (e) {
    if (e instanceof Error && e.message === "INSUFFICIENT") return { error: t("insider.points.errNotEnough") };
    throw e;
  }
  revalidatePath("/insider/points");
  revalidatePath("/insider");
  return { ok: true };
}
