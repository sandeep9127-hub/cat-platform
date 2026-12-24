import { refreshPublic } from "@/lib/cache/public";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { CATEGORY_SLUGS } from "@/lib/data/categories";
import { PRINCIPLES } from "@/lib/data/principles";
import { STATE_CODES } from "@/lib/solutions/states";
import { DOC_KEY_RE } from "@/lib/solutions/proof";
import { geocodeState, safeHttpUrl, slugify, type FactSheet } from "@/lib/factsheet/generate";

type R<T> = { rows: T[] };
const q = async <T,>(s: ReturnType<typeof sql>) => ((await db.execute(s)) as unknown as R<T>).rows;

/** A photo a contributor uploaded. `key` is an R2 object key we generated. */
export type SolutionImage = { key: string; caption: string; credit: string; alt: string };
export type SolutionSource = { url: string; note: string };
/** A PDF or Word report the contributor uploaded as proof (private; editors only). */
export type SolutionDoc = { key: string; name: string; note: string };
export type SolutionPayload = {
  title: string;
  oneLiner: string;
  summary: string;
  themes: string[];
  stateCode: string;
  district: string;
  latitude: number | null;
  longitude: number | null;
  leadOrganisation: string;
  implementers: string[];
  funders: string[];
  startYear: number | null;
  scaleBand: string | null;
  metrics: { label: string; value: string; sourceUrl: string }[];
  outcomes: { claim: string; figure: string; sourceUrl: string }[];
  insight: { whatsWorking: string; whyItMatters: string; whatsNext: string };
  principles: string[];
  sources: SolutionSource[];
  documents: SolutionDoc[];
  images: SolutionImage[];
};
export type Contributor = { name: string; email: string; organisation: string };

export type ClaimCheck = { claim: string; status: "supported" | "contradicted" | "not_found"; source: string | null; quote: string | null };
export type Verification = {
  confidence: number; // 0..1
  mode: "proof" | "search" | "none";
  claims: ClaimCheck[];
  sourcesUsed: { url: string; ok: boolean; note?: string }[];
  summary: string;
  at: string;
};

export type SubmissionRow = {
  id: string;
  status: "pending" | "approved" | "rejected";
  payload: SolutionPayload;
  contributor: Contributor;
  verification: Verification | null;
  created_at: string;
  decided_at: string | null;
  decided_by: string | null;
  fact_sheet_slug: string | null;
  reject_reason: string | null;
};

/** True when a person must tick "approve anyway": no check, 70% or less, any contradiction, or an unconfirmed core claim. */
export function isWeak(v: Verification | null): boolean {
  if (!v) return true;
  if (v.confidence <= 0.7) return true;
  if (v.claims.some((c) => c.status === "contradicted")) return true;
  return v.claims.slice(0, 3).some((c) => c.status !== "supported");
}

let ensured: Promise<void> | null = null;
/** Create the table (and the images column) on first use; safe to repeat. */
export function ensureSolutionTables(): Promise<void> {
  ensured ??= (async () => {
    await db.execute(sql`CREATE TABLE IF NOT EXISTS "cat".solution_submissions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      status text NOT NULL DEFAULT 'pending',
      payload jsonb NOT NULL,
      contributor jsonb NOT NULL,
      verification jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      decided_at timestamptz,
      decided_by text,
      fact_sheet_slug text,
      reject_reason text
    )`);
    await db.execute(sql`CREATE TABLE IF NOT EXISTS "cat".solution_uploads (
      key text PRIMARY KEY,
      created_at timestamptz NOT NULL DEFAULT now()
    )`);
    await db.execute(sql`ALTER TABLE "cat".solution_factsheets ADD COLUMN IF NOT EXISTS images jsonb NOT NULL DEFAULT '[]'::jsonb`);
  })().catch((e) => { ensured = null; throw e; });
  return ensured;
}

const s = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");
const long = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown, n: number, max: number) =>
  Array.isArray(v) ? v.map((x) => s(x, max)).filter(Boolean).slice(0, n) : [];
const num = (v: unknown) => { const n = Number(v); return v !== "" && v != null && Number.isFinite(n) ? n : null; };

export const IMAGE_KEY_RE = /^solutions\/uploads\/[a-f0-9-]{36}\.webp$/;
export const SCALE_BANDS = ["pilot", "block", "district", "multi_district", "state", "multi_state", "national"];

