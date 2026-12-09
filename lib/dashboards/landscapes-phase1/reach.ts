import { listTree, readSheetValues, GOOGLE_SHEET } from "@/lib/ingest/drive";
import { parseInterventionSheet } from "@/lib/ingest/sheets";
import type { SheetData } from "./sheet";

/**
 * Reach (households, hectares, animals per cost line) is only in the ten
 * per-landscape "Live Google Sheets", not in the Phase 1 sheet. They are read
 * with the Phase 1 sheet, matched line by line on S. No, and refused unless each
 * landscape's lines and totals agree with the Phase 1 sheet.
 */
export const LIVE_SHEETS_FOLDER_ID = (process.env.DRIVE_LIVE_SHEETS_FOLDER_ID ?? "").trim() || "1ty0oj3jw7AmZKD6umLV-JJHHhIsE_v0e";

/** Per line: households, hectares and animals in Phase 1 and Phase 2 (null when the sheet leaves it blank). */
export type ReachLine = { h1: number | null; h2: number | null; ha1: number | null; ha2: number | null; a1: number | null; a2: number | null };
export type Reach = {
  folderId: string;
  /** Per landscape (sheet name): the live sheet it came from and what was checked. */
  landscapes: Record<string, { file: string; lines: number; total: number; phase1: number }>;
  /** Keyed by reachKey(landscape, S. No). */
  lines: Record<string, ReachLine>;
};

export class ReachMismatchError extends Error {}

export const reachKey = (landscape: string, sNo: unknown) => `${landscape}|${String(sNo ?? "").trim()}`;

const TOLERANCE = 100; // rupees: the two sheets round Phase 1 amounts differently by a few paise per line

/** Read the live sheets and check them against the Phase 1 sheet's Data tab. Throws, naming each landscape that doesn't match. */
export async function fetchReach(d: SheetData): Promise<Reach> {
  const files = (await listTree(LIVE_SHEETS_FOLDER_ID, "Live Google Sheets")).filter((f) => f.mimeType === GOOGLE_SHEET);
  const byName = new Map(files.map((f) => [f.name.trim().toLowerCase(), f]));
  const want = [...new Set(d.lines.rows.map((r) => String(r.Landscape)))];
  const problems: string[] = [];
  const reach: Reach = { folderId: LIVE_SHEETS_FOLDER_ID, landscapes: {}, lines: {} };

  for (const name of want) {
    const file = byName.get(name.toLowerCase());
    if (!file) { problems.push(`${name}: no live sheet named "${name}" in the Live Google Sheets folder`); continue; }
    let live;
    try {
      live = parseInterventionSheet(await readSheetValues(file.id, "Data"));
    } catch (e) {
      problems.push(`${name}: the live sheet couldn't be read (${(e as Error).message})`);
      continue;
    }
    const mine = d.lines.rows.filter((r) => String(r.Landscape) === name);
    const liveBySno = new Map(live.map((r) => [String(r.s_no ?? ""), r]));
    const sum = (xs: number[]) => xs.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
    const pTotal = sum(mine.map((r) => Number(r["Total Cost (Rs)"] || 0)));
    const pPhase1 = sum(mine.map((r) => Number(r["Phase 1 Cost (Rs)"] || 0)));
    const lTotal = sum(live.map((r) => Number(r.totals.cost ?? 0)));
    const lPhase1 = sum(live.map((r) => Number(r.phase1.cost ?? 0)));
    const missing = mine.filter((r) => !liveBySno.has(String(r["S. No"] ?? "").trim())).map((r) => r["S. No"]);
    const why: string[] = [];
    if (live.length !== mine.length) why.push(`${live.length} lines in the live sheet, ${mine.length} in the Phase 1 sheet`);
    if (missing.length) why.push(`S. No ${missing.slice(0, 5).join(", ")}${missing.length > 5 ? "…" : ""} not in the live sheet`);
    if (Math.abs(lTotal - pTotal) > TOLERANCE) why.push(`7-year total Rs ${(lTotal / 1e7).toFixed(2)} cr in the live sheet, Rs ${(pTotal / 1e7).toFixed(2)} cr in the Phase 1 sheet`);
    if (Math.abs(lPhase1 - pPhase1) > TOLERANCE) why.push(`Phase 1 Rs ${(lPhase1 / 1e7).toFixed(2)} cr in the live sheet, Rs ${(pPhase1 / 1e7).toFixed(2)} cr in the Phase 1 sheet`);
    if (why.length) { problems.push(`${name}: ${why.join("; ")}`); continue; }

    reach.landscapes[name] = { file: file.name, lines: live.length, total: lTotal, phase1: lPhase1 };
    for (const r of mine) {
      const l = liveBySno.get(String(r["S. No"] ?? "").trim())!;
      const nn = (v: unknown) => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));
      reach.lines[reachKey(name, r["S. No"])] = {
        h1: nn(l.phase1.households), h2: nn(l.phase2.households),
        ha1: nn(l.phase1.hectares), ha2: nn(l.phase2.hectares),
        a1: nn(l.phase1.animals), a2: nn(l.phase2.animals),
      };
    }
  }
  if (problems.length) {
    throw new ReachMismatchError(`The live landscape sheets don't match the Phase 1 sheet, so nothing was loaded. ${problems.join(". ")}.`);
  }
  return reach;
}

/** Sum reach for a set of lines of one landscape. */
export function sumReach(reach: Reach | null | undefined, landscape: string, sNos: unknown[]) {
  const t = { h1: 0, h2: 0, ha1: 0, ha2: 0, a1: 0, a2: 0 };
  if (!reach) return t;
  for (const s of sNos) {
    const x = reach.lines[reachKey(landscape, s)];
    if (!x) continue;
    t.h1 += x.h1 ?? 0; t.h2 += x.h2 ?? 0; t.ha1 += x.ha1 ?? 0; t.ha2 += x.ha2 ?? 0; t.a1 += x.a1 ?? 0; t.a2 += x.a2 ?? 0;
  }
  return t;
}
