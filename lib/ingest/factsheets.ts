import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { LANDSCAPES } from "@/lib/data/landscapes";
import { parseDocx } from "./docx";
import { ingestDocumentVersion, type IngestResult } from "./pipeline";
import { checkFactsheetLandscape } from "./factsheet-check";

export { checkFactsheetLandscape, WrongLandscapeError } from "./factsheet-check";

/**
 * Landscape factsheets in Ask's library: one current "profile" document per
 * landscape, from Drive (Final folder / "Landscape factsheets - final") or the
 * reload script. A new file replaces the old version and its passages.
 */

export async function ingestFactsheet(opts: {
  slug: string;
  bytes: Uint8Array;
  fileName: string;
  mime: string;
  modifiedTime: string;
  drive?: { fileId: string; path: string; modifiedTime: string; md5?: string | null };
  runId?: string | null;
  log?: (m: string) => void;
}): Promise<IngestResult & { retired: number }> {
  const p = LANDSCAPES[opts.slug];
  if (!p) throw new Error(`Unknown landscape ${opts.slug}`);
  const parsed = await parseDocx(opts.bytes);
  const blockText = parsed.blocks.map((b) => (b.kind === "table" ? b.rows.flat().join(" ") : b.text));
  const text = blockText.join(" ");
  checkFactsheetLandscape(opts.slug, blockText.slice(0, 3), text);
  // A Drive copy supersedes a factsheet loaded by hand for the same landscape:
  // one current factsheet per landscape, whatever its source.
  const retire = opts.drive
    ? (await db.execute(sql`
        SELECT id FROM "cat".documents
        WHERE landscape_slug = ${opts.slug} AND doc_type = 'profile' AND source = 'manual'`) as unknown as { rows: { id: string }[] }).rows.map((r) => r.id)
    : [];
  const d = new Date(opts.modifiedTime);
  const label = `Factsheet, ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;
  const res = await ingestDocumentVersion({
    landscapeSlug: opts.slug,
    landscapeName: p.name,
    title: `${p.name} landscape factsheet`,
    docType: "profile",
    versionLabel: label,
    publishedOn: opts.modifiedTime.slice(0, 10),
    bytes: opts.bytes,
    mime: opts.mime,
    fileName: opts.fileName,
    drive: opts.drive,
    parsed,
    runId: opts.runId ?? null,
    log: opts.log,
    retireDocumentIds: retire,
  });
  return Object.assign(res, { retired: res.skipped ? 0 : retire.length });
}
