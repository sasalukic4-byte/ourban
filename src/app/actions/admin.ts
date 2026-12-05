"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { CONTENT_POINT_REASONS, POINTS } from "@/lib/rules";
import { maskContactInfo } from "@/lib/privacy";
import { awardPoints } from "@/lib/queries";

/**
 * Admin / moderator actions. Everything here is a human decision:
 * licenses (level 3), Insider content (points only after approval), safety cases.
 */

const Decision = z.object({
  id: z.string().min(1),
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(300).optional(),
});

function done() {
  revalidatePath("/admin");
}

/** Pro Guide license: approve (agency APPROVED, owner level 3) or reject. */
export async function decideAgency(formData: FormData) {
  await requireUser("ADMIN");
  const p = Decision.safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  const agency = await db.agency.findUnique({ where: { id: p.data.id } });
  if (!agency || agency.status !== "PENDING") return;
  await db.$transaction(async (tx) => {
    await tx.agency.update({
      where: { id: agency.id },
      data: p.data.decision === "approve" ? { status: "APPROVED", approvedAt: new Date() } : { status: "REJECTED" },
    });
    if (p.data.decision === "approve" && agency.ownerId) {
      await tx.user.update({ where: { id: agency.ownerId }, data: { verificationLevel: 3 } });
    }
  });
  done();
}

/** Hidden spot: approve (public + points for the author) or reject with a reason (no points). */
export async function decideSpot(formData: FormData) {
  await requireUser("ADMIN");
  const p = Decision.safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  const spot = await db.hiddenSpot.findUnique({ where: { id: p.data.id } });
  if (!spot || spot.status !== "PENDING") return;
  await db.$transaction(async (tx) => {
    const updated = await tx.hiddenSpot.updateMany({
      where: { id: spot.id, status: "PENDING" },
      data:
        p.data.decision === "approve"
          ? { status: "APPROVED", reviewedAt: new Date() }
          : { status: "REJECTED", reviewedAt: new Date(), rejectReason: p.data.reason || null },
    });
    if (updated.count === 1 && p.data.decision === "approve") await awardPoints(tx, spot.authorId, POINTS.spot, "SPOT", spot.id);
  });
  done();
  revalidatePath("/spots");
}

/** Moderator edits a pending spot (title + description) before deciding; contacts stay masked. */
export async function editSpot(formData: FormData) {
  await requireUser("ADMIN");
  const p = z
    .object({ id: z.string().min(1), title: z.string().trim().min(4).max(80), description: z.string().trim().min(20).max(800) })
    .safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  await db.hiddenSpot.updateMany({
    where: { id: p.data.id, status: "PENDING" },
    data: { title: maskContactInfo(p.data.title).text, description: maskContactInfo(p.data.description).text },
  });
  done();
}

/**
 * "Lažan ili plaćen unos" (fake entry or hidden ad): the entry is rejected and the author loses
 * ALL points earned from content (spots, spot saves, questionnaires), as one negative ledger entry.
 * Rejection also counts toward the 3-in-30-days content lock.
 */
export async function penalizeContent(formData: FormData) {
  await requireUser("ADMIN");
  const p = z.object({ id: z.string().min(1), kind: z.enum(["spot", "questionnaire"]) }).safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  const reason = "lažan ili plaćen unos";
  await db.$transaction(async (tx) => {
    let authorId: string | null = null;
    if (p.data.kind === "spot") {
      const s = await tx.hiddenSpot.findUnique({ where: { id: p.data.id } });
      if (!s) return;
      authorId = s.authorId;
      await tx.hiddenSpot.update({ where: { id: s.id }, data: { status: "REJECTED", reviewedAt: new Date(), rejectReason: reason } });
    } else {
      const q = await tx.questionnaireResponse.findUnique({ where: { id: p.data.id } });
      if (!q) return;
      authorId = q.userId;
      await tx.questionnaireResponse.update({ where: { id: q.id }, data: { status: "REJECTED", reviewedAt: new Date(), rejectReason: reason } });
    }
    const sums = await tx.pointsEntry.groupBy({
      by: ["reason"],
      where: { userId: authorId, reason: { in: [...CONTENT_POINT_REASONS, "CONTENT_PENALTY"] } },
      _sum: { amount: true },
    });
    const net = sums.reduce((a, r) => a + (r._sum.amount ?? 0), 0);
    if (net <= 0) return;
    const user = await tx.user.findUniqueOrThrow({ where: { id: authorId }, select: { points: true, lifetimePoints: true } });
    await tx.user.update({
      where: { id: authorId },
      data: { points: Math.max(0, user.points - net), lifetimePoints: Math.max(0, user.lifetimePoints - net) },
    });
    await tx.pointsEntry.create({ data: { userId: authorId, amount: -net, reason: "CONTENT_PENALTY", refId: p.data.id } });
  });
  done();
  revalidatePath("/spots");
}

