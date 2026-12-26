import { test } from "node:test";
import assert from "node:assert/strict";
import { byQuality, mayAutoMerge, pairKey, planMerges, toMatches, type SheetLite } from "./duplicates";
import { orgNameKey, siteKey, checksFor, type Sub } from "@/lib/admin/submissions";

const sheet = (slug: string, x: Partial<SheetLite> = {}): SheetLite => ({
  slug, title: `Kasdol Seed Revival ${slug}`, status: "published", state_code: null, district: null, lead_organisation: null, one_liner: null,
  provenance: "auto_discovered", edited_by_human: false, citations: 1, images: 0, confidence: 0.8, created_at: "2026-06-01", ...x });
const g = (keys: string[], confidence = 0.97) => ({ keys, confidence, why: "same" });

test("the live, better-sourced sheet is kept", () => {
  const m = planMerges([g(["a", "b", "c"])], [sheet("a", { status: "flagged", citations: 9 }), sheet("b", { citations: 5 }), sheet("c")], new Set());
  assert.deepEqual(m.map((x) => [x.dup, x.keep]).sort(), [["a", "b"], ["c", "b"]]);
  assert.ok(m.every((x) => x.sure));
});
test("a pair a person kept apart is not suggested again", () => {
  assert.equal(planMerges([g(["a", "b"])], [sheet("a", { citations: 2 }), sheet("b")], new Set([pairKey("b", "a")])).length, 0);
});
test("doubtful pairs and hand-made sheets wait for a person", () => {
  const s = [sheet("a", { edited_by_human: true }), sheet("b", { provenance: "contributed" })];
  assert.equal(planMerges([g(["a", "b"])], s, new Set())[0].sure, false);
  assert.equal(planMerges([g(["a", "b"], 0.8)], [sheet("a"), sheet("b")], new Set())[0].sure, false);
});
test("overlapping groups never fold into a sheet that is itself folded", () => {
  const s = [sheet("a", { citations: 9 }), sheet("b", { citations: 5 }), sheet("c")];
  const m = planMerges([g(["a", "b"]), g(["b", "c"], 0.95)], s, new Set());
  const dups = new Set(m.map((x) => x.dup));
  assert.ok(m.every((x) => !dups.has(x.keep)));
  assert.equal(m.length, 2);
});
test("hand-edited sheets outrank better-sourced automatic ones", () => {
  assert.ok(byQuality(sheet("a", { edited_by_human: true }), sheet("b", { citations: 20 })) < 0);
});
test("the AI's word alone never merges: names and states must agree, contributed sheets never absorb", () => {
  const s = (title: string, x: Partial<SheetLite> = {}) => sheet("x", { title, ...x });
  assert.ok(mayAutoMerge(s("Odisha Shree Anna Abhiyan (Odisha Millets Mission)"), s("Odisha Millets Mission (OMM)")));
  assert.ok(!mayAutoMerge(s("Crop Residue Fund"), s("Odisha Millets Mission (OMM)")));
  assert.ok(!mayAutoMerge(s("MKSP Seed Revival", { state_code: "ML" }), s("MKSP Seed Revival")));
  assert.ok(!mayAutoMerge(s("Kasdol Seed Revival"), s("Kasdol Seed Revival", { provenance: "contributed" })));
});
test("answers with numbers that don't exist are ignored; the surest match wins", () => {
  const p = (key: string) => ({ key, title: key });
  const w = "x";
  assert.deepEqual(toMatches([{ entry: 9, known: 1, confidence: 1, why: w }, { entry: 1, known: 9, confidence: 1, why: w }, { entry: 1, known: 1, confidence: 0.7, why: w }, { entry: 1, known: 2, confidence: 0.95, why: w }, { entry: 2, known: 1, confidence: 0.3, why: w }],
    [p("n1"), p("n2")], [p("k1"), p("k2")]), [{ key: "n1", of: "k2", confidence: 0.95, why: w }]);
});
test("organisation names match across case, punctuation and short forms, in any script", () => {
  assert.equal(orgNameKey("SEVA  MANDIR"), orgNameKey("Seva Mandir (SM)"));
  assert.equal(orgNameKey("CHETANA-VIKAS"), orgNameKey("Chetana Vikas"));
  assert.notEqual(orgNameKey("सहयोगिनी"), orgNameKey("लोकदीप"));
  assert.ok(orgNameKey("(SRIJAN)"));
  assert.equal(siteKey("http://www.Sevamandir.org/about"), "site:sevamandir.org");
});
test("a submission reusing a known name or website is not clean", () => {
  const known = new Set([orgNameKey("Seva Mandir"), "site:sevamandir.org"]);
  const sub = (name: string, website: string | null) => ({ id: "1", target_org_id: null, name, website, domains: [], locations: [{ state: "RJ" }] }) as unknown as Sub;
  assert.ok(checksFor(sub("SEVA MANDIR", null), known).some((c) => c.level === "block" && /already exists/.test(c.label)));
  assert.ok(checksFor(sub("Sewa Trust", "https://sevamandir.org"), known).some((c) => /already uses this website/.test(c.label)));
});