/** Turn untrusted form JSON into a clean payload, or say what is missing. */
export function parsePayload(body: Record<string, unknown>): { ok: true; payload: SolutionPayload } | { ok: false; error: string } {
  const title = s(body.title, 160);
  const oneLiner = s(body.oneLiner, 220);
  const summary = long(body.summary, 1500);
  const stateCode = s(body.stateCode, 2).toUpperCase();
  const lead = s(body.leadOrganisation, 200);
  if (!title) return { ok: false, error: "Give the solution a name." };
  if (!oneLiner) return { ok: false, error: "Add a one-line description." };
  if (summary.length < 60) return { ok: false, error: "Describe what it is in a few sentences (at least 60 characters)." };
  if (!lead) return { ok: false, error: "Name the lead organisation." };
  if (!STATE_CODES.has(stateCode)) return { ok: false, error: "Choose the state." };
  const themes = list(body.themes, 3, 60).filter((t) => CATEGORY_SLUGS.includes(t));
  if (!themes.length) return { ok: false, error: "Choose at least one theme." };

  const sources: SolutionSource[] = (Array.isArray(body.sources) ? body.sources : [])
    .slice(0, 8)
    .flatMap((x) => {
      const o = x as Record<string, unknown>;
      const url = safeHttpUrl(typeof o?.url === "string" ? o.url.trim() : "");
      return url ? [{ url, note: s(o.note, 240) }] : [];
    });
  const documents: SolutionDoc[] = (Array.isArray(body.documents) ? body.documents : []).slice(0, 3).flatMap((x) => {
    const o = x as Record<string, unknown>;
    const key = s(o?.key, 80);
    return DOC_KEY_RE.test(key) ? [{ key, name: s(o.name, 120).replace(/[^\w .()-]/g, "") || "Uploaded report", note: s(o.note, 240) }] : [];
  });
  const principles = list(body.principles, 13, 60).filter((p) => PRINCIPLES.some((x) => x.slug === p));
  const images: SolutionImage[] = (Array.isArray(body.images) ? body.images : []).slice(0, 6).flatMap((x) => {
    const o = x as Record<string, unknown>;
    const key = s(o?.key, 80);
    return IMAGE_KEY_RE.test(key) ? [{ key, caption: s(o.caption, 200), credit: s(o.credit, 120), alt: s(o.alt, 200) }] : [];
  });
  if (images.some((i) => !i.credit)) return { ok: false, error: "Add a credit (who took the photo) for every image." };

  const year = num(body.startYear);
  const lat = num(body.latitude), lon = num(body.longitude);
  return {
    ok: true,
    payload: {
      title, oneLiner, summary, themes, stateCode,
      district: s(body.district, 120),
      latitude: lat != null && lat >= 6 && lat <= 38 ? lat : null,
      longitude: lon != null && lon >= 67 && lon <= 98 ? lon : null,
      leadOrganisation: lead,
      implementers: list(body.implementers, 10, 160),
      funders: list(body.funders, 10, 160),
      startYear: year && year >= 1900 && year <= new Date().getFullYear() ? Math.round(year) : null,
      scaleBand: SCALE_BANDS.includes(s(body.scaleBand, 20)) ? s(body.scaleBand, 20) : null,
      metrics: (Array.isArray(body.metrics) ? body.metrics : []).slice(0, 4).flatMap((x) => {
        const o = x as Record<string, unknown>;
        return s(o?.label, 100) && s(o?.value, 40)
          ? [{ label: s(o.label, 100), value: s(o.value, 40), sourceUrl: safeHttpUrl(typeof o.sourceUrl === "string" ? o.sourceUrl : "") ?? "" }]
          : [];
      }),
      outcomes: (Array.isArray(body.outcomes) ? body.outcomes : []).slice(0, 6).flatMap((x) => {
        const o = x as Record<string, unknown>;
        return s(o?.claim, 300)
          ? [{ claim: s(o.claim, 300), figure: s(o.figure, 60), sourceUrl: safeHttpUrl(typeof o.sourceUrl === "string" ? o.sourceUrl : "") ?? "" }]
          : [];
      }),
      // No "what's hard" field: fact sheets never critique anyone.
      insight: { whatsWorking: long(body.whatsWorking, 400), whyItMatters: long(body.whyItMatters, 400), whatsNext: long(body.whatsNext, 400) },
      principles, sources, documents, images,
    },
  };
}

export function parseContributor(body: Record<string, unknown>): { ok: true; c: Contributor } | { ok: false; error: string } {
  const name = s(body.contributorName, 120);
  const email = s(body.contributorEmail, 200).toLowerCase();
  if (!name) return { ok: false, error: "Add your name." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: "Add a valid email so we can reach you." };
  return { ok: true, c: { name, email, organisation: s(body.contributorOrganisation, 160) } };
}

