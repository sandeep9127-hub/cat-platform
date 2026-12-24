import { refreshPublic } from "@/lib/cache/public";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { isLibraryDomain } from "@/lib/data/domains";

export type Sub = {
  id: string;
  submission_type: string;
  target_org_id: string | null;
  name: string;
  org_type: string | null;
  domains: string[] | null;
  state: string | null;
  district: string | null;
  subdistrict: string | null;
  block: string | null;
  latitude: number | null;
  longitude: number | null;
  website?: string | null;
  locations?: SubLoc[] | null;
  comments: string | null;
  contact_person: string | null;
  contact_email: string | null;
  submitter_note: string | null;
  status: string;
  created_at: string;
};


export type SubLoc = {
  state?: string | null; district?: string | null; subdistrict?: string | null; block?: string | null;
  latitude?: number | null; longitude?: number | null; geographyId?: string | null;
};

/** Fix a pasted "https://http//host" and bare hosts; anything that is not a plain http(s) address under 300 characters is dropped. */
export function cleanWebsite(w: string | null | undefined): string | null {
  let v = (w ?? "").trim();
  if (!v || v.length > 300) return null;
  v = v.replace(/^https?:\/\/(https?:?\/\/)/i, "$1");
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try {
    const u = new URL(v);
    return (u.protocol === "http:" || u.protocol === "https:") && u.hostname.includes(".") ? u.toString() : null;
  } catch {
    return null;
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


export type Check = { level: "ok" | "warn" | "block"; label: string; detail?: string };

export async function knownOrgNames(): Promise<Set<string>> {
  const r = await db.execute(sql`SELECT lower(name) AS n FROM "cat".directory_orgs`);
  return new Set((r as unknown as { rows: { n: string }[] }).rows.map((x) => x.n));
}

/** The checks a reviewer would otherwise do by eye. "block" and "warn" both need an explicit approve-anyway tick. */
export function checksFor(s: Sub, known: Set<string>): Check[] {
  const out: Check[] = [];
  const site = cleanWebsite(s.website);
  if (!s.website) out.push({ level: "warn", label: "No website given" });
  else if (!site) out.push({ level: "block", label: "Website is not a valid address", detail: String(s.website).slice(0, 80) });
  else if (site !== (s.website ?? "").trim() && site !== (s.website ?? "").trim() + "/") out.push({ level: "warn", label: "Website was tidied", detail: `${s.website} → ${site}` });
  else out.push({ level: "ok", label: "Website looks valid" });

  const places = (Array.isArray(s.locations) ? s.locations : []).filter((l) => l && (l.state || l.district || l.block));
  const hasLegacy = !!(s.state || s.district);
  if (!places.length && !hasLegacy) out.push({ level: "block", label: "No place given", detail: "It would not appear on the map or in any state filter." });
  else out.push({ level: "ok", label: `${places.length || 1} place${(places.length || 1) > 1 ? "s" : ""} given` });

  const odd = (s.domains ?? []).filter((d) => d.length > 40 || /\d{3,}/.test(d) || /[,;()]/.test(d));
  if (odd.length) out.push({ level: "block", label: "Domains field holds text that is not a domain", detail: odd.map((d) => d.slice(0, 60)).join(" | ") });
  else if ((s.domains ?? []).some((d) => !isLibraryDomain(d))) out.push({ level: "warn", label: "Custom domain names to review" });
  else if (!(s.domains ?? []).length) out.push({ level: "warn", label: "No domains of work chosen" });
  else out.push({ level: "ok", label: "Domains are from the standard list" });

  if (s.contact_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s.contact_email)) out.push({ level: "warn", label: "Contact email looks wrong", detail: s.contact_email });
  if (!s.target_org_id && s.name && known.has(s.name.trim().toLowerCase())) out.push({ level: "block", label: "An organisation with this name already exists", detail: "Reject as a duplicate, or approve anyway if it is a different body." });
  return out;
}


export type Who = { id: string | null; email: string | null };

/** Publish a submission into the live directory and mark it approved. Returns the organisation id. */
export async function publishSubmission(sub: Sub, who: Who, extraMeta: Record<string, unknown> = {}): Promise<string> {
  const id = sub.id;
  // Every place the submitter listed; older rows only have the single legacy columns.
  let locs: SubLoc[] = Array.isArray(sub.locations) ? sub.locations : [];
  locs = locs.filter((l) => l && (l.state || l.district || l.block || l.subdistrict || l.geographyId || l.latitude != null));
  if (!locs.length && (sub.state || sub.district || sub.latitude != null)) {
    locs = [{ state: sub.state, district: sub.district, subdistrict: sub.subdistrict, block: sub.block, latitude: sub.latitude, longitude: sub.longitude }];
  }
  // The picker stores a geography id but no coordinates: use the geography's own point when it has one.
  for (const l of locs) {
    if (l.latitude == null && l.geographyId && UUID.test(l.geographyId)) {
      try {
        const g = (await db.execute(sql`SELECT latitude, longitude FROM "cat".geographies WHERE id = ${l.geographyId}::uuid`)) as unknown as {
          rows: { latitude: number | null; longitude: number | null }[];
        };
        if (g.rows[0]?.latitude != null) { l.latitude = g.rows[0].latitude; l.longitude = g.rows[0].longitude; }
      } catch { /* a bad id just means no coordinates */ }
    }
  }
  const website = cleanWebsite(sub.website);

  let orgId: string;
  if (sub.target_org_id) {
    // Edit suggestion: apply the submitted (non-empty) fields to the live org.
    orgId = sub.target_org_id;
    await db.execute(sql`
      UPDATE "cat".directory_orgs SET
        name = COALESCE(NULLIF(${sub.name}, ''), name),
        org_type = COALESCE(NULLIF(${sub.org_type}, ''), org_type),
        website = COALESCE(${website}, website),
        domains = COALESCE(${sub.domains ? JSON.stringify(sub.domains) : null}::jsonb, domains),
        contact_person = COALESCE(NULLIF(${sub.contact_person}, ''), contact_person),
        contact_email = COALESCE(NULLIF(${sub.contact_email}, ''), contact_email)
      WHERE id = ${sub.target_org_id}
    `);
  } else {
    // New organisation: insert into the directory.
    const ins = await db.execute(sql`
      INSERT INTO "cat".directory_orgs
        (name, org_type, org_type_raw, website, domains, contact_person, contact_email, provenance, is_published)
      VALUES (${sub.name}, ${sub.org_type || "Other"}, ${sub.org_type || null}, ${website},
              ${sub.domains ? JSON.stringify(sub.domains) : "[]"}::jsonb,
              ${sub.contact_person || null}, ${sub.contact_email || null}, 'self_submitted', true)
      RETURNING id
    `);
    orgId = (ins as unknown as { rows: { id: string }[] }).rows[0].id;
  }
  // Add each place (edits add to what the org already has; a place already there is skipped).
  for (const l of locs) {
    await db.execute(sql`
      INSERT INTO "cat".directory_locations (org_id, state, district, subdistrict, block, latitude, longitude)
      SELECT ${orgId}::uuid, ${l.state ?? null}, ${l.district ?? null}, ${l.subdistrict ?? null}, ${l.block ?? null},
             ${l.latitude ?? null}, ${l.longitude ?? null}
      WHERE NOT EXISTS (
        SELECT 1 FROM "cat".directory_locations x
        WHERE x.org_id = ${orgId}::uuid
          AND lower(coalesce(x.state, '')) = lower(${l.state ?? ""})
          AND lower(coalesce(x.district, '')) = lower(${l.district ?? ""})
          AND lower(coalesce(x.block, '')) = lower(${l.block ?? ""})
      )
    `);
  }

  await db.execute(sql`UPDATE "cat".org_submissions SET status = 'approved' WHERE id = ${id}`);
  refreshPublic("directory");
  await writeAudit({
    actorUserId: who.id, actorEmail: who.email,
    action: sub.target_org_id ? "submission.edit.approved" : "submission.new.approved",
    entityType: "org_submission", entityId: id,
    meta: { name: sub.name, targetOrgId: sub.target_org_id, orgId, created: !sub.target_org_id, locations: locs.length, ...extraMeta },
  });
  return orgId;
}
