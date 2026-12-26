import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/auth";
import { writeAudit } from "@/lib/audit";
import {
  getSolutionSubmission, listSolutionSubmissions, publishSolutionSubmission, rejectSolutionSubmission,
  setVerification, isWeak, type SubmissionRow,
} from "@/lib/solutions/submissions";
import { STATE_OPTIONS } from "@/lib/solutions/states";
import { categoryName } from "@/lib/data/categories";
import { GenerateButton } from "@/components/admin/GenerateButton";

export const dynamic = "force-dynamic";
export const maxDuration = 120;
export const metadata = { title: "Solutions · Admin" };

async function actor() {
  const session = await auth();
  return { id: (session?.user as { id?: string })?.id ?? null, email: session?.user?.email ?? "unknown" };
}

async function approve(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "");
  const sub = await getSolutionSubmission(id);
  if (!sub || sub.status !== "pending") return;
  const a = await actor();
  const v = sub.verification;
  // A weak or contradicted check needs the reviewer's explicit "approve anyway" tick.
  if (isWeak(v) && formData.get("anyway") !== "on") redirect(`/admin/solutions?id=${id}&error=confirm`);
  // Already on the Atlas? Say so before publishing a second sheet for it. A failed check doesn't hold up a person's decision.
  if (formData.get("different") !== "on") {
    const p = sub.payload;
    const { existingSheetFor } = await import("@/lib/factsheet/duplicates");
    const dup = await existingSheetFor({ title: p.title, org: p.leadOrganisation, place: [p.district, p.stateCode].filter(Boolean).join(", "), about: p.oneLiner })
      .catch((e) => { console.error("[solutions] duplicate check", (e as Error).message); return null; });
    if (dup) redirect(`/admin/solutions?id=${id}&error=duplicate&dup=${encodeURIComponent(dup.slug)}`);
  }
  const { slug } = await publishSolutionSubmission(sub, a.email);
  await writeAudit({ actorUserId: a.id, actorEmail: a.email, action: "solution.approved", entityType: "solution_submission", entityId: id, meta: { slug, confidence: v?.confidence ?? null } });
  revalidatePath("/admin/solutions");
  redirect("/admin/solutions?ok=approved");
}

async function reject(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "");
  const a = await actor();
  const reason = String(formData.get("reason") || "").slice(0, 500);
  if (await rejectSolutionSubmission(id, a.email, reason))
    await writeAudit({ actorUserId: a.id, actorEmail: a.email, action: "solution.rejected", entityType: "solution_submission", entityId: id, meta: { reason } });
  revalidatePath("/admin/solutions");
  redirect("/admin/solutions");
}

async function recheck(formData: FormData) {
  "use server";
  const id = String(formData.get("id") || "");
  const sub = await getSolutionSubmission(id);
  if (!sub) return;
  const { verifySubmission } = await import("@/lib/solutions/verify");
  const v = await verifySubmission(sub.payload, sub.contributor);
  await setVerification(id, v);
  revalidatePath("/admin/solutions");
  redirect(`/admin/solutions?id=${id}`);
}

const REASONS = ["Duplicate", "Test entry", "Not enough evidence", "Outside our scope", "Missing or wrong details: asked to resubmit", "Other"];
const label = "text-[11px] font-medium uppercase tracking-[0.08em] text-muted";
const pct = (n: number) => `${Math.round(n * 100)}%`;
const tone = (n: number) => (n >= 0.9 ? "text-teal" : n >= 0.7 ? "text-amber-deep" : "text-red-alert");
const stateName = (c: string) => STATE_OPTIONS.find((s) => s.code === c)?.name ?? c;
const STATUS_DOT = { supported: "bg-teal", contradicted: "bg-red-alert", not_found: "bg-amber-deep" } as const;
const STATUS_TEXT = { supported: "Supported", contradicted: "Contradicted", not_found: "Not found" } as const;

