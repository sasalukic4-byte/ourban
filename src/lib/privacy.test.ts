import { test } from "node:test";
import assert from "node:assert/strict";
import { maskContactInfo, MASK } from "./privacy";

test("masks phone numbers in common formats", () => {
  for (const s of ["+381 64 123 4567", "064/123-4567", "0641234567"]) {
    const r = maskContactInfo(`zovi me ${s}`);
    assert.equal(r.masked, true, s);
    assert.equal(r.text, `zovi me ${MASK}`);
  }
});

test("masks emails, handles and messenger names", () => {
  assert.equal(maskContactInfo("pisi na ana@gmail.com").masked, true);
  assert.equal(maskContactInfo("nadji me @ana.bg na netu").masked, true);
  assert.equal(maskContactInfo("javi se na WhatsApp").masked, true);
});

test("leaves dates, times, prices and normal text alone", () => {
  for (const s of ["Vidimo se 12.05. u 18:30", "Cena je 35 € po osobi", "Imamo 2 osobe, 3 sata"]) {
    const r = maskContactInfo(s);
    assert.equal(r.masked, false, s);
    assert.equal(r.text, s);
  }
});
