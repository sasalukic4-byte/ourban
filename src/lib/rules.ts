/**
 * Business and trust rules from the concept doc, in one place. Pure functions
 * (no DB), so they are unit-tested and the product matches the business model.
 */
import type { Dimension } from "./matching";

// ---------------------------------------------------------------------------
// Ourbanite Points (DB role "INSIDER" = Ourbanite)
// ---------------------------------------------------------------------------

export const POINTS = {
  /** Meetup held: both sides confirmed (checked in) and reviewed */
  meetup: 10,
  /** Explorer's average rating >= 4.5 */
  highRating: 2,
  highRatingThreshold: 4.5,
  /** Hidden spot approved by a moderator */
  spot: 3,
  /** Hidden spot saved by 5 Explorers */
  spotSaves: 2,
  spotSavesThreshold: 5,
  /** Recommended Pro Guide tour was booked and paid */
  tourReferral: 5,
  /** Insider answered a request within 2 hours */
  fastReply: 1,
  fastReplyMinutes: 120,
  /** Top 3 in the city on the monthly leaderboard */
  leaderboardTop3: 15,
} as const;

/** Anti-abuse */
export const MAX_REWARDED_MEETUPS_PER_DAY = 2;
export const MAX_REWARDED_MEETUPS_PER_PAIR = 1;
export const MAX_QUESTIONNAIRES_PER_MONTH = 2;
/** 3 rejected entries in 30 days lock content entry for 30 days */
export const REJECTIONS_TO_LOCK = 3;
export const CONTENT_LOCK_DAYS = 30;

/**
 * Reciprocity across the whole network (concept doc): an Ourbanite who hosted at least
 * 2 guests gets priority with Ourbanites in the city they travel to; more guests = higher.
 */
export const RECIPROCITY_MIN_HOSTED = 2;

/**
 * Agency travel discounts by level are a working assumption: no agency has signed yet
 * ("u pregovorima" in the app). Rewards we deliver ourselves do not depend on this.
 */
export const AGENCY_DISCOUNTS_SIGNED = false;

/** Ledger reason when a fake or paid (hidden ad) entry removes all content points. */
export const CONTENT_POINT_REASONS = ["SPOT", "SPOT_SAVES", "QUESTIONNAIRE"] as const;

/** Duplicate check for hidden spots: another spot within this radius in the same city. */
export const DUPLICATE_RADIUS_M = 100;

/** Great-circle distance in metres (haversine). */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371_000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Rough points per meetup with a good rating, to show progress as "N more meetups". */
export const POINTS_PER_GOOD_MEETUP = 12;

export const LEVELS = [
  { id: "newcomer", min: 0, discount: 0 },
  { id: "insider", min: 30, discount: 5 },
  { id: "trusted", min: 80, discount: 10 },
  { id: "ambassador", min: 180, discount: 15 },
  { id: "legend", min: 350, discount: 20 },
] as const;
export type LevelId = (typeof LEVELS)[number]["id"];

/** Levels use lifetime points: spending points or pausing never lowers a level. */
export function levelProgress(lifetimePoints: number) {
  let idx = 0;
  for (let i = 0; i < LEVELS.length; i++) if (lifetimePoints >= LEVELS[i].min) idx = i;
  const level = LEVELS[idx];
  const next = LEVELS[idx + 1] ?? null;
  const remaining = next ? next.min - lifetimePoints : 0;
  const meetupsToNext = next ? Math.ceil(remaining / POINTS_PER_GOOD_MEETUP) : 0;
  const pct = next ? Math.round((100 * (lifetimePoints - level.min)) / (next.min - level.min)) : 100;
  return { level, next, remaining, meetupsToNext, pct };
}

// ---------------------------------------------------------------------------
// Trust and safety
// ---------------------------------------------------------------------------

/** Demo SMS code (level 1). Production: random code from an SMS provider, hashed, 5-minute expiry. */
export const DEMO_SMS_CODE = "246810";

// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------

/** First meetup between 8:00 and 23:00 (local time). */
export const MEETUP_EARLIEST_HOUR = 8;
export const MEETUP_LATEST_HOUR = 23;
export const LATE_CANCEL_HOURS = 12;
export const REPORTS_TO_SUSPEND = 2;
export const NO_SHOWS_TO_SUSPEND = 3;
export const NO_SHOW_WINDOW_DAYS = 90;
export const NO_SHOW_SUSPENSION_DAYS = 30;
export const REVIEW_WINDOW_DAYS = 7;
export const UNSAFE_RATING_BELOW = 3;
/** Phone becomes visible 2h before an agreed meetup and is hidden again 24h after it. */
export const PHONE_VISIBLE_BEFORE_H = 2;
export const PHONE_HIDDEN_AFTER_H = 24;
/** Safe Meet: "Is everything OK?" 30 min after the planned end; trusted contact after 30 more. */
export const END_CHECK_AFTER_MIN = 30;
export const END_CHECK_ESCALATE_MIN = 60;
/** Mandatory intro message: at least 2 sentences and 60 characters. */
export const MIN_INTRO_CHARS = 60;
export const MIN_INTRO_SENTENCES = 2;

