"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { applyReportThreshold, getMeetupForUser } from "@/lib/queries";
import { maskContactInfo } from "@/lib/privacy";
import type { FormState } from "./auth";

const REASONS = ["unsafe", "harassment", "fake", "spam", "other"] as const;

const ReportSchema = z.object({
  targetId: z.string().min(1),
  reason: z.enum(REASONS),
  details: z.string().trim().max(1000).optional(),
  meetupId: z.string().optional(),
  messageId: z.string().optional(),
});

/**
 * Report a profile or a message. One report per reporter and target (so one person cannot
 * suspend someone alone); two independent open reports suspend the profile until a team review.
 */
export async function reportUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const { t } = await getT();
  const parsed = ReportSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("common.errors.required") };
  const d = parsed.data;
  if (d.targetId === user.id) return { error: t("meetups.report.self") };
  const target = await db.user.findUnique({ where: { id: d.targetId }, select: { id: true, role: true } });
  if (!target || target.role === "ADMIN") return { error: t("common.errors.notAllowed") };

  // A message or meetup can only be attached if the reporter takes part in that meetup.
  let meetupId: string | null = null;
  let messageId: string | null = null;
  if (d.meetupId) {
    const m = await getMeetupForUser(user, d.meetupId);
    if (m) {
      meetupId = m.id;
      if (d.messageId && m.messages.some((x) => x.id === d.messageId && x.senderId === d.targetId)) messageId = d.messageId;
    }
  }

  const exists = await db.report.findUnique({ where: { reporterId_targetId: { reporterId: user.id, targetId: d.targetId } } });
  if (exists) return { error: t("meetups.report.already") };

  await db.$transaction(async (tx) => {
    await tx.report.create({
      data: {
        reporterId: user.id,
        targetId: d.targetId,
        reason: d.reason,
        details: d.details ? maskContactInfo(d.details).text : "",
        meetupId,
        messageId,
      },
    });
    await applyReportThreshold(tx, d.targetId);
  });
  return { ok: true };
}

/** Blocking is instant and mutual. */
export async function blockUser(formData: FormData) {
  const user = await requireUser();
  const targetId = z.string().min(1).parse(formData.get("targetId"));
  if (targetId === user.id) return;
  await db.block.upsert({
    where: { blockerId_blockedId: { blockerId: user.id, blockedId: targetId } },
    create: { blockerId: user.id, blockedId: targetId },
    update: {},
  });
  revalidatePath("/", "layout");
  redirect(user.role === "EXPLORER" ? "/go-local?blocked=1" : "/meetups?blocked=1");
}

/** Simulated SOS: production would call 192 and text the trusted contact; here a human on our team is alerted. */
export async function triggerSos(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const id = z.string().min(1).parse(formData.get("meetupId"));
  const m = await getMeetupForUser(user, id);
  if (!m) return;
  await db.safetyIncident.create({ data: { meetupId: m.id, userId: user.id, kind: "SOS" } });
  redirect(`/meetups/${m.id}?sos=1`);
}
