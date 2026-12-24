import type { BudgetLine, BudgetSummary, LandscapeInsights } from "@/lib/db/landscape-kb";
import { getPublishedSnapshot, loadPublished } from "./snapshot";
import { reachKey } from "./reach";
import { SHEET_TO_SLUG, type LineRow } from "./sheet";

/**
 * The landscape budget functions the public pages, the brief PDF and Ask use
 * (budgetSummary, landscapeInsights, listBudgetLines in lib/db/landscape-kb.ts),
 * answered from the published Phase 1 snapshot. Costs are 7-year totals from the
 * All-Landscape Phase 1 sheet; reach (households, hectares, animals) is Phase 1 +
 * Phase 2 from the live landscape sheets, matched line by line. Each returns null
 * when no snapshot is published or it doesn't cover the landscape, and the caller
 * then falls back to the older tables.
 */

type Line = { r: LineRow; reach: { h: number; ha: number; a: number } | null };

async function linesFor(slug: string): Promise<Line[] | null> {
  // The cached reader needs the Next.js server; scripts read the database directly. A database error is passed on:
  // treating it as "no snapshot" would put the older figures on a page that is then saved.
  const snap = await getPublishedSnapshot().catch(() => loadPublished());
  if (!snap) return null;
  const mine = snap.data.lines.rows.filter((r) => SHEET_TO_SLUG[String(r.Landscape)] === slug);
  if (!mine.length) return null;
  return mine.map((r) => {
    const x = snap.reach?.lines[reachKey(String(r.Landscape), r["S. No"])];
    return { r, reach: x ? { h: (x.h1 ?? 0) + (x.h2 ?? 0), ha: (x.ha1 ?? 0) + (x.ha2 ?? 0), a: (x.a1 ?? 0) + (x.a2 ?? 0) } : null };
  });
}

const n = (r: LineRow, k: string) => Number(r[k] || 0);
const themeNo = (t: string) => parseInt(t.replace(/^\D+/, ""), 10) || 999;

export async function snapshotBudgetSummary(slug: string): Promise<BudgetSummary | null> {
  const lines = await linesFor(slug);
  if (!lines) return null;
  const sum = (k: string) => lines.reduce((t, l) => t + n(l.r, k), 0);
  const cats = new Map<string, { category: string; total: number; investment: number }>();
  const pkgs = new Map<string, { package: string; total: number; investment: number }>();
  for (const { r } of lines) {
    const c = String(r.Category || "Uncategorised");
    const x = cats.get(c) ?? { category: c, total: 0, investment: 0 };
    x.total += n(r, "Total Cost (Rs)"); x.investment += n(r, "Total Investment Required (Rs)");
    cats.set(c, x);
    const t = String(r["Thematic Investment"] || "Unassigned");
    const y = pkgs.get(t) ?? { package: t, total: 0, investment: 0 };
    y.total += n(r, "Total Cost (Rs)"); y.investment += n(r, "Total Investment Required (Rs)");
    pkgs.set(t, y);
  }
  return {
    totalCostInr: sum("Total Cost (Rs)"),
    govtInr: sum("Total Govt (Rs)"),
    communityInr: sum("Total Community (Rs)"),
    investmentRequiredInr: sum("Total Investment Required (Rs)"),
    // The sheet doesn't split investment required into grants, returnable grants, outcome finance and debt
    // over the 7-year plan; Phase 1 financing shares come from its Dashboard tab instead.
    grantsInr: 0, returnableGrantInr: 0, outcomeFinanceInr: 0, debtInr: 0,
    byCategory: [...cats.values()].sort((a, b) => b.total - a.total),
    byPackage: [...pkgs.values()].sort((a, b) => themeNo(a.package) - themeNo(b.package)),
  };
}

export async function snapshotInsights(slug: string): Promise<LandscapeInsights | null> {
  const lines = await linesFor(slug);
  if (!lines) return null;
  const sum = (k: string) => lines.reduce((t, l) => t + n(l.r, k), 0);
  const reachSum = (f: "h" | "ha" | "a", ls = lines) => ls.reduce((t, l) => t + (l.reach?.[f] ?? 0), 0);
  const cats = new Map<string, Line[]>();
  const themes = new Map<string, number>();
  for (const l of lines) {
    const c = String(l.r.Category || "Uncategorised");
    cats.set(c, [...(cats.get(c) ?? []), l]);
    const t = String(l.r["Thematic Investment"] || "Unassigned");
    themes.set(t, (themes.get(t) ?? 0) + n(l.r, "Total Cost (Rs)"));
  }
  return {
    totals: {
      total: sum("Total Cost (Rs)"), govt: sum("Total Govt (Rs)"), community: sum("Total Community (Rs)"),
      investment: sum("Total Investment Required (Rs)"),
      grants: 0, returnable: 0, outcome: 0, debt: 0,
      householdEngagements: reachSum("h"), hectares: reachSum("ha"), animals: reachSum("a"),
      lineCount: lines.length,
    },
    byCategory: [...cats].map(([category, ls]) => ({
      category,
      total: ls.reduce((t, l) => t + n(l.r, "Total Cost (Rs)"), 0),
      investment: ls.reduce((t, l) => t + n(l.r, "Total Investment Required (Rs)"), 0),
      householdEngagements: reachSum("h", ls), hectares: reachSum("ha", ls), lines: ls.length,
    })).sort((a, b) => b.total - a.total),
    byPackage: [...themes].map(([pkg, total]) => ({ package: pkg, total })).sort((a, b) => themeNo(a.package) - themeNo(b.package)),
    lines: lines.map((l) => ({
      category: String(l.r.Category || "") || null, intervention: String(l.r["Sub Intervention"] || "") || null,
      package: String(l.r["Thematic Investment"] || "") || null,
      total: n(l.r, "Total Cost (Rs)"), investment: n(l.r, "Total Investment Required (Rs)"),
      households: l.reach?.h ?? 0, hectares: l.reach?.ha ?? 0,
    })),
  };
}

export async function snapshotBudgetLines(slug: string): Promise<BudgetLine[] | null> {
  const lines = await linesFor(slug);
  if (!lines) return null;
  const s = (v: unknown) => (v == null || v === "" ? null : String(v));
  return lines.map(({ r, reach }) => ({
    id: `${slug}:${r["S. No"]}`,
    category: s(r.Category), categoryNo: null, intervention: s(r["Sub Intervention"]), subintervention: s(r["Sub Intervention"]),
    package: s(r["Thematic Investment"]),
    capitalCostInr: null, recurringCostInr: null, years: null, perUnitCostInr: null, units: null,
    totalCostInr: s(r["Total Cost (Rs)"]), govtInr: s(r["Total Govt (Rs)"]), communityInr: s(r["Total Community (Rs)"]),
    investmentRequiredInr: s(r["Total Investment Required (Rs)"]),
    grantsInr: null, returnableGrantInr: null, outcomeFinanceInr: null, debtInr: null,
    impactHouseholds: reach ? String(reach.h) : null, impactHectares: reach ? String(reach.ha) : null, impactAnimals: reach ? String(reach.a) : null,
    climateTag: s(r.Climate), equityTag: s(r.Equity), genderTag: s(r.Gender), economicTag: s(r["Economic Purpose"]),
  }));
}
