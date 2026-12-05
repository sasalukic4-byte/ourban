import { test } from "node:test";
import assert from "node:assert/strict";
import { cosineSimilarity, emptyInterests, formatSimilarity, match, parseProfile, styleSimilarity, travelProfile, tourMatch, type Profile } from "./matching";

const base = (over: Partial<Profile> = {}): Profile => ({
  interests: emptyInterests(),
  tempo: 3,
  timeOfDay: 3,
  budget: 2,
  classicHidden: 3,
  spontaneity: 3,
  styles: ["walk"],
  group: "solo",
  ...over,
});

test("doc example: cosine of food/nightlife/history profiles is about 0.95", () => {
  const e = { ...emptyInterests(), food: 3, nightlife: 3, history: 1 };
  const i = { ...emptyInterests(), food: 3, nightlife: 2, history: 2 };
  assert.ok(Math.abs(cosineSimilarity(e, i) - 0.946) < 0.01);
});

test("match = 100 * (0.6 cos + 0.3 style + 0.1 format)", () => {
  const a = base({ interests: { ...emptyInterests(), food: 3, nightlife: 3, history: 1 }, styles: ["walk", "bar"] });
  const b = base({ interests: { ...emptyInterests(), food: 3, nightlife: 2, history: 2 }, styles: ["walk"], tempo: 4 });
  const m = match(a, b);
  assert.equal(m.score, Math.round(100 * (0.6 * m.cos + 0.3 * m.style + 0.1 * m.format)));
  assert.deepEqual(m.topShared.slice(0, 2), ["food", "nightlife"]);
});

test("identical profiles match 100%", () => {
  const p = base({ interests: { ...emptyInterests(), art: 3, history: 2 } });
  assert.equal(match(p, p).score, 100);
});

test("style similarity: opposite scales give 0", () => {
  const a = base({ tempo: 1, timeOfDay: 1, budget: 1, classicHidden: 1, spontaneity: 1 });
  const b = base({ tempo: 5, timeOfDay: 5, budget: 3, classicHidden: 5, spontaneity: 5 });
  assert.equal(styleSimilarity(a, b), 0);
});

test("format similarity is the share of common choices", () => {
  const a = base({ styles: ["walk", "coffee"], group: "solo" });
  const b = base({ styles: ["walk"], group: "solo" });
  assert.ok(Math.abs(formatSimilarity(a, b) - 2 / 3) < 1e-9);
});

test("\"surprise me\" (all styles) fits any style choice", () => {
  const flexible = base({ styles: ["walk", "coffee", "bar", "activity", "streetfood"], group: "solo" });
  const picky = base({ styles: ["bar"], group: "solo" });
  assert.equal(formatSimilarity(flexible, picky), 1);
  assert.equal(formatSimilarity(picky, flexible), 1);
});

test("parseProfile clamps values and drops unknown styles", () => {
  const p = parseProfile(JSON.stringify({ interests: { food: 9, art: -2 }, tempo: 12, styles: ["walk", "hack"], group: "x" }))!;
  assert.equal(p.interests.food, 3);
  assert.equal(p.interests.art, 0);
  assert.equal(p.tempo, 5);
  assert.deepEqual(p.styles, ["walk"]);
  assert.equal(p.group, "solo");
  assert.equal(parseProfile("not json"), null);
});

test("travel club comes from the two strongest categories", () => {
  const tp = travelProfile(base({ interests: { ...emptyInterests(), food: 3, shopping: 2, art: 1 } }));
  assert.equal(tp.club, "foodies");
  assert.equal(tp.role, "leader");
  assert.equal(tp.top[0].d, "food");
});

test("tour match uses tags with the same categories", () => {
  const p = base({ interests: { ...emptyInterests(), history: 3 } });
  assert.equal(tourMatch(p, JSON.stringify({ history: 3 })), 100);
  assert.equal(tourMatch(p, JSON.stringify({ food: 3 })), 0);
  assert.equal(tourMatch(null, "{}"), null);
});
