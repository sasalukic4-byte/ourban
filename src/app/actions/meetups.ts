"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getT } from "@/i18n/server";
import { DIMENSIONS, LANGUAGES, MEETUP_STYLES, match, parseProfile, sharedLanguages } from "@/lib/matching";
import { dayAvailable, parseAvailability } from "@/lib/availability";
import { applyNoShowRule, awardPoints, getMeetupForUser, isBlockedBetween } from "@/lib/queries";
import {
  MAX_REWARDED_MEETUPS_PER_DAY,
  POINTS,
  UNSAFE_RATING_BELOW,
  avgReview,
  chatFilterActive,
  introValid,
  isLateCancel,
  isSuspended,
  meetupHourValid,
} from "@/lib/rules";
import { NO_SHOW_COMPENSATION_PLAN, PASS_PLANS } from "@/lib/pass";
import { findContactInfo, maskContactInfo } from "@/lib/privacy";
import { requestGate } from "../go-local/gating";
import { MAX_GROUP_WITH_GROUP_PASS, maxGroupFor } from "@/lib/golocal";
import { chatLocked } from "@/lib/chat";
import type { FormState } from "./auth";

const MIN = 60_000;

function refresh(id: string) {
  revalidatePath(`/meetups/${id}`);
  revalidatePath("/meetups");
}

// ---------------------------------------------------------------------------
// Explorer: request
// ---------------------------------------------------------------------------

const RequestSchema = z.object({
  insiderId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  style: z.enum(MEETUP_STYLES),
  topic: z.enum(DIMENSIONS),
  language: z.enum(LANGUAGES),
  groupSize: z.coerce.number().int().min(1).max(MAX_GROUP_WITH_GROUP_PASS),
  message: z.string().trim().max(1000),
});

