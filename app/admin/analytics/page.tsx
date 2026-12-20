import { sql } from "drizzle-orm";
import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analytics · Admin" };

type R<T> = { rows: T[] };
const q = async <T,>(s: ReturnType<typeof sql>) => ((await db.execute(s)) as unknown as R<T>).rows;
const card = "rounded-xl border border-line bg-white p-4";

function Bars({ data, color = "bg-teal" }: { data: { label: string; n: number }[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.n));
  return (
    <div className="flex items-end gap-1.5 h-28" role="img" aria-label={data.map((d) => `${d.label}: ${d.n}`).join(", ")}>
      {data.map((d) => (
        <div key={d.label} className="flex-1 min-w-0 flex flex-col items-center justify-end gap-1 h-full">
          <span className="text-[10.5px] text-muted tabular-nums">{d.n || ""}</span>
          <div className={`w-full rounded-t ${color}`} style={{ height: `${Math.max(d.n ? 4 : 0, (d.n / max) * 80)}%` }} />
          <span className="text-[10px] text-muted truncate max-w-full">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

/** Fill in weeks with no rows so the chart always shows the last 8 weeks. */
function weeks(rows: { wk: string; n: number }[]) {
  const map = new Map(rows.map((r) => [new Date(r.wk).toISOString().slice(0, 10), r.n]));
  const out: { label: string; n: number }[] = [];
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); // Monday this week
  for (let i = 7; i >= 0; i--) {
    const w = new Date(d); w.setUTCDate(w.getUTCDate() - i * 7);
    out.push({ label: w.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }), n: map.get(w.toISOString().slice(0, 10)) ?? 0 });
  }
  return out;
}

export default async function Analytics() {
  const [fs] = await q<{ published: number; flagged: number; merged: number }>(sql`
    SELECT count(*) FILTER (WHERE status='published')::int published, count(*) FILTER (WHERE status='flagged')::int flagged,
           count(*) FILTER (WHERE status='merged')::int merged FROM "cat".solution_factsheets`);
  const [orgs] = await q<{ n: number; self: number }>(sql`SELECT count(*)::int n, count(*) FILTER (WHERE provenance='self_submitted')::int self FROM "cat".directory_orgs WHERE is_published`);
  const subs = await q<{ status: string; n: number }>(sql`SELECT status, count(*)::int n FROM "cat".org_submissions GROUP BY status`);
  const sub = Object.fromEntries(subs.map((s) => [s.status, s.n]));
  const cands = await q<{ status: string; n: number }>(sql`SELECT status::text, count(*)::int n FROM "cat".discovery_candidates GROUP BY status`);
  const cand = Object.fromEntries(cands.map((s) => [s.status, s.n]));
  const [wait] = await q<{ avg_days: number | null; oldest: number | null }>(sql`
    SELECT round(avg(extract(epoch FROM now()-created_at)/86400)::numeric,1)::float avg_days, max(floor(extract(epoch FROM now()-created_at)/86400))::int oldest
    FROM "cat".org_submissions WHERE status='pending'`);
  const sheetsWk = weeks(await q(sql`SELECT date_trunc('week', created_at) wk, count(*)::int n FROM "cat".solution_factsheets WHERE status='published' AND created_at > now() - interval '8 weeks' GROUP BY 1`));
  const subsWk = weeks(await q(sql`SELECT date_trunc('week', created_at) wk, count(*)::int n FROM "cat".org_submissions WHERE created_at > now() - interval '8 weeks' GROUP BY 1`));
  const decisionsWk = weeks(await q(sql`SELECT date_trunc('week', created_at) wk, count(*)::int n FROM "cat".audit_log
    WHERE action ~ '^(submission\\.(new|edit)\\.approved|submission\\.rejected|factsheet\\.|candidate\\.|agent\\.(submission|factsheet|candidate))' AND created_at > now() - interval '8 weeks' GROUP BY 1`));
  const reasons = await q<{ reason: string; n: number }>(sql`SELECT coalesce(nullif(meta->>'reason',''), 'No reason given') reason, count(*)::int n
    FROM "cat".audit_log WHERE action='submission.rejected' GROUP BY 1 ORDER BY 2 DESC LIMIT 6`);
  const [ag] = await q<{ d7: number; d30: number; undone: number }>(sql`
    SELECT count(*) FILTER (WHERE action LIKE 'agent.%' AND action <> 'agent.undone' AND action <> 'agent.settings' AND action <> 'agent.run' AND created_at > now()-interval '7 days')::int d7,
           count(*) FILTER (WHERE action LIKE 'agent.%' AND action <> 'agent.undone' AND action <> 'agent.settings' AND action <> 'agent.run' AND created_at > now()-interval '30 days')::int d30,
           count(*) FILTER (WHERE action = 'agent.undone')::int undone FROM "cat".audit_log`);
  const people = await q<{ who: string; n: number }>(sql`SELECT coalesce(actor_email,'system') who, count(*)::int n FROM "cat".audit_log
    WHERE created_at > now()-interval '30 days' AND action !~ '^(account|agent\\.settings|submission\\.notified)' GROUP BY 1 ORDER BY 2 DESC LIMIT 6`);
  const decided = (sub.approved ?? 0) + (sub.rejected ?? 0);

  const stat = (label: string, value: string | number, hint?: string) => (
    <div className={card}>
      <p className="m-0 text-[12px] text-muted">{label}</p>
      <p className="m-0 mt-1 text-[26px] font-semibold tracking-[-0.02em] text-ink tabular-nums">{value}</p>
      {hint && <p className="m-0 mt-0.5 text-[12px] text-muted">{hint}</p>}
    </div>
  );

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-sans font-semibold text-[22px] tracking-[-0.02em] text-ink m-0">Analytics</h1>
        <p className="text-[13.5px] text-muted mt-0.5 m-0">How the Hub&apos;s content and review work are going. Website traffic is in Vercel Analytics.</p>
      </header>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stat("Fact sheets published", fs.published, `${fs.flagged} held for review · ${fs.merged} merged`)}
        {stat("Organisations listed", orgs.n, `${orgs.self} added by submission`)}
        {stat("Submissions waiting", sub.pending ?? 0, wait?.avg_days != null ? `average ${wait.avg_days} days · oldest ${wait.oldest} days` : "none waiting")}
        {stat("Discovery candidates", cand.pending_triage ?? 0, `${cand.promoted_to_draft ?? 0} promoted · ${cand.dismissed ?? 0} dismissed`)}
      </section>

      <section className="grid lg:grid-cols-3 gap-3">
        <div className={card}><h2 className="m-0 mb-3 text-[13.5px] font-medium text-ink">Fact sheets published per week</h2><Bars data={sheetsWk} /></div>
        <div className={card}><h2 className="m-0 mb-3 text-[13.5px] font-medium text-ink">Submissions received per week</h2><Bars data={subsWk} color="bg-amber-deep" /></div>
        <div className={card}><h2 className="m-0 mb-3 text-[13.5px] font-medium text-ink">Review decisions per week</h2><Bars data={decisionsWk} color="bg-deep-teal" /></div>
      </section>

      <section className="grid lg:grid-cols-3 gap-3">
        <div className={card}>
          <h2 className="m-0 mb-2 text-[13.5px] font-medium text-ink">Submission outcomes</h2>
          <p className="m-0 text-[13px] text-ink-soft">{sub.approved ?? 0} approved, {sub.rejected ?? 0} rejected{decided ? ` (${Math.round(((sub.approved ?? 0) / decided) * 100)}% approved)` : ""}</p>
          <ul className="list-none p-0 mt-3 mb-0 space-y-1.5 text-[13px]">
            {reasons.length === 0 ? <li className="text-muted">No rejections recorded.</li> : reasons.map((r) => (
              <li key={r.reason} className="flex justify-between gap-3"><span className="text-ink-soft truncate">{r.reason}</span><span className="tabular-nums text-muted">{r.n}</span></li>
            ))}
          </ul>
        </div>
        <div className={card}>
          <h2 className="m-0 mb-2 text-[13.5px] font-medium text-ink">Agent mode</h2>
          <p className="m-0 text-[13px] text-ink-soft">{ag.d7} handled in 7 days · {ag.d30} in 30 days · {ag.undone} undone</p>
          <Link href="/admin/agent" className="inline-block mt-3 text-[13px] text-deep-teal hover:underline">Open agent settings</Link>
        </div>
        <div className={card}>
          <h2 className="m-0 mb-2 text-[13.5px] font-medium text-ink">Most active, last 30 days</h2>
          <ul className="list-none p-0 m-0 space-y-1.5 text-[13px]">
            {people.map((p) => <li key={p.who} className="flex justify-between gap-3"><span className="text-ink-soft truncate">{p.who}</span><span className="tabular-nums text-muted">{p.n}</span></li>)}
          </ul>
        </div>
      </section>
    </div>
  );
}
