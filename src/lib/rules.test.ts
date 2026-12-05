import { test } from "node:test";
import assert from "node:assert/strict";
import { DUPLICATE_RADIUS_M, chatFilterActive, computeBadges, distanceMeters, endCheckState, introValid, isLateCancel, levelProgress, meetupHourValid, phoneVisible, reviewsPublished, type InsiderStats } from "./rules";

const H = 3600_000;

test("levels use lifetime points and show progress in meetups", () => {
  assert.equal(levelProgress(0).level.id, "newcomer");
  const p = levelProgress(74);
  assert.equal(p.level.id, "insider");
  assert.equal(p.next?.id, "trusted");
  assert.equal(p.meetupsToNext, 1);
  assert.equal(levelProgress(400).next, null);
});

test("phone visible only from 2h before to 24h after an agreed meetup", () => {
  const start = new Date("2026-12-10T18:00:00");
  const m = { status: "CONFIRMED", startsAt: start, endsAt: new Date(start.getTime() + 2 * H) };
  assert.equal(phoneVisible(m, new Date(start.getTime() - 3 * H)), false);
  assert.equal(phoneVisible(m, new Date(start.getTime() - 1 * H)), true);
  assert.equal(phoneVisible(m, new Date(start.getTime() + 25 * H)), true);
  assert.equal(phoneVisible(m, new Date(start.getTime() + 27 * H)), false);
  assert.equal(phoneVisible({ ...m, status: "PROPOSED" }, start), false);
});

test("chat filter is on until both sides confirmed", () => {
  assert.equal(chatFilterActive("PENDING"), true);
  assert.equal(chatFilterActive("PROPOSED"), true);
  assert.equal(chatFilterActive("CONFIRMED"), false);
});

test("first meetup between 8 and 23h, end after start", () => {
  const d = (h: number) => new Date(`2026-12-10T${String(h).padStart(2, "0")}:00:00`);
  assert.equal(meetupHourValid(d(7), d(9)), false);
  assert.equal(meetupHourValid(d(8), d(10)), true);
  assert.equal(meetupHourValid(d(23), d(23)), false);
});

test("late cancellation is under 12h before start", () => {
  const now = new Date("2026-12-10T08:00:00");
  assert.equal(isLateCancel(new Date("2026-12-10T18:00:00"), now), true);
  assert.equal(isLateCancel(new Date("2026-12-11T18:00:00"), now), false);
});

test("intro message needs 2 sentences", () => {
  assert.equal(introValid("Hi."), false);
  assert.equal(introValid("Hi! I am Emma from Berlin and I love food. I would like to see the real Dorcol."), true);
});

test("reviews publish together, or after 7 days", () => {
  const end = new Date("2026-12-01T20:00:00");
  assert.equal(reviewsPublished(1, end, new Date("2026-12-03T00:00:00")), false);
  assert.equal(reviewsPublished(2, end, new Date("2026-12-03T00:00:00")), true);
  assert.equal(reviewsPublished(1, end, new Date("2026-12-09T00:00:00")), true);
});

test("Safe Meet end check: ask after 30 min, escalate after 60", () => {
  const end = new Date("2026-12-10T20:00:00");
  const m = { status: "CONFIRMED", endsAt: end, endCheckOkAt: null, explorerCheckIn: new Date("2026-12-10T18:00:00") };
  assert.equal(endCheckState(m, new Date("2026-12-10T20:10:00")), "none");
  assert.equal(endCheckState(m, new Date("2026-12-10T20:40:00")), "ask");
  assert.equal(endCheckState(m, new Date("2026-12-10T21:05:00")), "escalated");
  assert.equal(endCheckState({ ...m, endCheckOkAt: end }, new Date("2026-12-10T21:05:00")), "ok");
});

test("badges follow the doc conditions", () => {
  const s: InsiderStats = {
    held: 10,
    topicCounts: { food: 6, history: 5 },
    avgRating: 4.8,
    reviewCount: 10,
    eveningMeetups: 5,
    languagesUsed: 3,
    avgResponseMin: 30,
    reliability: 1,
    lateCancels: 0,
    noShows: 0,
    approvedSpots: 2,
    topOfArea: false,
  };
  assert.deepEqual(computeBadges(s), ["gourmet", "nightOwl", "historian", "polyglot", "lightning", "reliable"]);
  assert.equal(computeBadges({ ...s, avgRating: 4.2, lateCancels: 1 }).includes("gourmet"), false);
});

test("duplicate check distance: ~100 m radius", () => {
  const a = { lat: 44.8234, lng: 20.464 };
  assert.ok(distanceMeters(a, { lat: 44.8238, lng: 20.4643 }) < DUPLICATE_RADIUS_M);
  assert.ok(distanceMeters(a, { lat: 44.83, lng: 20.464 }) > DUPLICATE_RADIUS_M);
});
