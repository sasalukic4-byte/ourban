import { test } from "node:test";
import assert from "node:assert/strict";
import { citySwap, isDual, meetRoles, ourbaniteCity } from "./roles";

test("older accounts hold only their role", () => {
  assert.deepEqual(meetRoles({ role: "EXPLORER", roles: "" }), ["EXPLORER"]);
  assert.deepEqual(meetRoles({ role: "PRO_GUIDE", roles: "" }), []);
});

test("dual accounts hold both, whichever is active", () => {
  assert.deepEqual(meetRoles({ role: "INSIDER", roles: "EXPLORER,INSIDER" }), ["EXPLORER", "INSIDER"]);
  assert.equal(isDual({ role: "EXPLORER", roles: "INSIDER" }), true);
});

test("switching parks the home city and brings back the trip city", () => {
  const ourbanite = { role: "INSIDER", city: "Novi Sad", homeCity: null, tripCity: "Niš" };
  assert.deepEqual(citySwap(ourbanite, "EXPLORER"), { homeCity: "Novi Sad", city: "Niš" });
  const wanderer = { role: "EXPLORER", city: "Niš", homeCity: "Novi Sad", tripCity: null };
  assert.deepEqual(citySwap(wanderer, "INSIDER"), { tripCity: "Niš", city: "Novi Sad" });
  assert.deepEqual(citySwap(wanderer, "EXPLORER"), {});
  assert.equal(ourbaniteCity(wanderer), "Novi Sad");
});
