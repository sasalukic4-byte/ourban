import { test } from "node:test";
import assert from "node:assert/strict";
import { pickFavorite, reviewSummary, reviewWeight, sharedCategories, themeCounts, type FavoriteTourInput } from "./favorite";
import { emptyInterests, type Profile } from "./matching";

function profile(over: Partial<Omit<Profile, "interests">> & { interests?: Partial<Profile["interests"]> } = {}): Profile {
  return {
    tempo: 2,
    timeOfDay: 3,
    budget: 2,
    classicHidden: 3,
    spontaneity: 3,
    styles: ["walk"],
    group: "solo",
    ...over,
    interests: { ...emptyInterests(), ...(over.interests ?? {}) },
  };
}

const tour = (id: string, over: Partial<FavoriteTourInput> = {}): FavoriteTourInput => ({
  id,
  title: id,
  tags: JSON.stringify({ history: 3 }),
  durationMinutes: 150,
  maxGroup: 15,
  price: 20,
  reviews: [],
  ...over,
});

test("themes are found in English and Serbian review texts", () => {
  const c = themeCounts([
    { rating: 5, text: "Small group, relaxed pace" },
    { rating: 4, text: "Polazak je kasnio, mala grupa" },
    { rating: 3, text: "Crowded and loud" },
  ]);
  assert.equal(c.smallGroup, 2);
  assert.equal(c.calm, 1);
  assert.equal(c.late, 1);
  assert.equal(c.crowded, 1);
});

test("free summary: average, count and top 2 themes", () => {
  const s = reviewSummary([
    { rating: 5, text: "small group, calm" },
    { rating: 4, text: "small group but the start was late" },
  ]);
  assert.equal(s.avg, 4.5);
  assert.equal(s.count, 2);
  assert.equal(s.themes[0], "smallGroup");
  assert.equal(s.themes.length, 2);
  assert.deepEqual(reviewSummary([]), { avg: null, count: 0, themes: [] });
});

test("review weight grows with the number of reviews, max 50%", () => {
  assert.equal(reviewWeight(0), 0);
  assert.equal(reviewWeight(4), 0.2);
  assert.equal(reviewWeight(40), 0.5);
});

test("relaxed solo traveller: small calm group wins, late starts become a warning", () => {
  const p = profile({ interests: { history: 3, food: 2 } });
  const quiet = tour("quiet", {
    maxGroup: 8,
    reviews: [
      { rating: 5, text: "Small group and a calm pace, great stories" },
      { rating: 5, text: "Relaxed and personal" },
    ],
  });
  const busy = tour("busy", {
    maxGroup: 30,
    reviews: [
      { rating: 5, text: "Fun but crowded" },
      { rating: 4, text: "We waited, the start was late" },
      { rating: 4, text: "Late again" },
    ],
  });
  const r = pickFavorite(p, [busy, quiet])!;
  assert.equal(r.best.id, "quiet");
  assert.ok(r.best.reasons.includes("smallGroup"));
  assert.ok(r.best.reasons.includes("calm"));
  const busyScored = r.ranked.find((x) => x.id === "busy")!;
  assert.deepEqual(busyScored.warnings.find((w) => w.code === "late"), { code: "late", n: 2 });
  assert.ok(busyScored.warnings.some((w) => w.code === "bigGroup"));
});

test("day one without reviews: profile only (tags decide)", () => {
  const p = profile({ interests: { food: 3 } });
  const r = pickFavorite(p, [tour("history"), tour("food", { tags: JSON.stringify({ food: 3 }) })])!;
  assert.equal(r.best.id, "food");
  assert.ok(r.best.reasons.includes("profileOnly"));
  assert.deepEqual(sharedCategories(p, JSON.stringify({ food: 3 })), ["food"]);
});

test("empty input gives no favorite", () => {
  assert.equal(pickFavorite(profile(), []), null);
});
