import { refreshPublic } from "@/lib/cache/public";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { getAgentConfig, type AgentConfig } from "@/lib/agent/config";
import { checksFor, cleanWebsite, knownOrgNames, orgNameKey, siteKey, publishSubmission, type Sub } from "@/lib/admin/submissions";
import { getFactSheet, generateFactSheet } from "@/lib/factsheet/generate";
import { rowToFactSheet } from "@/lib/factsheet/row";
import { cleanDuplicates, keepApart, unmergeSheet } from "@/lib/factsheet/duplicates";

export const AGENT_ACTIONS = ["agent.submission.approved", "agent.factsheet.published", "agent.candidate.promoted"] as const;
/** Tidying up. Not counted against the daily cap, which limits what gets added. */
export const CLEAN_ACTIONS = ["agent.factsheet.merged", "agent.candidates.deduped"] as const;
const WHO = { id: null, email: "agent (auto-approve)" };

export type AgentItem = {
  kind: "submission" | "factsheet" | "candidate";
  id: string;
  title: string;
  confidence: number;
  result?: string;
};
export type AgentRun = { config: AgentConfig; dryRun: boolean; usedToday: number; room: number; items: AgentItem[]; stopped?: string; cleaned?: { merged: number; dismissed: number; unsure: number } };

type Rows<T> = { rows: T[] };

/** 0 if any automatic check fails; otherwise 75% plus credit for a website, a contact email and standard-list domains, so 90% needs real contact details. */
export function submissionConfidence(s: Sub, known: Set<string>): number {
  if (s.target_org_id) return 0; // edits to existing organisations always go to a person
  if (!checksFor(s, known).every((c) => c.level === "ok")) return 0;
  let c = 0.75;
  if (cleanWebsite(s.website)) c += 0.1;
  if (s.contact_email && /^\S+@\S+\.\S+$/.test(s.contact_email)) c += 0.1;
  if (Array.isArray(s.domains) && s.domains.length > 0) c += 0.05;
  return Math.round(c * 100) / 100;
}