export async function createMeetup(_prev: FormState, formData: FormData): Promise<FormState> {
  const explorer = await requireUser("EXPLORER");
  const { t } = await getT();
  const parsed = RequestSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    const field = String(parsed.error.issues[0].path[0] ?? "");
    if (field === "date") return { error: t("golocal.errors.date") };
    if (field === "groupSize") return { error: t("golocal.errors.group", { n: maxGroupFor(explorer) }) };
    if (field === "language") return { error: t("golocal.errors.language") };
    return { error: t("common.errors.required") };
  }
  const d = parsed.data;
  // 1-4 people; a group City Pass (3-4 people) allows one request for up to 6
  if (d.groupSize > maxGroupFor(explorer)) return { error: t("golocal.errors.group", { n: maxGroupFor(explorer) }) };
  const insider = await db.user.findUnique({ where: { id: d.insiderId } });
  if (!insider) return { error: t("golocal.gate.insiderUnavailable") };

  const gate = await requestGate(explorer, insider);
  if (!gate.ok) return { error: t(`golocal.gate.${gate.reason === "conduct" ? "conductIntro" : gate.reason}`) };

  if (!sharedLanguages(explorer.languages, insider.languages).includes(d.language)) return { error: t("golocal.errors.language") };
  if (!introValid(d.message)) return { error: t("golocal.errors.message") };
  if (findContactInfo(d.message).length > 0) return { error: t("golocal.errors.contact") };

  const requestedDate = new Date(`${d.date}T12:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const inTrip =
    (!explorer.tripStart || requestedDate >= new Date(new Date(explorer.tripStart).setHours(0, 0, 0, 0))) &&
    (!explorer.tripEnd || requestedDate <= explorer.tripEnd);
  if (Number.isNaN(requestedDate.getTime()) || requestedDate < today || !inTrip || !dayAvailable(requestedDate, parseAvailability(insider.availability))) {
    return { error: t("golocal.errors.date") };
  }

  const me = parseProfile(explorer.profile);
  const them = parseProfile(insider.profile);
  const m = await db.meetup.create({
    data: {
      explorerId: explorer.id,
      insiderId: insider.id,
      requestedDate,
      style: d.style,
      topic: d.topic,
      language: d.language,
      groupSize: d.groupSize,
      message: d.message,
      matchScore: me && them ? match(me, them).score : 0,
      messages: { create: { senderId: explorer.id, body: d.message } },
    },
  });
  revalidatePath("/meetups");
  redirect(`/meetups/${m.id}`);
}

// ---------------------------------------------------------------------------
// Insider: propose time + public place, or decline
// ---------------------------------------------------------------------------

const ProposeSchema = z.object({
  meetupId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  placeId: z.string().min(1),
});

export async function proposeMeetup(_prev: FormState, formData: FormData): Promise<FormState> {
  const insider = await requireUser("INSIDER");
  const { t } = await getT();
  const raw = Object.fromEntries(formData);
  if (!raw.placeId) return { error: t("meetups.errors.place") };
  const parsed = ProposeSchema.safeParse(raw);
  if (!parsed.success) return { error: t("meetups.errors.time") };
  const d = parsed.data;
  if (isSuspended(insider)) return { error: t("common.suspended") };
  const m = await getMeetupForUser(insider, d.meetupId);
  if (!m || m.insiderId !== insider.id || !["PENDING", "PROPOSED"].includes(m.status)) return { error: t("meetups.errors.state") };

  const startsAt = new Date(`${d.date}T${d.start}:00`);
  const endsAt = new Date(`${d.date}T${d.end}:00`);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now() || !meetupHourValid(startsAt, endsAt)) {
    return { error: t("meetups.errors.time") };
  }
  const place = await db.publicPlace.findUnique({ where: { id: d.placeId } });
  if (!place || place.city !== insider.city) return { error: t("meetups.errors.place") };

  const firstResponse = !m.respondedAt;
  const now = new Date();
  await db.$transaction(async (tx) => {
    await tx.meetup.update({
      where: { id: m.id },
      data: { status: "PROPOSED", startsAt, endsAt, placeId: place.id, ...(firstResponse ? { respondedAt: now } : {}) },
    });
    if (firstResponse && now.getTime() - m.createdAt.getTime() <= POINTS.fastReplyMinutes * MIN) {
      await awardPoints(tx, insider.id, POINTS.fastReply, "FAST_REPLY", m.id);
    }
  });
  refresh(m.id);
  return { ok: true };
}

const IdSchema = z.object({ meetupId: z.string().min(1) });

function meetupId(formData: FormData) {
  return IdSchema.parse(Object.fromEntries(formData)).meetupId;
}

export async function declineMeetup(formData: FormData) {
  const insider = await requireUser("INSIDER");
  const m = await getMeetupForUser(insider, meetupId(formData));
  if (!m || m.insiderId !== insider.id || !["PENDING", "PROPOSED"].includes(m.status)) return;
  await db.meetup.update({ where: { id: m.id }, data: { status: "DECLINED", respondedAt: m.respondedAt ?? new Date() } });
  refresh(m.id);
}

// ---------------------------------------------------------------------------
// Explorer: confirm the proposal (= the deal)
// ---------------------------------------------------------------------------

export async function confirmMeetup(formData: FormData) {
  const explorer = await requireUser("EXPLORER");
  const m = await getMeetupForUser(explorer, meetupId(formData));
  if (!m || m.explorerId !== explorer.id || m.status !== "PROPOSED" || !m.startsAt || m.startsAt.getTime() < Date.now()) return;
  if (isSuspended(explorer) || (await isBlockedBetween(m.explorerId, m.insiderId))) return;
  await db.meetup.update({ where: { id: m.id }, data: { status: "CONFIRMED", confirmedAt: new Date() } });
  refresh(m.id);
}

/** Either side cancels. After the deal, a cancellation under 12h before the start is recorded. */
export async function cancelMeetup(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const m = await getMeetupForUser(user, meetupId(formData));
  if (!m || !["PENDING", "PROPOSED", "CONFIRMED"].includes(m.status)) return;
  if (m.status === "CONFIRMED" && (m.explorerCheckIn || m.insiderCheckIn)) return;
  const late = m.status === "CONFIRMED" && isLateCancel(m.startsAt);
  await db.$transaction(async (tx) => {
    await tx.meetup.update({ where: { id: m.id }, data: { status: "CANCELLED", cancelledById: user.id, lateCancel: late } });
    if (late) await tx.reliabilityEvent.create({ data: { userId: user.id, meetupId: m.id, kind: "LATE_CANCEL" } });
  });
  refresh(m.id);
}

// ---------------------------------------------------------------------------
// Chat (contact details blocked until both sides confirmed the slot)
// ---------------------------------------------------------------------------

const MessageSchema = z.object({ meetupId: z.string().min(1), body: z.string().trim().min(1).max(1000) });

export async function sendMessage(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t } = await getT();
  const parsed = MessageSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("common.errors.required") };
  if (isSuspended(user)) return { error: t("common.suspended") };
  const m = await getMeetupForUser(user, parsed.data.meetupId);
  if (!m || ["DECLINED", "CANCELLED", "NO_SHOW"].includes(m.status)) return { error: t("meetups.chat.closed") };
  if (await isBlockedBetween(m.explorerId, m.insiderId)) return { error: t("golocal.gate.blocked") };
  if (chatLocked(m)) return { error: t("meetups.chat.locked") };
  if (chatFilterActive(m.status) && findContactInfo(parsed.data.body).length > 0) return { error: t("meetups.chat.blocked") };
  await db.message.create({ data: { meetupId: m.id, senderId: user.id, body: parsed.data.body } });
  refresh(m.id);
  return { ok: true };
}

/** "Ostavi chat otvoren": the chat stays open past 7 days only if BOTH sides choose this. Toggle. */
export async function toggleKeepChat(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const m = await getMeetupForUser(user, meetupId(formData));
  if (!m || !["CONFIRMED", "COMPLETED"].includes(m.status)) return;
  const isExplorer = m.explorerId === user.id;
  await db.meetup.update({
    where: { id: m.id },
    data: isExplorer ? { keepChatExplorer: !m.keepChatExplorer } : { keepChatInsider: !m.keepChatInsider },
  });
  refresh(m.id);
}

// ---------------------------------------------------------------------------
// Safe Meet
// ---------------------------------------------------------------------------

export async function checkIn(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const m = await getMeetupForUser(user, meetupId(formData));
  if (!m || m.status !== "CONFIRMED" || !m.startsAt || !m.endsAt) return;
  const now = Date.now();
  if (now < m.startsAt.getTime() - 30 * MIN || now > m.endsAt.getTime() + 6 * 60 * MIN) return;
  const isExplorer = m.explorerId === user.id;
  if (isExplorer ? m.explorerCheckIn : m.insiderCheckIn) return;
  await db.meetup.update({ where: { id: m.id }, data: isExplorer ? { explorerCheckIn: new Date() } : { insiderCheckIn: new Date() } });
  refresh(m.id);
}

/** Extend the planned end by 30 minutes, one click, during the meetup. */
export async function extendMeetup(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const m = await getMeetupForUser(user, meetupId(formData));
  if (!m || m.status !== "CONFIRMED" || !m.endsAt || !(m.explorerCheckIn || m.insiderCheckIn) || m.endCheckOkAt) return;
  await db.meetup.update({ where: { id: m.id }, data: { endsAt: new Date(m.endsAt.getTime() + 30 * MIN) } });
  refresh(m.id);
}

/** End check answered by the Explorer: OK, or "I need help" (goes to a human). */
export async function answerEndCheck(formData: FormData) {
  const explorer = await requireUser("EXPLORER");
  const m = await getMeetupForUser(explorer, meetupId(formData));
  if (!m || m.explorerId !== explorer.id || m.endCheckOkAt) return;
  const help = formData.get("answer") === "help";
  await db.$transaction(async (tx) => {
    await tx.meetup.update({ where: { id: m.id }, data: { endCheckOkAt: new Date() } });
    if (help) await tx.safetyIncident.create({ data: { meetupId: m.id, userId: explorer.id, kind: "END_CHECK_HELP" } });
  });
  refresh(m.id);
  redirect(`/meetups/${m.id}${help ? "?help=1" : ""}`);
}

/**
 * No-show: 30 min after the start, a participant who checked in can mark that the other did not come.
 * Recorded in reliability; 3 in 90 days suspend. Guarantee: if the Insider no-showed, the Explorer gets a free Weekend Pass.
 */
export async function markNoShow(formData: FormData) {
  const user = await requireUser("EXPLORER", "INSIDER");
  const m = await getMeetupForUser(user, meetupId(formData));
  if (!m || m.status !== "CONFIRMED" || !m.startsAt) return;
  if (Date.now() < m.startsAt.getTime() + 30 * MIN) return;
  const isExplorer = m.explorerId === user.id;
  const mine = isExplorer ? m.explorerCheckIn : m.insiderCheckIn;
  const theirs = isExplorer ? m.insiderCheckIn : m.explorerCheckIn;
  if (!mine || theirs) return;
  const otherId = isExplorer ? m.insiderId : m.explorerId;
  const plan = PASS_PLANS.find((p) => p.id === NO_SHOW_COMPENSATION_PLAN)!;
  await db.$transaction(async (tx) => {
    const updated = await tx.meetup.updateMany({ where: { id: m.id, status: "CONFIRMED" }, data: { status: "NO_SHOW", noShowUserId: otherId } });
    if (updated.count === 0) return;
    await tx.reliabilityEvent.create({ data: { userId: otherId, meetupId: m.id, kind: "NO_SHOW" } });
    await applyNoShowRule(tx, otherId);
    if (isExplorer) {
      const base = user.passUntil && user.passUntil > new Date() ? user.passUntil : new Date();
      await tx.user.update({
        where: { id: user.id },
        data: { passUntil: new Date(base.getTime() + plan.days * 86400_000), passPlan: user.passPlan ?? plan.id },
      });
    }
  });
  revalidatePath("/", "layout");
  refresh(m.id);
}

// ---------------------------------------------------------------------------
// Two-sided reviews; points when the second review arrives
// ---------------------------------------------------------------------------

const rating = z.coerce.number().int().min(1).max(5);
const ReviewSchema = z.object({
  meetupId: z.string().min(1),
  punctuality: rating,
  communication: rating,
  safety: rating,
  profileMatch: rating,
  comment: z.string().trim().max(500).optional(),
});

export async function submitReview(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser("EXPLORER", "INSIDER");
  const { t } = await getT();
  const parsed = ReviewSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("meetups.errors.review") };
  const d = parsed.data;
  const m = await getMeetupForUser(user, d.meetupId);
  if (!m || !["CONFIRMED", "COMPLETED"].includes(m.status) || !m.endsAt) return { error: t("meetups.errors.state") };
  const bothIn = !!m.explorerCheckIn && !!m.insiderCheckIn;
  if (!bothIn && Date.now() < m.endsAt.getTime()) return { error: t("meetups.errors.state") };
  if (m.reviews.some((r) => r.authorId === user.id)) return { error: t("meetups.errors.already") };

  const targetId = m.explorerId === user.id ? m.insiderId : m.explorerId;
  await db.$transaction(async (tx) => {
    await tx.review.create({
      data: {
        meetupId: m.id,
        authorId: user.id,
        targetId,
        punctuality: d.punctuality,
        communication: d.communication,
        safety: d.safety,
        profileMatch: d.profileMatch,
        comment: d.comment ? maskContactInfo(d.comment).text : "",
        flagged: d.safety < UNSAFE_RATING_BELOW,
      },
    });
    const reviews = await tx.review.findMany({ where: { meetupId: m.id } });
    if (reviews.length < 2) return;
    // Second review: the meetup is held. Conditional update so a double submit cannot award twice.
    const done = await tx.meetup.updateMany({ where: { id: m.id, status: "CONFIRMED" }, data: { status: "COMPLETED" } });
    if (done.count === 0) return;

    let points = 0;
    if (bothIn) {
      const dayStart = new Date();
      dayStart.setHours(0, 0, 0, 0);
      const [rewardedToday, pairBefore] = await Promise.all([
        tx.pointsEntry.count({ where: { userId: m.insiderId, reason: "MEETUP", createdAt: { gte: dayStart } } }),
        tx.meetup.count({ where: { explorerId: m.explorerId, insiderId: m.insiderId, pointsAwarded: { gt: 0 } } }),
      ]);
      if (rewardedToday < MAX_REWARDED_MEETUPS_PER_DAY && pairBefore === 0) {
        await awardPoints(tx, m.insiderId, POINTS.meetup, "MEETUP", m.id);
        points += POINTS.meetup;
        const fromExplorer = reviews.find((r) => r.authorId === m.explorerId);
        if (fromExplorer && avgReview(fromExplorer) >= POINTS.highRatingThreshold) {
          await awardPoints(tx, m.insiderId, POINTS.highRating, "HIGH_RATING", m.id);
          points += POINTS.highRating;
        }
      }
    }
    await tx.meetup.update({ where: { id: m.id }, data: { pointsAwarded: points } });
  });
  revalidatePath("/", "layout");
  refresh(m.id);
  return { ok: true };
}
