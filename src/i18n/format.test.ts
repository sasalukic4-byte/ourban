import { test } from "node:test";
import assert from "node:assert/strict";
import { interpolate } from "./format";
import { NAMES } from "./names";

test("product names come from one config", () => {
  assert.equal(interpolate("Postani {insider}", "sr"), `Postani ${NAMES.sr.insider}`);
  assert.equal(interpolate("Buy {cityPass}", "en"), `Buy ${NAMES.en.cityPass}`);
});

test("Serbian plurals: one / few / many", () => {
  const s = "{n} {n:susret|susreta|susreta}";
  assert.equal(interpolate(s, "sr", { n: 1 }), "1 susret");
  assert.equal(interpolate(s, "sr", { n: 3 }), "3 susreta");
  assert.equal(interpolate(s, "sr", { n: 21 }), "21 susret");
  assert.equal(interpolate(s, "sr", { n: 12 }), "12 susreta");
});

test("names inside plural forms", () => {
  assert.equal(interpolate("{n} {n:{insider}|{insider}a|{insider}a}", "sr", { n: 2 }), `2 ${NAMES.sr.insider}a`);
  assert.equal(interpolate("{n} {n:{insider}|{insiders}}", "en", { n: 5 }), `5 ${NAMES.en.insiders}`);
});

test("variables win over names and unknown placeholders stay", () => {
  assert.equal(interpolate("{city}: {missing}", "en", { city: "Niš" }), "Niš: {missing}");
});
