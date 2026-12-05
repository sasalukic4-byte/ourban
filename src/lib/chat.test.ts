import { test } from "node:test";
import assert from "node:assert/strict";
import { chatLocked, chatLocksAt } from "./chat";

const end = new Date("2026-12-01T20:00:00");
const base = { status: "COMPLETED", endsAt: end, keepChatExplorer: false, keepChatInsider: false };

test("chat locks 7 days after the meetup end", () => {
  assert.equal(chatLocked(base, new Date("2026-12-08T19:59:00")), false);
  assert.equal(chatLocked(base, new Date("2026-12-08T20:00:00")), true);
});

test("chat stays open only if both sides keep it open", () => {
  const later = new Date("2026-12-20T12:00:00");
  assert.equal(chatLocked({ ...base, keepChatExplorer: true }, later), true);
  assert.equal(chatLocked({ ...base, keepChatExplorer: true, keepChatInsider: true }, later), false);
});

test("pending requests have no lock date", () => {
  assert.equal(chatLocksAt({ ...base, status: "PENDING", endsAt: null }), null);
});