const H = 3600_000;

export function isSuspended(user: { suspendedUntil: Date | null }, now = new Date()) {
  return !!user.suspendedUntil && user.suspendedUntil > now;
}

export function meetupHourValid(start: Date, end: Date) {
  const h = start.getHours() + start.getMinutes() / 60;
  return h >= MEETUP_EARLIEST_HOUR && h <= MEETUP_LATEST_HOUR && end > start;
}

/** Contact (phone) visibility for an agreed meetup. */
export function phoneVisible(m: { status: string; startsAt: Date | null; endsAt: Date | null }, now = new Date()) {
  if (!m.startsAt || !m.endsAt) return false;
  if (m.status !== "CONFIRMED" && m.status !== "COMPLETED") return false;
  const t = now.getTime();
  return t >= m.startsAt.getTime() - PHONE_VISIBLE_BEFORE_H * H && t <= m.endsAt.getTime() + PHONE_HIDDEN_AFTER_H * H;
}

/** The chat blocks phones, emails and links until both sides agreed on the slot. */
export function chatFilterActive(status: string) {
  return status !== "CONFIRMED" && status !== "COMPLETED";
}

export function isLateCancel(startsAt: Date | null, now = new Date()) {
  return !!startsAt && startsAt.getTime() - now.getTime() < LATE_CANCEL_HOURS * H;
}

export function countSentences(text: string) {
  return text
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3).length;
}

export function introValid(text: string) {
  return text.trim().length >= MIN_INTRO_CHARS && countSentences(text) >= MIN_INTRO_SENTENCES;
}

/** Reviews are published at the same time: when both sides reviewed, or the window closed. */
export function reviewsPublished(reviewCount: number, meetupEnd: Date | null, now = new Date()) {
  if (reviewCount >= 2) return true;
  if (!meetupEnd) return false;
  return now.getTime() > meetupEnd.getTime() + REVIEW_WINDOW_DAYS * 24 * H;
}

export type EndCheckState = "none" | "ask" | "escalated" | "ok";

/** Safe Meet end check state for the Explorer. */
export function endCheckState(m: { status: string; endsAt: Date | null; endCheckOkAt: Date | null; explorerCheckIn: Date | null }, now = new Date()): EndCheckState {
  if (m.endCheckOkAt) return "ok";
  if (!m.endsAt || !m.explorerCheckIn || (m.status !== "CONFIRMED" && m.status !== "COMPLETED")) return "none";
  const since = (now.getTime() - m.endsAt.getTime()) / 60_000;
  if (since >= END_CHECK_ESCALATE_MIN) return "escalated";
  if (since >= END_CHECK_AFTER_MIN) return "ask";
  return "none";
}

export function avgReview(r: { punctuality: number; communication: number; safety: number; profileMatch: number }) {
  return (r.punctuality + r.communication + r.safety + r.profileMatch) / 4;
}

// ---------------------------------------------------------------------------
// Badges (computed from stats; visible on profiles and in the match explanation)
// ---------------------------------------------------------------------------

export type InsiderStats = {
  held: number;
  topicCounts: Partial<Record<Dimension, number>>;
  avgRating: number;
  reviewCount: number;
  eveningMeetups: number;
  languagesUsed: number;
  /** average minutes to first response, null if never responded */
  avgResponseMin: number | null;
  /** held meetups / agreed meetups (0-1), null if none agreed */
  reliability: number | null;
  lateCancels: number;
  noShows: number;
  approvedSpots: number;
  topOfArea: boolean;
};

export const BADGES = ["topArea", "gourmet", "nightOwl", "historian", "polyglot", "lightning", "reliable", "seeker"] as const;
export type Badge = (typeof BADGES)[number];

/** Badge related to a category, for "Insider is a Foodie" in the match explanation. */
export const BADGE_FOR_TOPIC: Partial<Record<Dimension, Badge>> = {
  food: "gourmet",
  nightlife: "nightOwl",
  history: "historian",
  hidden: "seeker",
};

export function computeBadges(s: InsiderStats): Badge[] {
  const out: Badge[] = [];
  if (s.topOfArea) out.push("topArea");
  if ((s.topicCounts.food ?? 0) >= 5 && s.avgRating >= 4.5) out.push("gourmet");
  if (s.eveningMeetups >= 5) out.push("nightOwl");
  if ((s.topicCounts.history ?? 0) >= 5) out.push("historian");
  if (s.languagesUsed >= 3) out.push("polyglot");
  if (s.avgResponseMin !== null && s.avgResponseMin < 60) out.push("lightning");
  if (s.held >= 10 && s.lateCancels === 0 && s.noShows === 0) out.push("reliable");
  if (s.approvedSpots >= 10) out.push("seeker");
  return out;
}

export const BADGE_EMOJI: Record<Badge, string> = {
  topArea: "🏆",
  gourmet: "🍽️",
  nightOwl: "🦉",
  historian: "📜",
  polyglot: "🗣️",
  lightning: "⚡",
  reliable: "✅",
  seeker: "🗝️",
};