export default async function SolutionsAdminPage({ searchParams }: { searchParams: Promise<{ id?: string; ok?: string; error?: string; tab?: string; dup?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "done" ? "all" : "pending";
  const rows = await listSolutionSubmissions(tab);
  const rowsShown = tab === "all" ? rows.filter((r) => r.status !== "pending") : rows;
  const sel: SubmissionRow | null = sp.id ? await getSolutionSubmission(sp.id) : rowsShown[0] ?? null;
  const p = sel?.payload;
  const v = sel?.verification;

  return (
    <div>
      <h1 className="font-sans font-semibold text-[26px] tracking-[-0.02em] text-ink">Solutions</h1>
      <p className="text-[14px] text-muted mt-1">Solutions people have added to the Atlas, with a check of their claims against the sources they gave.</p>
      {sp.ok && <p role="status" className="mt-4 rounded-lg border border-teal/30 bg-teal/5 px-4 py-2.5 text-[14px]">Approved and published.</p>}
      {sp.error === "duplicate" && sp.dup && (
        <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-[14px] text-red-800">
          Not published: this looks like a programme that already has a fact sheet (<Link className="underline" href={`/admin/factsheets/${encodeURIComponent(sp.dup)}/edit`}>open it</Link>). If it is a different one, tick the box and approve again.
        </p>
      )}
      {sp.error === "confirm" && <p role="alert" className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-2.5 text-[14px] text-red-800">The check found problems. Tick “approve anyway” if you have looked at the evidence and want to publish.</p>}

      <div className="mt-5 flex gap-4 text-[14px]">
        <Link href="/admin/solutions" className={tab === "pending" ? "font-medium text-ink underline underline-offset-8" : "text-muted"}>Waiting</Link>
        <Link href="/admin/solutions?tab=done" className={tab === "all" ? "font-medium text-ink underline underline-offset-8" : "text-muted"}>Decided</Link>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
        <ul className={`divide-y divide-line rounded-xl border border-line bg-white ${sp.id ? "hidden lg:block" : ""}`}>
          {rowsShown.length === 0 && <li className="p-5 text-[14px] text-muted">Nothing here. New solutions appear when someone submits the form at /solutions/add.</li>}
          {rowsShown.map((r) => (
            <li key={r.id}>
              <Link href={`/admin/solutions?id=${r.id}${tab === "all" ? "&tab=done" : ""}`} className={`block px-4 py-3 hover:bg-bone/60 ${sel?.id === r.id ? "bg-bone/70" : ""}`}>
                <span className="block text-[14.5px] font-medium text-ink truncate">{r.payload.title}</span>
                <span className="block text-[12.5px] text-muted truncate">{r.payload.leadOrganisation} · {stateName(r.payload.stateCode)}</span>
                <span className="mt-1 flex items-center gap-2 text-[12px]">
                  {r.verification ? <span className={`font-medium ${tone(r.verification.confidence)}`}>{pct(r.verification.confidence)} confidence</span> : <span className="text-muted">Checking…</span>}
                  {r.status !== "pending" && <span className="text-muted">· {r.status}</span>}
                  {r.payload.images.length > 0 && <span className="text-muted">· {r.payload.images.length} photo{r.payload.images.length > 1 ? "s" : ""}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>

        {sel && p ? (
          <article className="min-w-0 rounded-xl border border-line bg-white p-5 sm:p-7">
            <Link href="/admin/solutions" className="lg:hidden text-[13px] text-teal underline mb-3 inline-block">← All solutions</Link>
            <h2 className="font-sans font-semibold text-[22px] tracking-[-0.015em] text-ink">{p.title}</h2>
            <p className="text-[15.5px] text-ink-soft mt-1.5">{p.oneLiner}</p>
            <p className="text-[13px] text-muted mt-2">
              {p.leadOrganisation} · {p.district ? p.district + ", " : ""}{stateName(p.stateCode)} · {p.themes.map(categoryName).join(", ")}
            </p>

            <h3 className={`${label} mt-6`}>Check against sources</h3>
            {v ? (
              <div className="mt-2">
                <p className="text-[15px]"><span className={`text-[26px] font-semibold tabular-nums ${tone(v.confidence)}`}>{pct(v.confidence)}</span>
                  <span className="text-muted ml-2 text-[13px]">{v.mode === "proof" ? "checked against the sources given" : v.mode === "search" ? (v.sourcesUsed.length ? "the links given could not be read: we searched the web" : "no source given: we searched the web") : "not checked"}</span></p>
                {v.summary && <p className="text-[14px] text-ink-soft mt-1">{v.summary}</p>}
                <ul className="mt-3 divide-y divide-line rounded-lg border border-line">
                  {v.claims.map((c, i) => (
                    <li key={i} className="px-3 py-2.5 text-[13.5px]">
                      <span className="flex items-start gap-2"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${STATUS_DOT[c.status]}`} />
                        <span><span className="text-ink">{c.claim}</span> <span className="text-muted">· {STATUS_TEXT[c.status]}</span></span></span>
                      {c.quote && <span className="block ml-4 mt-1 text-muted italic">“{c.quote}”{c.source && (c.source.startsWith("http") ? <> · <a className="underline" href={c.source} target="_blank" rel="noreferrer">source</a></> : <> · {c.source}</>)}</span>}
                    </li>
                  ))}
                </ul>
                <ul className="mt-2 text-[12.5px] text-muted">
                  {v.sourcesUsed.map((s, i) => <li key={i}>{s.ok ? "Read" : "Could not read"}: {s.url.startsWith("http") ? <a className="underline" href={s.url} target="_blank" rel="noreferrer">{s.url}</a> : s.url}{s.note ? ` (${s.note})` : ""}</li>)}
                </ul>
              </div>
            ) : <p className="text-[14px] text-muted mt-2">The check is still running or did not finish. Reload in a minute, or run it again.</p>}
            {sel.status === "pending" && (
              <form action={recheck} className="mt-3"><input type="hidden" name="id" value={sel.id} />
                <GenerateButton className="rounded-lg border border-line px-3.5 py-2 text-[13.5px] text-ink" busyLabel="Checking…" message="Checking the claims against the sources. This can take a minute. Please keep this page open.">Check again</GenerateButton>
              </form>
            )}

            <h3 className={`${label} mt-6`}>What they wrote</h3>
            <p className="text-[14.5px] text-ink mt-2 whitespace-pre-line">{p.summary}</p>
            {(p.insight.whatsWorking || p.insight.whyItMatters || p.insight.whatsNext) && (
              <dl className="mt-3 text-[14px] grid gap-2">
                {p.insight.whatsWorking && <div><dt className="text-muted inline">Working: </dt><dd className="inline">{p.insight.whatsWorking}</dd></div>}
                {p.insight.whyItMatters && <div><dt className="text-muted inline">Why it matters: </dt><dd className="inline">{p.insight.whyItMatters}</dd></div>}
                {p.insight.whatsNext && <div><dt className="text-muted inline">Next: </dt><dd className="inline">{p.insight.whatsNext}</dd></div>}
              </dl>
            )}
            {p.metrics.length > 0 && <p className="text-[13.5px] text-muted mt-3">{p.metrics.map((m) => `${m.label}: ${m.value}`).join(" · ")}</p>}
            {p.implementers.length > 0 && <p className="text-[13.5px] text-muted mt-1">Partners: {p.implementers.join(", ")}</p>}
            {p.funders.length > 0 && <p className="text-[13.5px] text-muted mt-1">Funders: {p.funders.join(", ")}</p>}
            <p className="text-[13.5px] text-muted mt-1">From {sel.contributor.name} ({sel.contributor.email}){sel.contributor.organisation ? `, ${sel.contributor.organisation}` : ""}</p>

            {(p.documents ?? []).length > 0 && (
              <>
                <h3 className={`${label} mt-6`}>Uploaded proof</h3>
                <ul className="mt-2 text-[14px]">
                  {p.documents.map((d) => (
                    <li key={d.key}><a className="underline text-teal" href={`/api/admin/solutions/proof/${d.key.split("/").pop()}`}>{d.name}</a>{d.note ? <span className="text-muted"> · {d.note}</span> : null}</li>
                  ))}
                </ul>
              </>
            )}

            {p.images.length > 0 && (
              <>
                <h3 className={`${label} mt-6`}>Photos (an editor sees each before it is shown)</h3>
                <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {p.images.map((im) => (
                    <figure key={im.key} className="m-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={`/api/solutions/image/${im.key.split("/").pop()!.replace(".webp", "")}`} alt={im.alt || im.caption || "Contributed photo"} className="w-full h-[120px] object-cover rounded-lg border border-line" />
                      <figcaption className="text-[12px] text-muted mt-1">{im.caption || "No caption"} · {im.credit}</figcaption>
                    </figure>
                  ))}
                </div>
              </>
            )}

            {sel.status === "pending" ? (
              <div className="mt-8 grid gap-4 sm:grid-cols-2">
                <form action={approve} className="rounded-xl border border-line p-4 grid gap-3 content-start">
                  <input type="hidden" name="id" value={sel.id} />
                  {isWeak(v ?? null) && (
                    <label className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" name="anyway" className="mt-1" /> The check found problems or has not finished. Approve anyway.</label>
                  )}
                  {sp.error === "duplicate" && (
                    <label className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" name="different" className="mt-1" /> This is a different programme. Publish it as well.</label>
                  )}
                  <button className="rounded-lg bg-teal px-4 py-2.5 text-white text-[14.5px] font-medium">Approve and publish</button>
                </form>
                <form action={reject} className="rounded-xl border border-line p-4 grid gap-3 content-start">
                  <input type="hidden" name="id" value={sel.id} />
                  <select name="reason" aria-label="Reason" className="rounded-lg border border-line px-3 py-2 text-[14px]">{REASONS.map((r) => <option key={r}>{r}</option>)}</select>
                  <button className="rounded-lg border border-line px-4 py-2.5 text-[14.5px] text-ink">Reject</button>
                </form>
              </div>
            ) : (
              <p className="mt-6 text-[14px] text-muted">
                {sel.status === "approved" ? <>Approved by {sel.decided_by}. <Link className="underline" href={`/factsheet/${sel.fact_sheet_slug}`}>View the fact sheet</Link></> : <>Rejected by {sel.decided_by}{sel.reject_reason ? `: ${sel.reject_reason}` : ""}.</>}
              </p>
            )}
          </article>
        ) : <div className="rounded-xl border border-dashed border-line p-8 text-[14px] text-muted">Pick a solution on the left.</div>}
      </div>
    </div>
  );
}
