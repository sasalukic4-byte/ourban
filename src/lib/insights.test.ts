import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregateSurvey, safeCounts, MIN_GROUP_SIZE } from "./insights";
import { SURVEYS, validateAnswers } from "./surveys";

const visitors = SURVEYS[0];

test("groups smaller than the minimum are hidden", () => {
  const stats = aggregateSurvey(visitors, [{ safety: 5 }, { safety: 4 }]);
  const safety = stats.find((s) => s.question.includes("bezbedan"))!;
  assert.equal(safety.kind, "hidden");
});

test("averages and shares are computed once the group is large enough", () => {
  const rows = [
    { safety: 5, dinner: "do 20 €" },
    { safety: 4, dinner: "do 20 €" },
    { safety: 3, dinner: "20–40 €" },
  ];
  const stats = aggregateSurvey(visitors, rows);
  const safety = stats.find((s) => s.question.includes("bezbedan"));
  assert.deepEqual(safety && safety.kind === "scale" && safety.avg, 4);
  const dinner = stats.find((s) => s.question.includes("večere"));
  assert.ok(dinner && dinner.kind === "choice");
  assert.equal(dinner.shares[0].option, "do 20 €");
  assert.equal(dinner.shares[0].pct, 67);
});

test("free-text answers are never part of the aggregate", () => {
  const rows = Array.from({ length: 5 }, () => ({ gem: "kuća moje bake, ulica X 5" }));
  const stats = aggregateSurvey(visitors, rows);
  assert.ok(stats.every((s) => !s.question.includes("posetilac trebalo da vidi")));
});

test("safeCounts drops rare labels that could identify a person", () => {
  const counts = safeCounts(["Nemačka", "Nemačka", "Nemačka", "Island"]);
  assert.deepEqual(counts, [{ label: "Nemačka", count: 3 }]);
  assert.equal(MIN_GROUP_SIZE, 3);
});

test("survey validation rejects out-of-range and unknown answers", () => {
  assert.equal(validateAnswers(visitors, { safety: 9, transport: 3, dinner: "do 20 €", missed: "istoriju" }), null);
  assert.equal(validateAnswers(visitors, { safety: 3, transport: 3, dinner: "besplatno", missed: "istoriju" }), null);
  const ok = validateAnswers(visitors, { safety: "3", transport: 2, dinner: "do 20 €", missed: "istoriju", gem: "  " });
  assert.deepEqual(ok, { safety: 3, transport: 2, dinner: "do 20 €", missed: "istoriju" });
});