export async function insertSolutionSubmission(payload: SolutionPayload, c: Contributor): Promise<string> {
  await ensureSolutionTables();
  const rows = await q<{ id: string }>(sql`
    INSERT INTO "cat".solution_submissions (payload, contributor)
    VALUES (${JSON.stringify(payload)}::jsonb, ${JSON.stringify(c)}::jsonb) RETURNING id`);
  return rows[0].id;
}

export async function setVerification(id: string, v: Verification): Promise<void> {
  await db.execute(sql`UPDATE "cat".solution_submissions SET verification = ${JSON.stringify(v)}::jsonb WHERE id = ${id}::uuid`);
}

export async function listSolutionSubmissions(status: "pending" | "approved" | "rejected" | "all" = "pending"): Promise<SubmissionRow[]> {
  await ensureSolutionTables();
  return q<SubmissionRow>(sql`SELECT * FROM "cat".solution_submissions
    WHERE (${status} = 'all' OR status = ${status}) ORDER BY created_at DESC LIMIT 200`);
}
export async function getSolutionSubmission(id: string): Promise<SubmissionRow | null> {
  await ensureSolutionTables();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return (await q<SubmissionRow>(sql`SELECT * FROM "cat".solution_submissions WHERE id = ${id}::uuid`))[0] ?? null;
}
export async function countPendingSolutions(): Promise<number> {
  await ensureSolutionTables();
  return (await q<{ n: number }>(sql`SELECT count(*)::int n FROM "cat".solution_submissions WHERE status='pending'`))[0].n;
}

export async function rejectSolutionSubmission(id: string, by: string, reason: string): Promise<boolean> {
  const r = await q<{ id: string }>(sql`UPDATE "cat".solution_submissions
    SET status='rejected', decided_at=now(), decided_by=${by}, reject_reason=${reason.slice(0, 500)}
    WHERE id=${id}::uuid AND status='pending' RETURNING id`);
  return r.length > 0;
}

async function freeSlug(base: string): Promise<string> {
  const root = slugify(base) || "solution";
  for (let i = 0; i < 20; i++) {
    const slug = i === 0 ? root : `${root}-${i + 1}`;
    const hit = await q<{ slug: string }>(sql`SELECT slug FROM "cat".solution_factsheets WHERE slug=${slug}`);
    if (!hit.length) return slug;
  }
  return `${root}-${Date.now()}`;
}

/**
 * Publish an approved submission as a fact sheet. Only claims an editor has
 * seen go out; contributor sources become the citations, labelled as such.
 */
export async function publishSolutionSubmission(sub: SubmissionRow, by: string): Promise<{ slug: string }> {
  const p = sub.payload;
  const slug = await freeSlug(p.title);
  const geo = p.latitude != null && p.longitude != null ? { lat: p.latitude, lon: p.longitude } : geocodeState(p.stateCode, slug);
  const primary = p.sources[0] ?? null;
  const confidence = sub.verification?.confidence ?? 0;
  const sheet: FactSheet = {
    slug, title: p.title, one_liner: p.oneLiner, summary: p.summary,
    state_code: p.stateCode, district: p.district || null, latitude: geo.lat, longitude: geo.lon,
    themes: p.themes, scale_band: p.scaleBand, lead_organisation: p.leadOrganisation,
    implementers: p.implementers, funders: p.funders, principle_alignment: p.principles, start_year: p.startYear,
    metrics: p.metrics.filter((m) => m.sourceUrl).map((m) => ({ label: m.label, value: m.value, source_url: m.sourceUrl })),
    insight: { whats_working: p.insight.whatsWorking || null, whats_hard: null, why_it_matters: p.insight.whyItMatters || null, whats_next: p.insight.whatsNext || null },
    outcomes: p.outcomes.filter((o) => o.sourceUrl).map((o) => ({ claim: o.claim, figure: o.figure || null, source_url: o.sourceUrl })),
    citations: p.sources.map((x) => ({ url: x.url, passage: x.note || "Source supplied by the contributor." })),
    source_name: primary ? new URL(primary.url).hostname.replace(/^www\./, "") : null,
    source_url: primary?.url ?? null,
    confidence,
  };
  await ensureSolutionTables();
  await db.execute(sql`
    INSERT INTO "cat".solution_factsheets
      (slug, title, one_liner, summary, state_code, district, latitude, longitude, themes, scale_band,
       lead_organisation, implementers, funders, principle_alignment, start_year, metrics, insight, fields,
       outcomes, citations, source_name, source_url, confidence, verified, status, provenance, images, updated_at)
    VALUES (${sheet.slug}, ${sheet.title}, ${sheet.one_liner}, ${sheet.summary}, ${sheet.state_code}, ${sheet.district},
      ${sheet.latitude}, ${sheet.longitude}, ${JSON.stringify(sheet.themes)}::jsonb, ${sheet.scale_band},
      ${sheet.lead_organisation}, ${JSON.stringify(sheet.implementers)}::jsonb, ${JSON.stringify(sheet.funders)}::jsonb,
      ${JSON.stringify(sheet.principle_alignment)}::jsonb, ${sheet.start_year}, ${JSON.stringify(sheet.metrics)}::jsonb,
      ${JSON.stringify(sheet.insight)}::jsonb, '{}'::jsonb, ${JSON.stringify(sheet.outcomes)}::jsonb,
      ${JSON.stringify(sheet.citations)}::jsonb, ${sheet.source_name}, ${sheet.source_url}, ${confidence},
      true, 'published', 'contributed', ${JSON.stringify(p.images)}::jsonb, now())`);
  await db.execute(sql`UPDATE "cat".solution_submissions
    SET status='approved', decided_at=now(), decided_by=${by}, fact_sheet_slug=${slug} WHERE id=${sub.id}::uuid`);
  refreshPublic("solutions");
  try {
    const { embedFactSheetIntoRag } = await import("@/lib/factsheet/rag");
    await embedFactSheetIntoRag(sheet);
    const { reindexFactsheets } = await import("@/lib/factsheet/reindex");
    await reindexFactsheets(`contributed ${slug}`);
  } catch (e) {
    console.error("[solutions] index after publish failed", slug, (e as Error).message);
  }
  return { slug };
}

