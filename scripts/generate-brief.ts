import { config } from "dotenv";

/**
 * Generate (or refresh) landscape briefs on the live CAT database, or the dev
 * branch with --dev. Skips a landscape whose brief is current unless --force
 * (a brief goes stale when its report or the published Phase 1 figures change).
 *
 *   npx tsx scripts/generate-brief.ts --only=patratu [--force] [--dev]
 *   npx tsx scripts/generate-brief.ts --all [--dev]
 */
config({ path: ".env.local", quiet: true });
const envName = process.argv.includes("--dev") ? "DATABASE_URL_DEV" : "DATABASE_URL_CAT";
if (!process.env[envName]) throw new Error(`${envName} is not set`);
process.env.DATABASE_URL = process.env[envName];

(async () => {
  const { LANDSCAPES } = await import("../lib/data/landscapes");
  const { generateBrief } = await import("../lib/briefs/generate");
  const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
  if (!only && !process.argv.includes("--all")) throw new Error("Pass --only=<slug>[,<slug>] or --all");
  const slugs = only ?? Object.keys(LANDSCAPES);
  let spent = 0;
  for (const slug of slugs) {
    const t = Date.now();
    const r = await generateBrief(slug, { force: process.argv.includes("--force") });
    if (r.error) { console.log(`- ${slug}: ${r.error}`); continue; }
    if (!r.cached) spent += r.costUsd ?? 0;
    console.log(`✓ ${slug}: ${r.cached ? "already current" : `written, $${(r.costUsd ?? 0).toFixed(3)}, ${Math.round((Date.now() - t) / 1000)}s`}`);
  }
  console.log(`Total spent: $${spent.toFixed(3)}`);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
