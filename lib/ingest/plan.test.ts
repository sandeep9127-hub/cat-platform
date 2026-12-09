import { test } from "node:test";
import assert from "node:assert/strict";
import { GOOGLE_DOC } from "./drive";
import type { DriveFile } from "./drive";
import { factsheetSlug, isReportName, planFinalFolder } from "./plan";
import { checkFactsheetLandscape, WrongLandscapeError } from "./factsheet-check";

test("report names that match", () => {
  for (const n of ["Dantewada_LIP", "Patratu LIP_", "Dharashiv LIP ", "Vempalli  25-08-2026 Report.docx", "Khatarshnong LIP", "Ahwa 25-08-2026 Report.docx"])
    assert.equal(isReportName(n), true, n);
});

test("report names that don't match", () => {
  for (const n of ["Dantewada Old LIP", "Notes LIP", "Patratu draft LIP", "Patratu LIP backup", "LIP", "Patratu", "Patratu LIP.pdf", "xPatratu LIP"])
    assert.equal(isReportName(n), false, n);
});

const doc = (name: string, folders: string[], modifiedTime = "2026-12-03T00:00:00Z"): DriveFile => ({
  id: `${folders.join("/")}/${name}`, name, mimeType: GOOGLE_DOC, modifiedTime,
  path: [...folders, name].join("/"), folders,
});

test("only files under 'Landscape report - final' can become a landscape's report", () => {
  const plan = planFinalFolder([
    doc("Patratu LIP", ["Final folder", "Landscape report - final", "New updated reports"]),
    doc("Rajnagar LIP", ["Final folder", "Some other folder"], "2026-12-09T00:00:00Z"),
    doc("Rajnagar LIP", ["Final folder", "Landscape report - final", "Elsewhere"], "2026-12-09T00:00:00Z"),
  ]);
  assert.deepEqual(plan.reports.map((r) => r.slug), ["patratu"]);
});

test("a revised report replaces the August report; a non-matching name is left unmatched", () => {
  const plan = planFinalFolder([
    doc("Dantewada 25-08-2026 Report.docx", ["Final folder", "Landscape report - final", "Report as on 25/08/2026"], "2026-08-25T00:00:00Z"),
    doc("Dantewada_LIP", ["Final folder", "Landscape report - final", "New updated reports"]),
    doc("Dantewada Old LIP", ["Final folder", "Landscape report - final", "New updated reports"], "2026-12-09T00:00:00Z"),
  ]);
  assert.equal(plan.reports.length, 1);
  assert.equal(plan.reports[0].current.name, "Dantewada_LIP");
  assert.deepEqual(plan.unmatched, ["Final folder/Landscape report - final/New updated reports/Dantewada Old LIP"]);
});

test("factsheet names that match", () => {
  const cases: [string, string][] = [
    ["Patratu_Factsheet_vf.docx", "patratu"], ["Mau Factsheet_vf.docx", "mau"], ["Dharashiv Factsheet_.docx", "dharashiv"],
    ["Vemaplli Factsheet.docx", "vempalli"], ["Khasi factsheet.docx", "khatarshnong-laitkroh"], ["Ahwa factsheet_.docx", "ahwa"],
    ["Rajnagar factsheet", "rajnagar"],
  ];
  for (const [n, slug] of cases) assert.equal(factsheetSlug(n), slug, n);
});

test("factsheet names that don't match", () => {
  for (const n of ["Patratu draft factsheet.docx", "Factsheet.docx", "Notes factsheet", "Patratu LIP", "Patratu factsheet.pdf", "xMau Factsheet"])
    assert.equal(factsheetSlug(n), undefined, n);
});

test("only files directly in 'Landscape factsheets - final' are factsheets", () => {
  const plan = planFinalFolder([
    doc("Mau Factsheet_vf.docx", ["Final folder", "Landscape factsheets - final"]),
    doc("Patratu_Factsheet_vf.docx", ["Final folder", "Elsewhere"]),
  ]);
  assert.deepEqual(plan.factsheets.map((f) => f.slug), ["mau"]);
});

test("a file holding another landscape's factsheet is refused", () => {
  const khasiHead = ["LANDSCAPE FACT SHEET Khasi (Khatarshnong Laitkroh) Landscape 40 villages of Khatarshnong Laitkroh Block, East Khasi Hills, Meghalaya"];
  const khasiBody = khasiHead[0] + " The Khatarshnong Laitkroh block lies on the Meghalaya Plateau. Khasi food systems ...";
  // The Ahwa file that held Khasi's factsheet: no "Ahwa" in its title.
  assert.throws(() => checkFactsheetLandscape("ahwa", khasiHead, khasiBody), WrongLandscapeError);
  assert.doesNotThrow(() => checkFactsheetLandscape("khatarshnong-laitkroh", khasiHead, khasiBody));
  assert.doesNotThrow(() =>
    checkFactsheetLandscape("patratu", ["PATRATU LANDSCAPE", "Patratu Block, Ramgarh District, Jharkhand"], "PATRATU LANDSCAPE Patratu Block, Ramgarh District, Jharkhand. Patratu ..."),
  );
});

test("the landscape name must be a whole word in the title", () => {
  // "Mau" inside another word ("Mauritius") is not Mau.
  assert.throws(() => checkFactsheetLandscape("mau", ["Mauritius notes"], "Mauritius notes, Chitrakoot, Uttar Pradesh"), WrongLandscapeError);
  assert.doesNotThrow(() => checkFactsheetLandscape("mau", ["MAU LANDSCAPE", "Mau Block, Chitrakoot District, Uttar Pradesh"], "Mau Block, Chitrakoot District, Uttar Pradesh. Mau ..."));
});

test("the district or state must appear", () => {
  assert.throws(() => checkFactsheetLandscape("patratu", ["PATRATU LANDSCAPE"], "PATRATU LANDSCAPE. Patratu has hills."), WrongLandscapeError);
});

test("another landscape named more often is refused", () => {
  const body = "RAJNAGAR LANDSCAPE Rajnagar Block, Chhatarpur District, Madhya Pradesh. " + "Mau Mau Mau Mau Chitrakoot ".repeat(3);
  assert.throws(() => checkFactsheetLandscape("rajnagar", ["RAJNAGAR LANDSCAPE"], body), WrongLandscapeError);
});

test("'Vemaplli' maps to Vempalli by file name; the content must still name Vempalli", () => {
  assert.equal(factsheetSlug("Vemaplli Factsheet.docx"), "vempalli");
  assert.doesNotThrow(() =>
    checkFactsheetLandscape("vempalli", ["VEMPALLI LANDSCAPE", "Vempalli block, YSR Kadapa district, Andhra Pradesh"], "Vempalli block, YSR Kadapa district, Andhra Pradesh. Vempalli ..."),
  );
  assert.throws(() => checkFactsheetLandscape("vempalli", ["Vemaplli landscape"], "Vemaplli, Kadapa"), WrongLandscapeError);
});
