// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cosineSimilarity,
  emptyVector,
  match,
  parseInterests,
  vectorFromAnswers,
  QUIZ,
} from "./matching";

test("identical interests give 100% when a language is shared", () => {
  const v = vectorFromAnswers({ evening: "b", morning: "a", museum: "a" });
  const r = match({ interests: v, languages: ["en"] }, { interests: v, languages: ["en", "sr"] });
  assert.equal(r.score, 100);
  assert.deepEqual(r.sharedLanguages, ["en"]);
});

test("no shared language halves the score", () => {
  const v = vectorFromAnswers({ evening: "b" });
  const r = match({ interests: v, languages: ["de"] }, { interests: v, languages: ["sr"] });
  assert.equal(r.score, 50);
  assert.match(r.reason, /zajednički jezik/);
});

test("opposite answers score lower than equal answers", () => {
  const allA = Object.fromEntries(QUIZ.map((q) => [q.id, "a" as const]));
  const allB = Object.fromEntries(QUIZ.map((q) => [q.id, "b" as const]));
  const va = vectorFromAnswers(allA);
  const vb = vectorFromAnswers(allB);
  const same = match({ interests: va, languages: ["en"] }, { interests: va, languages: ["en"] });
  const diff = match({ interests: va, languages: ["en"] }, { interests: vb, languages: ["en"] });
  assert.ok(diff.score < same.score);
});

test("empty vector never divides by zero", () => {
  assert.equal(cosineSimilarity(emptyVector(), emptyVector()), 0);
});

test("explanation names the shared interests", () => {
  const v = vectorFromAnswers({ evening: "b", money: "b" }); // food-heavy
  const r = match({ interests: v, languages: ["en"] }, { interests: v, languages: ["en"] });
  assert.ok(r.sharedInterests.includes("food"));
  assert.match(r.reason, /hrana/);
});

test("parseInterests rejects garbage and negative values", () => {
  assert.equal(parseInterests("not json"), null);
  const v = parseInterests(JSON.stringify({ food: -5, art: 3, hack: 99 }));
  assert.ok(v);
  assert.equal(v.food, 0);
  assert.equal(v.art, 3);
  assert.equal("hack" in v, false);
});