/** Insider questionnaire answer: approve (points) or reject with a reason. */
export async function decideQuestionnaire(formData: FormData) {
  await requireUser("ADMIN");
  const p = Decision.safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  const r = await db.questionnaireResponse.findUnique({ where: { id: p.data.id } });
  if (!r || r.status !== "PENDING") return;
  await db.$transaction(async (tx) => {
    const updated = await tx.questionnaireResponse.updateMany({
      where: { id: r.id, status: "PENDING" },
      data:
        p.data.decision === "approve"
          ? { status: "APPROVED", reviewedAt: new Date() }
          : { status: "REJECTED", reviewedAt: new Date(), rejectReason: p.data.reason || null },
    });
    if (updated.count === 1 && p.data.decision === "approve") await awardPoints(tx, r.userId, r.points, "QUESTIONNAIRE", r.id);
  });
  done();
}

const IdOnly = z.object({ id: z.string().min(1) });

export async function resolveReview(formData: FormData) {
  await requireUser("ADMIN");
  const p = IdOnly.safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  await db.review.updateMany({ where: { id: p.data.id, flagged: true, resolvedAt: null }, data: { resolvedAt: new Date() } });
  done();
}

/**
 * Report: dismiss (lift the automatic suspension if no other open report remains)
 * or ban permanently (harassment or violence = permanent exclusion).
 */
export async function decideReport(formData: FormData) {
  await requireUser("ADMIN");
  const p = z.object({ id: z.string().min(1), decision: z.enum(["dismiss", "ban"]) }).safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  const report = await db.report.findUnique({ where: { id: p.data.id } });
  if (!report || report.status !== "OPEN") return;
  await db.$transaction(async (tx) => {
    if (p.data.decision === "ban") {
      await tx.report.updateMany({ where: { targetId: report.targetId, status: "OPEN" }, data: { status: "BANNED" } });
      await tx.user.update({ where: { id: report.targetId }, data: { suspendedUntil: new Date("2999-01-01"), suspendReason: "BANNED" } });
      return;
    }
    await tx.report.update({ where: { id: report.id }, data: { status: "RESOLVED" } });
    const stillOpen = await tx.report.count({ where: { targetId: report.targetId, status: "OPEN" } });
    const target = await tx.user.findUnique({ where: { id: report.targetId }, select: { suspendReason: true } });
    if (stillOpen === 0 && target?.suspendReason === "REPORTS") {
      await tx.user.update({ where: { id: report.targetId }, data: { suspendedUntil: null, suspendReason: null } });
    }
  });
  done();
}

export async function resolveIncident(formData: FormData) {
  await requireUser("ADMIN");
  const p = IdOnly.safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  await db.safetyIncident.updateMany({ where: { id: p.data.id, resolvedAt: null }, data: { resolvedAt: new Date() } });
  done();
}

/** A missed end check the team followed up on: logged as a resolved incident, check closed. */
export async function resolveMissedCheck(formData: FormData) {
  await requireUser("ADMIN");
  const p = IdOnly.safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  const m = await db.meetup.findUnique({ where: { id: p.data.id } });
  if (!m || m.endCheckOkAt) return;
  const now = new Date();
  await db.$transaction([
    db.safetyIncident.create({ data: { meetupId: m.id, userId: m.explorerId, kind: "END_CHECK_MISSED", resolvedAt: now } }),
    db.meetup.update({ where: { id: m.id }, data: { endCheckOkAt: now } }),
  ]);
  done();
}

export async function resolveTicket(formData: FormData) {
  await requireUser("ADMIN");
  const p = IdOnly.safeParse(Object.fromEntries(formData));
  if (!p.success) return;
  await db.supportTicket.updateMany({ where: { id: p.data.id, resolvedAt: null }, data: { resolvedAt: new Date() } });
  done();
}