/** Remember an uploaded file so unused ones can be cleaned up later. */
export async function recordUpload(key: string): Promise<void> {
  await ensureSolutionTables();
  await db.execute(sql`INSERT INTO "cat".solution_uploads (key) VALUES (${key}) ON CONFLICT DO NOTHING`);
}

/**
 * Free storage: delete uploads that never made it into a submission (older than 2 days),
 * and the photos and files of submissions rejected over 30 days ago.
 * Anything used by a published fact sheet is always kept.
 */
export async function cleanupSolutionUploads(): Promise<{ orphans: number; rejected: number }> {
  await ensureSolutionTables();
  const { deleteObject } = await import("@/lib/storage/r2");
  const inSheet = async (key: string) =>
    (await q<{ one: number }>(sql`SELECT 1 AS one FROM "cat".solution_factsheets WHERE images @> ${JSON.stringify([{ key }])}::jsonb LIMIT 1`)).length > 0;

  let orphans = 0;
  const old = await q<{ key: string }>(sql`
    SELECT u.key FROM "cat".solution_uploads u
    WHERE u.created_at < now() - interval '2 days'
      AND NOT EXISTS (SELECT 1 FROM "cat".solution_submissions s WHERE s.payload::text LIKE '%' || u.key || '%')
    LIMIT 500`);
  for (const { key } of old) {
    if (await inSheet(key)) continue;
    await deleteObject(key).catch(() => {});
    await db.execute(sql`DELETE FROM "cat".solution_uploads WHERE key = ${key}`);
    orphans++;
  }

  let rejected = 0;
  const rej = await q<{ id: string; payload: SolutionPayload }>(sql`
    SELECT id, payload FROM "cat".solution_submissions
    WHERE status = 'rejected' AND decided_at < now() - interval '30 days'
      AND (jsonb_array_length(payload->'images') > 0 OR jsonb_array_length(COALESCE(payload->'documents','[]'::jsonb)) > 0)
    LIMIT 100`);
  for (const r of rej) {
    const keys = [...(r.payload.images ?? []).map((i) => i.key), ...(r.payload.documents ?? []).map((d) => d.key)];
    for (const key of keys) {
      if (await inSheet(key)) continue;
      const shared = await q<{ one: number }>(sql`SELECT 1 AS one FROM "cat".solution_submissions
        WHERE id <> ${r.id}::uuid AND status <> 'rejected' AND payload::text LIKE '%' || ${key} || '%' LIMIT 1`);
      if (shared.length) continue;
      await deleteObject(key).catch(() => {});
      await db.execute(sql`DELETE FROM "cat".solution_uploads WHERE key = ${key}`);
    }
    const next = { ...r.payload, images: [], documents: [] };
    await db.execute(sql`UPDATE "cat".solution_submissions SET payload = ${JSON.stringify(next)}::jsonb WHERE id = ${r.id}::uuid`);
    rejected++;
  }
  return { orphans, rejected };
}
