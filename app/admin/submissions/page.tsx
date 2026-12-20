import { sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { writeAudit } from "@/lib/audit";
import Link from "next/link";
import { isLibraryDomain } from "@/lib/data/domains";

export const dynamic = "force-dynamic";

type Sub = {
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

async function actor() {
  const session = await auth();
  return {
    id: (session?.user as { id?: string })?.id ?? null,
    email: session?.user?.email ?? null,
  };
}

type SubLoc = {
  state?: string | null; district?: string | null; subdistrict?: string | null; block?: string | null;
  latitude?: number | null; longitude?: number | null; geographyId?: string | null;
};

/** Fix a pasted "https://http//host" and bare hosts; anything that is not a plain http(s) address under 300 characters is dropped. */
function cleanWebsite(w: string | null | undefined): string | null {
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

/** Approve a submission: publish it into the live directory, then mark approved. */
async function approve(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "");
  if (!id) return;
  const a = await actor();

  const r = await db.execute(sql`SELECT * FROM "cat".org_submissions WHERE id = ${id} AND status = 'pending'`);
  const sub = (r as unknown as { rows: Sub[] }).rows[0];
  if (!sub) return;
  // Server-side guard: a submission with problems needs the reviewer's explicit "approve anyway" tick.
  const known = await knownOrgNames();
  const problems = checksFor(sub, known).filter((c) => c.level !== "ok");
  if (problems.length && formData.get("anyway") !== "on") redirect(`/admin/submissions?id=${id}&error=confirm`);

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
  await writeAudit({
    actorUserId: a.id, actorEmail: a.email,
    action: sub.target_org_id ? "submission.edit.approved" : "submission.new.approved",
    entityType: "org_submission", entityId: id,
    meta: { name: sub.name, targetOrgId: sub.target_org_id, locations: locs.length },
  });
  revalidatePath("/admin/submissions");
  revalidatePath("/organizations");
  redirect("/admin/submissions?ok=approved");
}

async function reject(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "");
  if (!id) return;
  const a = await actor();
  await db.execute(sql`UPDATE "cat".org_submissions SET status = 'rejected' WHERE id = ${id} AND status = 'pending'`);
  await writeAudit({
    actorUserId: a.id, actorEmail: a.email,
    action: "submission.rejected", entityType: "org_submission", entityId: id,
    meta: { reason: String(formData.get("reason") || "") },
  });
  revalidatePath("/admin/submissions");
  redirect("/admin/submissions");
}

type Check = { level: "ok" | "warn" | "block"; label: string; detail?: string };

async function knownOrgNames(): Promise<Set<string>> {
  const r = await db.execute(sql`SELECT lower(name) AS n FROM "cat".directory_orgs`);
  return new Set((r as unknown as { rows: { n: string }[] }).rows.map((x) => x.n));
}

/** The checks a reviewer would otherwise do by eye. "block" and "warn" both need an explicit approve-anyway tick. */
function checksFor(s: Sub, known: Set<string>): Check[] {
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

const REASONS = ["Duplicate", "Test entry", "Not an agroecology organisation", "Missing or wrong details: asked to resubmit", "Other"];
const label = "text-[11px] font-medium uppercase tracking-[0.08em] text-muted";
const dot = { ok: "bg-teal", warn: "bg-amber-deep", block: "bg-red-alert" } as const;
const worstOf = (cs: Check[]) => (cs.some((c) => c.level === "block") ? "block" : cs.some((c) => c.level === "warn") ? "warn" : "ok");

export default async function SubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; ok?: string; error?: string; tab?: string }>;
}) {
  const sp = await searchParams;
  const tab = sp.tab === "done" ? "done" : "pending";
  const rows = (await db.execute(
    tab === "done"
      ? sql`SELECT * FROM "cat".org_submissions WHERE status <> 'pending' ORDER BY created_at DESC LIMIT 40`
      : sql`SELECT * FROM "cat".org_submissions WHERE status = 'pending' ORDER BY created_at ASC`
  )) as unknown as { rows: Sub[] };
  const subs = rows.rows;
  const known = await knownOrgNames();
  const sel = sp.id ? subs.find((x) => x.id === sp.id) : subs[0];
  const missing = !!sp.id && !sel;
  const counts = (await db.execute(sql`SELECT status, count(*)::int n FROM "cat".org_submissions GROUP BY status`)) as unknown as { rows: { status: string; n: number }[] };
  const byStatus = Object.fromEntries(counts.rows.map((x) => [x.status, x.n]));
  const days = (d: string) => Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  const pill = (on: boolean) => `px-3 h-8 inline-flex items-center rounded-md text-[13px] ${on ? "bg-white text-ink font-medium shadow-sm ring-1 ring-line" : "text-ink-soft hover:text-ink"}`;

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-sans font-semibold text-[22px] tracking-[-0.02em] text-ink m-0">Submissions</h1>
          <p className="text-[13.5px] text-muted mt-0.5 m-0">New organisations and edit suggestions from the Organisations Atlas.</p>
        </div>
        <nav className="inline-flex p-1 rounded-lg bg-black/[0.045]">
          <Link href="/admin/submissions" className={pill(tab === "pending")}>Waiting <span className="ml-1.5 tabular-nums text-muted">{byStatus.pending ?? 0}</span></Link>
          <Link href="/admin/submissions?tab=done" className={pill(tab === "done")}>Decided <span className="ml-1.5 tabular-nums text-muted">{(byStatus.approved ?? 0) + (byStatus.rejected ?? 0)}</span></Link>
        </nav>
      </header>

      {sp.ok === "approved" && <div className="rounded-lg bg-teal/10 text-deep-teal px-4 py-2.5 text-[13.5px]">Approved and published to the directory.</div>}
      {sp.error === "confirm" && <div className="rounded-lg bg-red-alert/10 text-red-alert px-4 py-2.5 text-[13.5px]">This one has open problems. Tick “I have checked these, approve anyway” first.</div>}

      {subs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line py-16 text-center">
          <p className="text-[15px] text-ink m-0">{tab === "pending" ? "You're all caught up" : "Nothing decided yet"}</p>
          <p className="text-[13px] text-muted mt-1 m-0">{tab === "pending" ? "New submissions from the Atlas form will appear here, and the approvers are emailed." : "Approved and rejected submissions are listed here."}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_260px] rounded-xl border border-line overflow-hidden bg-white min-h-[560px]">
          <ul className="list-none p-0 m-0 divide-y divide-line lg:border-r lg:border-line bg-white max-h-[78vh] overflow-y-auto">
            {subs.map((s) => {
              const worst = worstOf(checksFor(s, known));
              const age = days(s.created_at);
              const on = sel?.id === s.id;
              return (
                <li key={s.id}>
                  <Link href={`/admin/submissions?${tab === "done" ? "tab=done&" : ""}id=${s.id}`} className={`block px-4 py-3 ${on ? "bg-cream" : "hover:bg-cream/60"}`}>
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${dot[worst]}`} />
                      <span className="text-[13.5px] font-medium text-ink truncate">{s.name || "(no name)"}</span>
                      <span className="ml-auto text-[11.5px] text-muted shrink-0 tabular-nums">{tab === "done" ? s.status : `${age}d`}</span>
                    </div>
                    <p className="m-0 mt-0.5 pl-4 text-[12.5px] text-muted truncate">
                      {s.target_org_id ? "Edit" : "New"} · {[s.district, s.state].filter(Boolean).join(", ") || "no place given"}
                    </p>
                    {tab === "pending" && age >= 7 && <p className="m-0 mt-1 pl-4 text-[11.5px] text-amber-deep">Waiting {age} days</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
          {missing && <div className="p-8 text-[14px] text-ink-soft xl:col-span-2">That submission was not found, or it has already been decided. Pick one from the list.</div>}
          {sel && <Detail s={sel} checks={checksFor(sel, known)} pending={tab === "pending"} />}
        </div>
      )}
    </div>
  );
}

function Detail({ s, checks, pending }: { s: Sub; checks: Check[]; pending: boolean }) {
  const issues = checks.filter((c) => c.level !== "ok");
  const worst = worstOf(checks);
  const places = Array.isArray(s.locations) ? s.locations : [];
  return (
    <>
      <section className="p-6 min-w-0 space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center h-6 px-2 rounded-md bg-amber/25 text-deep-teal text-[11.5px] font-medium">{s.target_org_id ? "Edit suggestion" : "New organisation"}</span>
            <span className="text-[12.5px] text-muted">submitted {new Date(s.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
          </div>
          <h2 className="font-sans font-semibold text-[22px] tracking-[-0.02em] text-ink mt-2 mb-0">{s.name || "(no name)"}</h2>
          <p className="text-[13.5px] text-ink-soft mt-1 m-0">{[s.org_type, s.contact_person].filter(Boolean).join(" · ")}</p>
        </div>

        {pending && (
          <div className={`rounded-lg px-4 py-3 text-[13.5px] ${worst === "block" ? "bg-red-alert/10 text-red-alert" : worst === "warn" ? "bg-amber-deep/10 text-amber-deep" : "bg-teal/10 text-deep-teal"}`}>
            {worst === "block"
              ? "Suggested: fix or reject. It has a problem that would publish wrong or incomplete information."
              : worst === "warn" ? "Suggested: look at the amber points, then approve." : "Suggested: approve. All checks passed."}
            <span className="opacity-70"> The decision is yours.</span>
          </div>
        )}

        <div>
          <h3 className={`${label} m-0`}>Checks</h3>
          <ul className="list-none p-0 mt-2.5 mb-0 space-y-2">
            {checks.map((c, i) => (
              <li key={i} className="flex gap-2.5 text-[13.5px]">
                <span className={`mt-[7px] w-2 h-2 rounded-full shrink-0 ${dot[c.level]}`} />
                <span><span className="text-ink">{c.label}</span>{c.detail && <span className="text-muted"> — {c.detail}</span>}</span>
              </li>
            ))}
          </ul>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 text-[13.5px] m-0">
          {cleanWebsite(s.website) && <Field label="Website that will be published" value={cleanWebsite(s.website)!} wide />}
          {places.length > 0 && <Field label={`Places (${places.length})`} value={places.map((l) => [l.block, l.district, l.state].filter(Boolean).join(", ")).join(" · ")} wide />}
          {s.domains && s.domains.length > 0 && <Field label="Domains" value={s.domains.join(" · ")} wide />}
          {s.comments && <Field label="Notes" value={s.comments} wide />}
          {s.submitter_note && <Field label="Submitter note" value={s.submitter_note} wide />}
        </dl>

        {pending ? (
          <div className="border-t border-line pt-5 space-y-4">
            <form action={approve} className="flex flex-wrap items-center gap-4">
              <input type="hidden" name="id" value={s.id} />
              <button className="h-10 px-5 rounded-lg bg-deep-teal text-paper text-[13.5px] font-medium hover:bg-[#17423f] transition-colors">Approve and publish</button>
              {issues.length > 0 && (
                <label className="flex items-center gap-2 text-[13px] text-ink-soft">
                  <input type="checkbox" name="anyway" />
                  I have checked these {issues.length} point{issues.length > 1 ? "s" : ""}, approve anyway
                </label>
              )}
            </form>
            <form action={reject} className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="id" value={s.id} />
              <select name="reason" className="h-9 px-3 rounded-lg bg-white ring-1 ring-line text-[13px]">
                {REASONS.map((x) => <option key={x}>{x}</option>)}
              </select>
              <button className="h-9 px-4 rounded-lg ring-1 ring-line text-[13px] text-ink-soft hover:text-red-alert hover:ring-red-alert transition-colors">Reject</button>
            </form>
          </div>
        ) : (
          <p className="text-[13px] text-muted border-t border-line pt-4 m-0">Status: {s.status}</p>
        )}
      </section>

      <aside className="hidden xl:block border-l border-line bg-cream/50 p-5 space-y-5 text-[13px]">
        <h3 className={`${label} m-0`}>Details</h3>
        <Prop k="Status" v={pending ? "Waiting" : s.status} />
        <Prop k="Type" v={s.target_org_id ? "Edit suggestion" : "New organisation"} />
        <Prop k="Organisation type" v={s.org_type || "—"} />
        <Prop k="Contact" v={s.contact_person || "—"} />
        <Prop k="Email" v={s.contact_email || "—"} />
        <Prop k="Places" v={String(places.length || (s.state || s.district ? 1 : 0))} />
        <Prop k="Waiting" v={`${Math.floor((Date.now() - new Date(s.created_at).getTime()) / 86400000)} days`} />
      </aside>
    </>
  );
}

function Prop({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid grid-cols-[88px_1fr] gap-2 items-baseline">
      <span className="text-muted">{k}</span>
      <span className="text-ink break-words">{v}</span>
    </div>
  );
}

function Field({ label: l, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={wide ? "sm:col-span-2" : ""}>
      <dt className={label}>{l}</dt>
      <dd className="text-ink mt-1 m-0 break-words">{value}</dd>
    </div>
  );
}
