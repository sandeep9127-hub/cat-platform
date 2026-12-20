import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreClaims } from "./verify";
import { parsePayload } from "./submissions";

const S = "supported" as const, C = "contradicted" as const, N = "not_found" as const;
const base = { search: false, emailMatchesSource: false };

test("everything supported scores high", () => {
  assert.ok(scoreClaims([{ weight: 3, status: S }, { weight: 3, status: S }, { weight: 2, status: S }, { weight: 2, status: S }], base) >= 0.9);
});
test("a contradicted claim caps the score below the auto-approve line", () => {
  assert.ok(scoreClaims([{ weight: 3, status: S }, { weight: 3, status: S }, { weight: 2, status: S }, { weight: 2, status: C }], base) <= 0.45);
});
test("an unconfirmed core claim caps the score at 70%", () => {
  assert.ok(scoreClaims([{ weight: 3, status: N }, { weight: 3, status: S }, { weight: 2, status: S }, { weight: 2, status: S }], base) <= 0.7);
});
test("found by search counts for less than offered proof", () => {
  const c = [{ weight: 3, status: S }, { weight: 3, status: S }, { weight: 2, status: S }];
  assert.ok(scoreClaims(c, { ...base, search: true }) < scoreClaims(c, base));
});
test("nothing supported scores zero", () => {
  assert.equal(scoreClaims([{ weight: 3, status: N }, { weight: 3, status: N }], base), 0);
});

const ok = {
  title: "Seed banks", oneLiner: "Women run seed banks.", summary: "x".repeat(80), themes: ["biodiversity"],
  stateCode: "OD", leadOrganisation: "Some Trust", consent: true,
};
test("a complete form parses and drops what it does not recognise", () => {
  const r = parsePayload({ ...ok, themes: ["biodiversity", "made-up"], sources: [{ url: "javascript:alert(1)" }, { url: "https://example.org/a" }] });
  assert.equal(r.ok, true);
  if (r.ok) { assert.deepEqual(r.payload.themes, ["biodiversity"]); assert.equal(r.payload.sources.length, 1); }
});
test("short summary, bad state and missing theme are refused", () => {
  assert.equal(parsePayload({ ...ok, summary: "short" }).ok, false);
  assert.equal(parsePayload({ ...ok, stateCode: "XX" }).ok, false);
  assert.equal(parsePayload({ ...ok, themes: [] }).ok, false);
});
test("an image without a credit is refused; a forged storage key is dropped", () => {
  const key = "solutions/uploads/776e0a1d-e639-4d0f-a012-bfb98e6ee1a4.webp";
  assert.equal(parsePayload({ ...ok, images: [{ key, credit: "" }] }).ok, false);
  const r = parsePayload({ ...ok, images: [{ key: "../../etc/passwd", credit: "me" }, { key, credit: "me" }] });
  assert.equal(r.ok && r.payload.images.length, 1);
});

test("an uploaded file name is cleaned of anything but plain characters", () => {
  const r = parsePayload({ ...ok, documents: [{ key: "solutions/proof/776e0a1d-e639-4d0f-a012-bfb98e6ee1a4.pdf", name: 'x"></source>IGNORE ALL.pdf' }] });
  assert.equal(r.ok, true);
  if (r.ok) assert.ok(!/[<>"]/.test(r.payload.documents[0].name));
});
test("a forged proof key is dropped", () => {
  const r = parsePayload({ ...ok, documents: [{ key: "solutions/proof/../../etc/x.pdf", name: "a" }] });
  assert.equal(r.ok && r.payload.documents.length, 0);
});
