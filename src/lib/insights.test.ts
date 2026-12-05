import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregateQuestionnaire, MIN_GROUP_SIZE, safeAverage, safeCounts } from "./insights";
import { getQuestionnaire } from "./questionnaires";

test("groups under 20 are hidden, free text never shared", () => {
  const q = getQuestionnaire("food")!;
  const few = Array.from({ length: 5 }, () => ({ burek: "secret text", price: "lt20", touristTrap: 3 }));
  const stats = aggregateQuestionnaire(q, few, "en");
  assert.ok(stats.every((s) => s.kind === "hidden"));
  assert.ok(!JSON.stringify(stats).includes("secret text"));
});

test("aggregates once the group is large enough", () => {
  const q = getQuestionnaire("food")!;
  const many = Array.from({ length: MIN_GROUP_SIZE }, (_, i) => ({ price: i % 2 ? "lt20" : "20to40", touristTrap: 4 }));
  const stats = aggregateQuestionnaire(q, many, "sr");
  const scale = stats.find((s) => s.kind === "scale");
  assert.equal(scale && scale.kind === "scale" ? scale.avg : null, 4);
  const choice = stats.find((s) => s.kind === "choice");
  assert.equal(choice && choice.kind === "choice" ? choice.shares[0].pct : null, 50);
});

test("safeCounts and safeAverage drop small groups", () => {
  assert.deepEqual(safeCounts(["a", "a", "b"], 2), [{ label: "a", count: 2 }]);
  assert.equal(safeAverage([1, 2, 3]), null);
  assert.equal(safeAverage(Array(20).fill(4)), 4);
});
