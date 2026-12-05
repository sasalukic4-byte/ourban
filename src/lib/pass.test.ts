import { test } from "node:test";
import assert from "node:assert/strict";
import { canRefundPass, maxGroupSize, passSavings, PASS_PLANS } from "./pass";

const H = 3600_000;

test("plans from the doc: weekend, for two, group, week, year", () => {
  assert.deepEqual(
    PASS_PLANS.map((p) => [p.id, p.price, p.people]),
    [["weekend", 5.99, 1], ["weekend2", 8.99, 2], ["weekendGroup", 14.99, 4], ["week", 12.99, 1], ["year", 39.99, 1]],
  );
});

test("savings: 3 meals and a hostel night pay off a Weekend Pass", () => {
  // 3 × 15 € × 10% = 4.50 · 1 × 30 € × 15% = 4.50
  const r = passSavings("weekend", { food: 3, stay: 1 });
  assert.equal(r.saved, 9);
  assert.equal(r.paysOff, true);
  assert.equal(r.net, 3.01);
});

test("savings: per-person perks count for everyone the pass covers, shared ones once", () => {
  const solo = passSavings("weekend", { food: 2, taxi: 1 });
  const two = passSavings("weekend2", { food: 2, taxi: 1 });
  assert.equal(two.saved - solo.saved, 3); // the second person's two meals
  assert.equal(passSavings("weekend", {}).paysOff, false);
});

test("refund only within 24h and only if unused", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  const user = { passUntil: new Date(now.getTime() + 48 * H), passPurchasedAt: new Date(now.getTime() - 5 * H) };
  assert.equal(canRefundPass(user, false, now), true);
  assert.equal(canRefundPass(user, true, now), false);
  assert.equal(canRefundPass({ ...user, passPurchasedAt: new Date(now.getTime() - 25 * H) }, false, now), false);
  assert.equal(canRefundPass({ passUntil: null, passPurchasedAt: user.passPurchasedAt }, false, now), false);
});

test("Go Local group size: 4, or 6 with an active group pass", () => {
  const now = new Date("2026-12-05T12:00:00Z");
  const until = new Date(now.getTime() + H);
  assert.equal(maxGroupSize({ passUntil: null, passPeople: 4 }, now), 4);
  assert.equal(maxGroupSize({ passUntil: until, passPeople: 2 }, now), 4);
  assert.equal(maxGroupSize({ passUntil: until, passPeople: 4 }, now), 6);
});
