import { test } from "node:test";
import assert from "node:assert/strict";
import {
  addRating,
  badDayCheck,
  badDayUsed,
  canCancelFree,
  canMoveTo,
  canReportProblem,
  canReviewTour,
  commissionFor,
  tripWindow,
} from "./booking-rules";

const H = 3_600_000;
const now = new Date("2026-12-05T12:00:00Z");
const at = (hours: number) => new Date(now.getTime() + hours * H);
const booking = (startInHours: number, status = "CONFIRMED", durationMinutes = 120) => ({ status, startsAt: at(startInHours), durationMinutes });

test("free cancellation only 24h+ before the start, for active bookings", () => {
  assert.equal(canCancelFree(booking(30), now), true);
  assert.equal(canCancelFree(booking(24), now), true);
  assert.equal(canCancelFree(booking(23), now), false);
  assert.equal(canCancelFree(booking(30, "REJECTED"), now), false);
  assert.equal(canCancelFree(booking(30, "CANCELLED"), now), false);
});

test("Loš dan: City Pass, once per trip, between 2h and 24h before the start", () => {
  const pass = { hasPass: true, usedThisTrip: false };
  assert.deepEqual(badDayCheck(booking(5), pass, now), { ok: true });
  assert.deepEqual(badDayCheck(booking(30), pass, now), { ok: false, reason: "useFree" });
  assert.deepEqual(badDayCheck(booking(1), pass, now), { ok: false, reason: "tooLate" });
  assert.deepEqual(badDayCheck(booking(5), { hasPass: false, usedThisTrip: false }, now), { ok: false, reason: "noPass" });
  assert.deepEqual(badDayCheck(booking(5), { hasPass: true, usedThisTrip: true }, now), { ok: false, reason: "used" });
});

test("Loš dan use is counted inside the trip window only", () => {
  const w = tripWindow({ tripStart: at(-48), tripEnd: at(48), passUntil: null }, now);
  assert.equal(badDayUsed([{ badDay: true, usedAt: at(-1) }], w), true);
  assert.equal(badDayUsed([{ badDay: true, usedAt: at(-24 * 30) }], w), false);
  assert.equal(badDayUsed([{ badDay: false, usedAt: at(-1) }], w), false);
});

test("move on a Loš dan: same tour, other slot, 2h+ ahead, enough seats", () => {
  assert.equal(canMoveTo({ id: "b", startsAt: at(26), free: 3 }, "a", 2, now), true);
  assert.equal(canMoveTo({ id: "a", startsAt: at(26), free: 3 }, "a", 2, now), false);
  assert.equal(canMoveTo({ id: "b", startsAt: at(1), free: 3 }, "a", 2, now), false);
  assert.equal(canMoveTo({ id: "b", startsAt: at(26), free: 1 }, "a", 2, now), false);
});

test("refund guarantee: report within 24h after the end, once", () => {
  assert.equal(canReportProblem(booking(-3), now), true); // ended 1h ago
  assert.equal(canReportProblem(booking(-1), now), false); // still running
  assert.equal(canReportProblem(booking(-30), now), false); // ended 28h ago
  assert.equal(canReportProblem({ ...booking(-3), problemReportedAt: at(-0.5) }, now), false);
});

test("only finished, confirmed in-app bookings may be reviewed", () => {
  assert.equal(canReviewTour(booking(-3), now), true);
  assert.equal(canReviewTour(booking(2), now), false);
  assert.equal(canReviewTour(booking(-3, "PENDING"), now), false);
});

test("commission: 0% in the first 6 months, otherwise the agency rate", () => {
  assert.equal(commissionFor(40, 0.13, at(24 * 100), now), 0);
  assert.equal(commissionFor(40, 0.13, at(-1), now), 5);
  assert.equal(commissionFor(40, 0.15, null, now), 6);
});

test("rating average after a new review", () => {
  assert.deepEqual(addRating(4.5, 2, 5), { rating: 4.7, reviewCount: 3 });
  assert.deepEqual(addRating(0, 0, 4), { rating: 4, reviewCount: 1 });
});
