import { test } from "node:test";
import assert from "node:assert/strict";
import { durationBucket, listingQuality, recommendedScore } from "./catalog";
import { bookingQuote, payoutSchedule } from "./pass";

test("listing quality gives tips for what is missing", () => {
  const q = listingQuality({ title: "x", description: "short", descriptionEn: "", photos: "🏰", languages: "sr", tags: '{"history":3}', slotCount: 0 });
  assert.ok(q.pct < 40);
  assert.deepEqual(
    q.tips.map((t) => t.tip),
    ["photos", "descriptionLong", "english", "languages", "tags", "slots"],
  );
  assert.equal(q.tips[0].n, 3);
  const full = listingQuality({
    title: "x",
    description: "a".repeat(200),
    descriptionEn: "b".repeat(100),
    photos: "1,2,3,4",
    languages: "sr,en",
    tags: '{"history":3,"art":1,"food":1}',
    slotCount: 3,
  });
  assert.equal(full.pct, 100);
});

test("recommended ranking rewards match more than price", () => {
  const common = { rating: 4.5, reviewCount: 50, quality: 80, avgResponseMin: 60, categoryAvgPrice: 30 };
  assert.ok(recommendedScore({ ...common, match: 95, price: 35 }) > recommendedScore({ ...common, match: 30, price: 15 }));
});

test("duration buckets", () => {
  assert.equal(durationBucket(120), "short");
  assert.equal(durationBucket(300), "half");
  assert.equal(durationBucket(720), "full");
  assert.equal(durationBucket(2880), "multi");
});

test("booking quote applies the City Pass discount and commission", () => {
  assert.deepEqual(bookingQuote(20, 2, 0.12, false), { gross: 40, discount: 0, total: 40, commission: 5 });
  assert.deepEqual(bookingQuote(20, 2, 0.12, true), { gross: 40, discount: 4, total: 36, commission: 4 });
});

test("payout: short tours 24h after start, long tours 50/50", () => {
  const start = new Date("2026-12-10T10:00:00");
  const short = payoutSchedule(start, 180, 100);
  assert.equal(short.length, 1);
  assert.equal(short[0].at.getTime() - start.getTime(), 24 * 3600_000);
  assert.deepEqual(
    payoutSchedule(start, 5 * 1440, 101).map((p) => p.amount),
    [51, 50],
  );
});

test("responsiveness = average of speed and share of confirmed bookings", () => {
  const base = { match: 60, rating: 4.5, reviewCount: 40, quality: 80, avgResponseMin: 30, price: 20, categoryAvgPrice: 20 };
  assert.ok(recommendedScore({ ...base, confirmedShare: 1 }) > recommendedScore({ ...base, confirmedShare: 0.2 }));
  assert.equal(recommendedScore({ ...base }), recommendedScore({ ...base, confirmedShare: null }));
});
