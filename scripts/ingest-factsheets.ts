import { config } from "dotenv";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

/**
 * Load the landscape factsheets (.docx) from a folder into Ask's library on the
 * LIVE CAT database: one current factsheet per landscape; a new file replaces
 * the old version and its passages. The nightly Drive sync does the same for
 * files in Final folder / "Landscape factsheets - final".
 *
 *   npx tsx scripts/ingest-factsheets.ts "<folder>" [--dry-run]
 *
 * Not for the dev database: dev and live share the same file storage (R2).
 */
config({ path: ".env.local", quiet: true });
if (!process.env.DATABASE_URL_CAT) throw new Error("DATABASE_URL_CAT is not set");
process.env.DATABASE_URL = process.env.DATABASE_URL_CAT;
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

(async () => {
  const folder = process.argv[2];
  const dryRun = process.argv.includes("--dry-run");
  if (!folder) throw new Error('Usage: ingest-factsheets.ts "<folder>" [--dry-run]');
  const { factsheetSlug } = await import("../lib/ingest/plan");
  const { parseDocx } = await import("../lib/ingest/docx");
  const { checkFactsheetLandscape, ingestFactsheet } = await import("../lib/ingest/factsheets");
  const names = (await readdir(folder)).filter((n) => n.toLowerCase().endsWith(".docx") && !n.startsWith("~$")).sort();
  let cost = 0;
  for (const n of names) {
    const slug = factsheetSlug(n);
    if (!slug) {
      console.log(`? ${n}: not a factsheet name, skipped`);
      continue;
    }
    const file = path.join(folder, n);
    const bytes = new Uint8Array(await readFile(file));
    const modifiedTime = (await stat(file)).mtime.toISOString();
    try {
      if (dryRun) {
        const parsed = await parseDocx(bytes);
        const blockText = parsed.blocks.map((b) => (b.kind === "table" ? b.rows.flat().join(" ") : b.text));
        const text = blockText.join(" ");
        checkFactsheetLandscape(slug, blockText.slice(0, 3), text);
        console.log(`✓ ${n} → ${slug}: ${parsed.blocks.length} blocks (dry run, nothing saved)`);
        continue;
      }
      const r = await ingestFactsheet({ slug, bytes, fileName: n, mime: DOCX, modifiedTime, log: (m) => console.log(m) });
      cost += r.costUsd;
      console.log(r.skipped ? `= ${n} → ${slug}: already in the library` : `✓ ${n} → ${slug}: v${r.versionNo}, ${r.chunks} passages, $${r.costUsd.toFixed(3)}`);
    } catch (e) {
      console.log(`✗ ${n} → ${slug}: ${(e as Error).message}`);
    }
  }
  if (!dryRun) console.log(`Total: $${cost.toFixed(3)}`);
  process.exit(0);
})().catch((e) => {
  console.error("FAILED:", e.message);
  process.exit(1);
});
