import type { DriveFile } from "@/lib/ingest/drive";
import { DOCX, GOOGLE_DOC, GOOGLE_SHEET } from "@/lib/ingest/drive";

/**
 * What in the Drive "Final folder" maps to what in the Hub. Shared by the
 * first import and the daily sync so both read the folder the same way.
 *
 * Reports: one current LIP per landscape = the file in
 *   "Landscape report - final/New updated reports/" if present, otherwise the
 *   one in "Landscape report - final/Report as on 25/08/2026/".
 * Sheets: "5.2 data - final/Live Google Sheets/<Landscape>" (tab "Data").
 * Everything else in the folder (snapshots, backups) is ignored.
 */

export const FILE_NAME_TO_SLUG: Record<string, string> = {
  ahwa: "ahwa", chitrakonda: "chitrakonda", dantewada: "dantewada", dharashiv: "dharashiv",
  khasi: "khatarshnong-laitkroh", khatarshnong: "khatarshnong-laitkroh",
  mau: "mau", patharpratima: "patharpratima", patratu: "patratu", rajnagar: "rajnagar", vempalli: "vempalli",
};

export const slugOf = (name: string): string | undefined =>
  FILE_NAME_TO_SLUG[name.trim().split(/[\s_]/)[0].toLowerCase()];

export type ReportPlan = { slug: string; current: DriveFile; baseline?: DriveFile; isRevision: boolean };
export type SheetPlan = { slug: string; file: DriveFile };

const REPORTS = "Landscape report - final";
const REVISED = "New updated reports";
const AUGUST = "Report as on 25/08/2026";
const SHEETS_PARENT = "5.2 data - final";
/** Landscape factsheets: Final folder / "Landscape factsheets - final" / <Landscape> factsheet.docx */
const FACTSHEETS = "Landscape factsheets - final";
const LIVE_SHEETS = "Live Google Sheets";

/** Exact folder chain under the root: ["Final folder", a, b] -> [a, b]. */
const under = (f: DriveFile) => f.folders.slice(1);
const inFolder = (f: DriveFile, ...chain: string[]) => {
  const u = under(f);
  return u.length === chain.length && chain.every((c, i) => u[i] === c);
};
/**
 * A report file name: a known landscape name (a key of FILE_NAME_TO_SLUG) then
 * only "LIP" or "[DD-MM-YYYY] Report", separated by spaces or underscores, with
 * optional trailing underscores and ".docx". Nothing else in between, so an
 * oddly named file ("Patratu draft LIP", "Notes LIP") can never be taken as a
 * landscape's report. E.g. "Dantewada_LIP", "Patratu LIP_",
 * "Vempalli  25-08-2026 Report.docx".
 */
const REPORT_NAME = new RegExp(
  `^(?:${Object.keys(FILE_NAME_TO_SLUG).join("|")})[\\s_]+(?:LIP|(?:\\d{1,2}-\\d{1,2}-\\d{4}[\\s_]+)?Report)_*(?:\\.docx)?$`,
  "i",
);

/**
 * A factsheet file name: a known landscape name (or the "Vemaplli" spelling
 * used for Vempalli's file) then only "factsheet", with an optional "_vf",
 * trailing underscores and ".docx". E.g. "Patratu_Factsheet_vf.docx",
 * "Mau Factsheet_vf.docx", "Dharashiv Factsheet_.docx".
 */
const FACTSHEET_ALIASES: Record<string, string> = { vemaplli: "vempalli" };
const FACTSHEET_NAME = new RegExp(
  `^(${[...Object.keys(FILE_NAME_TO_SLUG), ...Object.keys(FACTSHEET_ALIASES)].join("|")})[\\s_]+fact[\\s-]?sheet(?:_vf)?_*(?:\\.docx)?$`,
  "i",
);

/** The landscape a factsheet file name belongs to, or undefined. Exported for tests. */
export function factsheetSlug(name: string): string | undefined {
  const m = FACTSHEET_NAME.exec(name.trim());
  if (!m) return undefined;
  const k = m[1].toLowerCase();
  return FILE_NAME_TO_SLUG[k] ?? FILE_NAME_TO_SLUG[FACTSHEET_ALIASES[k] ?? ""];
}

/** True when a file name is a landscape report name (trimmed). Exported for tests. */
export const isReportName = (name: string): boolean => REPORT_NAME.test(name.trim());

export type FactsheetPlan = { slug: string; file: DriveFile };

export function planFinalFolder(files: DriveFile[]): { reports: ReportPlan[]; sheets: SheetPlan[]; factsheets: FactsheetPlan[]; unmatched: string[] } {
  const unmatched: string[] = [];
  const reports = new Map<string, ReportPlan>();
  for (const f of files) {
    const isRevision = inFolder(f, REPORTS, REVISED);
    if (!isRevision && !inFolder(f, REPORTS, AUGUST)) continue;
    if (f.mimeType !== DOCX && f.mimeType !== GOOGLE_DOC) continue;
    const slug = slugOf(f.name);
    if (!slug || !isReportName(f.name)) { unmatched.push(f.path); continue; }
    const p = reports.get(slug);
    if (!p) reports.set(slug, { slug, current: f, isRevision });
    else if (isRevision && !p.isRevision) reports.set(slug, { slug, current: f, baseline: p.current, isRevision: true });
    else if (!isRevision && p.isRevision) reports.set(slug, { ...p, baseline: f });
    else if (new Date(f.modifiedTime) > new Date(p.current.modifiedTime)) reports.set(slug, { ...p, current: f }); // two files in the same folder: newest wins
  }
  const sheets: SheetPlan[] = [];
  for (const f of files) {
    if (!inFolder(f, SHEETS_PARENT, LIVE_SHEETS) || f.mimeType !== GOOGLE_SHEET) continue;
    const slug = slugOf(f.name);
    if (slug) sheets.push({ slug, file: f });
    else unmatched.push(f.path);
  }
  const factsheets = new Map<string, FactsheetPlan>();
  for (const f of files) {
    if (!inFolder(f, FACTSHEETS) || (f.mimeType !== DOCX && f.mimeType !== GOOGLE_DOC)) continue;
    const slug = factsheetSlug(f.name);
    if (!slug) { unmatched.push(f.path); continue; }
    const cur = factsheets.get(slug);
    if (!cur || new Date(f.modifiedTime) > new Date(cur.file.modifiedTime)) factsheets.set(slug, { slug, file: f });
  }
  return {
    reports: [...reports.values()].sort((a, b) => a.slug.localeCompare(b.slug)),
    sheets: sheets.sort((a, b) => a.slug.localeCompare(b.slug)),
    factsheets: [...factsheets.values()].sort((a, b) => a.slug.localeCompare(b.slug)),
    unmatched,
  };
}

export function versionLabel(p: ReportPlan): string {
  const d = new Date(p.current.modifiedTime).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  return p.isRevision ? `Revised ${d}` : under(p.current)[1] === AUGUST ? "Report as on 25 Aug 2026" : `Updated ${d}`;
}
