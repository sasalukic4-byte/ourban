import { test } from "node:test";
import assert from "node:assert/strict";
import { contentFlags, findContactInfo, maskContactInfo } from "./privacy";

test("finds phones, emails, links and handles", () => {
  assert.deepEqual(findContactInfo("call me +381 64 123 4567"), ["phone"]);
  assert.deepEqual(findContactInfo("mail: ana@example.com"), ["email"]);
  assert.deepEqual(findContactInfo("see www.mysite.rs"), ["link"]);
  assert.deepEqual(findContactInfo("instagram @ana.bg"), ["handle"]);
  assert.deepEqual(findContactInfo("Let us meet at 18:30 on 12.12. for 2-3 hours"), []);
});

test("masks contact details in public text", () => {
  const r = maskContactInfo("Pišite na ana@example.com ili 064 123 4567");
  assert.equal(r.masked, true);
  assert.ok(!r.text.includes("ana@example.com"));
  assert.ok(!r.text.includes("123"));
});

test("content flags catch ads and profanity", () => {
  assert.deepEqual(contentFlags("Najbolja akcija, kupi dva pića"), ["advertising"]);
  assert.deepEqual(contentFlags("Mirno mesto pored reke sa pogledom."), []);
});