/** Keep candidate-derived text short and plain before it reaches the model. */
const cleanQuery = (v: string) => v.replace(/[^\p{L}\p{N}\s.,&'()/-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 200);

export async function usedInLast24h(): Promise<number> {
  const r = (await db.execute(sql`
    SELECT count(*)::int n FROM "cat".audit_log
    WHERE action IN (${sql.join(AGENT_ACTIONS.map((x) => sql`${x}`), sql`, `)}) AND created_at > now() - interval '24 hours'`)) as unknown as Rows<{ n: number }>;
  return r.rows[0]?.n ?? 0;
}

/** What qualifies right now, best first, without touching anything. */
export async function findQualifying(cfg: AgentConfig): Promise<AgentItem[]> {
  const out: AgentItem[] = [];
  if (cfg.scopes.submissions) {
    const subs = ((await db.execute(sql`SELECT * FROM "cat".org_submissions WHERE status = 'pending' AND target_org_id IS NULL ORDER BY created_at ASC`)) as unknown as Rows<Sub>).rows;
    const known = await knownOrgNames();
    for (const s of subs) {
      const conf = submissionConfidence(s, known);
      if (conf >= cfg.threshold) out.push({ kind: "submission", id: s.id, title: s.name, confidence: conf });
    }
  }
  if (cfg.scopes.factsheets) {
    const rows = ((await db.execute(sql`
      SELECT slug, title, confidence FROM "cat".solution_factsheets
      WHERE status = 'flagged' AND confidence >= ${cfg.threshold} ORDER BY confidence DESC`)) as unknown as Rows<{ slug: string; title: string; confidence: number }>).rows;
    for (const r of rows) out.push({ kind: "factsheet", id: r.slug, title: r.title, confidence: r.confidence });
  }
  if (cfg.scopes.candidates) {
    const rows = ((await db.execute(sql`
      SELECT id, proposed_title AS title, confidence_score AS c FROM "cat".discovery_candidates
      WHERE status = 'pending_triage' AND confidence_score >= ${cfg.threshold} ORDER BY confidence_score DESC`)) as unknown as Rows<{ id: string; title: string; c: number }>).rows;
    for (const r of rows) out.push({ kind: "candidate", id: r.id, title: r.title, confidence: r.c });
  }
  return out;
}

export async function runAgent(opts: { dryRun?: boolean; force?: boolean; budgetMs?: number } = {}): Promise<AgentRun> {
  const config = await getAgentConfig();
  const dryRun = !!opts.dryRun;
  const usedToday = await usedInLast24h();
  const room = Math.max(0, config.dailyCap - usedToday);
  const base: AgentRun = { config, dryRun, usedToday, room, items: [] };
  if (!config.enabled && !opts.force) return { ...base, stopped: "Agent mode is off" };

  const started = Date.now();
  // Clean up first, so the run never builds on a repeat. If the check fails, carry on: each new sheet is checked again.
  if (!dryRun && config.scopes.duplicates) {
    try { base.cleaned = await cleanDuplicates(); } catch (e) { console.error("[agent] clean-up", (e as Error).message); }
  }

  const qualifying = await findQualifying(config);
  const items = qualifying.slice(0, dryRun ? 200 : room);
  if (dryRun) return { ...base, items: qualifying.slice(0, 200) };
  if (room === 0) return { ...base, items: [], stopped: "Daily cap reached" };

  const budget = opts.budgetMs ?? 200_000;
  const done: AgentItem[] = [];
  const known = await knownOrgNames();
  for (const it of items) {
    if (Date.now() - started > budget) { return { ...base, items: done, stopped: "Out of time; the rest waits for the next run" }; }
    try {
      if (it.kind === "submission") {
        const s = ((await db.execute(sql`SELECT * FROM "cat".org_submissions WHERE id = ${it.id} AND status = 'pending'`)) as unknown as Rows<Sub>).rows[0];
        // Re-check at the moment of approval, not just when it was listed.
        if (!s || submissionConfidence(s, known) < config.threshold) { it.result = "skipped: no longer qualifies"; done.push(it); continue; }
        const orgId = await publishSubmission(s, WHO, { agent: true, confidence: it.confidence });
        await writeAudit({ actorEmail: WHO.email, action: "agent.submission.approved", entityType: "org_submission", entityId: it.id, meta: { name: it.title, orgId, confidence: it.confidence } });
        known.add(orgNameKey(s.name));
        const site = siteKey(s.website);
        if (site) known.add(site);
        it.result = "approved";
      } else if (it.kind === "factsheet") {
        const upd = (await db.execute(sql`
          UPDATE "cat".solution_factsheets SET status = 'published', updated_at = now()
          WHERE slug = ${it.id} AND status = 'flagged' AND confidence >= ${config.threshold} RETURNING slug`)) as unknown as Rows<{ slug: string }>;
        if (!upd.rows.length) { it.result = "skipped: no longer qualifies"; done.push(it); continue; }
        const row = await getFactSheet(it.id, { includeUnpublished: true });
        if (row) {
          try { const { embedFactSheetIntoRag } = await import("@/lib/factsheet/rag"); await embedFactSheetIntoRag(rowToFactSheet(row)); } catch (e) { console.error("[agent] embed", (e as Error).message); }
          try { const { reindexFactsheets } = await import("@/lib/factsheet/reindex"); await reindexFactsheets(`agent published ${it.id}`); } catch { /* nightly rebuild catches it */ }
        }
        await writeAudit({ actorEmail: WHO.email, action: "agent.factsheet.published", entityType: "solution_factsheet", entityId: it.id, meta: { title: it.title, confidence: it.confidence } });
        it.result = "published";
      } else {
        const c = ((await db.execute(sql`SELECT * FROM "cat".discovery_candidates WHERE id = ${it.id} AND status = 'pending_triage'`)) as unknown as Rows<Record<string, string | null>>).rows[0];
        if (!c) { it.result = "skipped: no longer qualifies"; done.push(it); continue; }
        const query = [c.proposed_title, c.proposed_lead_organisation_name, c.proposed_geography_name].filter(Boolean).join(" ").trim();
        const res = await generateFactSheet(cleanQuery(query), { about: c.proposed_summary });
        if (!res.ok && res.duplicateOf) {
          await db.execute(sql`UPDATE "cat".discovery_candidates SET status = 'dismissed', triaged_at = now(), dismissal_reason = ${`duplicate:${res.duplicateOf.slug}`} WHERE id = ${it.id}`);
          await writeAudit({ actorEmail: WHO.email, action: "agent.candidates.deduped", entityType: "discovery_candidate", entityId: it.id, meta: { name: `${it.title} (already on the Hub as ${res.duplicateOf.title})`, ids: [it.id] } });
          it.result = "skipped: already on the Hub"; done.push(it); continue;
        }
        if (!res.ok) { it.result = `failed: ${res.reason}`.slice(0, 120); done.push(it); continue; }
        await db.execute(sql`UPDATE "cat".discovery_candidates SET status = 'promoted_to_draft', triaged_at = now() WHERE id = ${it.id}`);
        await writeAudit({ actorEmail: WHO.email, action: "agent.candidate.promoted", entityType: "discovery_candidate", entityId: it.id,
          meta: { title: it.title, confidence: it.confidence, slug: res.sheet.slug, sheetStatus: res.status } });
        it.result = `fact sheet ${res.status}`;
      }
    } catch (e) {
      it.result = `failed: ${(e as Error).message}`.slice(0, 120);
    }
    done.push(it);
  }
  return { ...base, items: done };
}

/** Undo one agent action from its audit row. Returns a short message. */
export async function undoAgentAction(auditId: string, who: { id: string | null; email: string | null }): Promise<string> {
  const row = ((await db.execute(sql`SELECT * FROM "cat".audit_log WHERE id = ${auditId}::uuid`)) as unknown as Rows<{
    action: string; entity_id: string; meta: Record<string, unknown> | null }>).rows[0];
  if (!row || !([...AGENT_ACTIONS, ...CLEAN_ACTIONS] as string[]).includes(row.action)) return "Not an agent action";
  const undone = ((await db.execute(sql`SELECT 1 FROM "cat".audit_log WHERE action = 'agent.undone' AND meta->>'of' = ${auditId} LIMIT 1`)) as unknown as Rows<unknown>).rows.length;
  if (undone) return "Already undone";
  const m = row.meta ?? {};
  if (row.action === "agent.factsheet.merged") {
    const ok = await unmergeSheet(row.entity_id, String(m.keep ?? ""), String(m.was ?? ""), Array.isArray(m.repointed) ? (m.repointed as string[]) : []);
    if (!ok) return "Cannot undo: that sheet has changed since";
    try { const { reindexFactsheets } = await import("@/lib/factsheet/reindex"); await reindexFactsheets(`unmerged ${row.entity_id}`); } catch { /* nightly */ }
  } else if (row.action === "agent.candidates.deduped") {
    const ids = Array.isArray(m.ids) ? (m.ids as string[]) : [];
    for (const id of ids) await db.execute(sql`UPDATE "cat".discovery_candidates SET status = 'pending_triage', dismissal_reason = NULL WHERE id = ${id}::uuid AND status = 'dismissed'`);
    await keepApart(ids.map((id) => `c:${id}`));
  } else if (row.action === "agent.submission.approved") {
    const orgId = String(m.orgId ?? "");
    if (!orgId) return "Cannot undo: no organisation id recorded";
    // Only remove an organisation this agent created and that is still untouched by a person; all or nothing.
    const gone = await db.transaction(async (tx) => {
      const o = ((await tx.execute(sql`SELECT id FROM "cat".directory_orgs WHERE id = ${orgId}::uuid AND provenance = 'self_submitted'`)) as unknown as Rows<{ id: string }>).rows;
      if (!o.length) return false;
      await tx.execute(sql`DELETE FROM "cat".directory_locations WHERE org_id = ${orgId}::uuid`);
      await tx.execute(sql`DELETE FROM "cat".directory_orgs WHERE id = ${orgId}::uuid AND provenance = 'self_submitted'`);
      return true;
    });
    if (!gone) return "Cannot undo: that organisation is no longer there or is not a self-submitted one";
    await db.execute(sql`UPDATE "cat".org_submissions SET status = 'pending' WHERE id = ${row.entity_id}::uuid`);
    refreshPublic("directory");
  } else {
    const slug = row.action === "agent.factsheet.published" ? row.entity_id : String(m.slug ?? "");
    if (slug) await db.execute(sql`UPDATE "cat".solution_factsheets SET status = 'flagged', updated_at = now() WHERE slug = ${slug} AND status = 'published'`);
    if (row.action === "agent.candidate.promoted") await db.execute(sql`UPDATE "cat".discovery_candidates SET status = 'pending_triage' WHERE id = ${row.entity_id}::uuid`);
    try { const { reindexFactsheets } = await import("@/lib/factsheet/reindex"); await reindexFactsheets(`agent undo ${slug}`); } catch { /* nightly */ }
  }
  await writeAudit({ actorUserId: who.id, actorEmail: who.email, action: "agent.undone", entityType: "audit", entityId: auditId, meta: { of: auditId, was: row.action } });
  return "Undone";
}
