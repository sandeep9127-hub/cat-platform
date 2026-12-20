import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { sql } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { writeAudit } from "@/lib/audit";
import { getAgentConfig, saveAgentConfig } from "@/lib/agent/config";
import { AGENT_ACTIONS, findQualifying, runAgent, undoAgentAction, usedInLast24h } from "@/lib/agent/run";
import { GenerateButton } from "@/components/admin/GenerateButton";

export const dynamic = "force-dynamic";
export const maxDuration = 300;
export const metadata = { title: "Agent mode · Admin" };

async function adminOnly() {
  const session = await auth();
  const u = session?.user as { id?: string; role?: string; email?: string | null } | undefined;
  if (u?.role !== "admin") redirect("/admin/inbox");
  return { id: u.id ?? null, email: u.email ?? null };
}

async function save(form: FormData) {
  "use server";
  const who = await adminOnly();
  const was = await getAgentConfig();
  const next = {
    enabled: form.get("enabled") === "on",
    threshold: Math.min(1, Math.max(0.5, Number(form.get("threshold")) / 100 || 0.9)),
    dailyCap: Math.min(100, Math.max(1, Math.round(Number(form.get("dailyCap")) || 20))),
    scopes: { candidates: form.get("s_candidates") === "on", submissions: form.get("s_submissions") === "on", factsheets: form.get("s_factsheets") === "on" },
  };
  await saveAgentConfig(next);
  await writeAudit({ actorUserId: who.id, actorEmail: who.email, action: "agent.settings", entityType: "agent", meta: { from: was, to: next } });
  revalidatePath("/admin/agent");
  redirect("/admin/agent?ok=saved");
}

async function runNow() {
  "use server";
  const who = await adminOnly();
  const cfg = await getAgentConfig();
  if (!cfg.enabled) redirect("/admin/agent?ok=off");
  const r = await runAgent({ budgetMs: 240_000 });
  await writeAudit({ actorUserId: who.id, actorEmail: who.email, action: "agent.run", entityType: "agent", meta: { handled: r.items.length, stopped: r.stopped ?? null } });
  revalidatePath("/admin/agent");
  redirect(`/admin/agent?ok=ran&n=${r.items.length}`);
}

async function undo(form: FormData) {
  "use server";
  const who = await adminOnly();
  const msg = await undoAgentAction(String(form.get("id") || ""), who);
  revalidatePath("/admin/agent");
  redirect(`/admin/agent?ok=${encodeURIComponent(msg)}`);
}

type Act = { id: string; action: string; entity_id: string; meta: Record<string, unknown> | null; created_at: string; undone: boolean };
const KIND: Record<string, string> = {
  "agent.submission.approved": "Organisation approved",
  "agent.factsheet.published": "Fact sheet published",
  "agent.candidate.promoted": "Candidate turned into a fact sheet",
};
const card = "rounded-xl border border-line bg-white";

export default async function AgentPage({ searchParams }: { searchParams: Promise<{ ok?: string; n?: string }> }) {
  await adminOnly();
  const sp = await searchParams;
  const cfg = await getAgentConfig();
  const used = await usedInLast24h();
  const would = await findQualifying(cfg);
  const recent = ((await db.execute(sql`
    SELECT a.id, a.action, a.entity_id, a.meta, a.created_at,
      EXISTS (SELECT 1 FROM "cat".audit_log u WHERE u.action = 'agent.undone' AND u.meta->>'of' = a.id::text) AS undone
    FROM "cat".audit_log a WHERE a.action IN (${sql.join(AGENT_ACTIONS.map((x) => sql`${x}`), sql`, `)})
    ORDER BY a.created_at DESC LIMIT 30`)) as unknown as { rows: Act[] }).rows;
  const pct = Math.round(cfg.threshold * 100);
  const msg = sp.ok === "saved" ? "Settings saved." : sp.ok === "off" ? "Agent mode is off. Switch it on and save first." : sp.ok === "ran" ? `Agent run finished: ${sp.n} item${sp.n === "1" ? "" : "s"} handled.` : sp.ok ?? null;

  return (
    <div className="space-y-6 max-w-[900px]">
      <header>
        <h1 className="font-sans font-semibold text-[22px] tracking-[-0.02em] text-ink m-0">Agent mode</h1>
        <p className="text-[13.5px] text-muted mt-0.5 m-0">Approves and publishes the items it is most sure about, so editors only see the doubtful ones. Everything it does is logged and can be undone.</p>
      </header>
      {msg && <div className="rounded-lg bg-teal/10 text-deep-teal px-4 py-2.5 text-[13.5px]">{msg}</div>}

      <form action={save} className={`${card} p-5 space-y-5`}>
        <label className="flex items-start gap-3">
          <input type="checkbox" name="enabled" defaultChecked={cfg.enabled} className="mt-1 w-4 h-4" />
          <span>
            <span className="block text-[15px] font-medium text-ink">Agent mode is {cfg.enabled ? "on" : "off"}</span>
            <span className="block text-[13px] text-muted">When on, it runs every day at about 9 am IST, or whenever you press Run now. Only admins can change this.</span>
          </span>
        </label>
        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block text-[13px] text-ink-soft">Confidence needed (%)
            <input type="number" name="threshold" min={50} max={100} defaultValue={pct} className="mt-1 block w-full h-10 px-3 rounded-lg ring-1 ring-line bg-white text-[14px]" />
          </label>
          <label className="block text-[13px] text-ink-soft">Most items in 24 hours
            <input type="number" name="dailyCap" min={1} max={100} defaultValue={cfg.dailyCap} className="mt-1 block w-full h-10 px-3 rounded-lg ring-1 ring-line bg-white text-[14px]" />
          </label>
        </div>
        <fieldset className="space-y-2 border-0 p-0 m-0">
          <legend className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted mb-1">What it may handle</legend>
          <label className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" name="s_candidates" defaultChecked={cfg.scopes.candidates} className="mt-1" /><span>Discovery candidates: turn into a fact sheet (which publishes itself only if well sourced)</span></label>
          <label className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" name="s_submissions" defaultChecked={cfg.scopes.submissions} className="mt-1" /><span>New organisation submissions where every automatic check passes. Edits to existing organisations always go to a person.</span></label>
          <label className="flex items-start gap-2 text-[13.5px]"><input type="checkbox" name="s_factsheets" defaultChecked={cfg.scopes.factsheets} className="mt-1" /><span>Flagged fact sheets: publish</span></label>
        </fieldset>
        <button className="h-10 px-5 rounded-lg bg-deep-teal text-paper text-[13.5px] font-medium">Save settings</button>
      </form>

      <section className={`${card} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-ink m-0">Would handle now: {would.length}</h2>
            <p className="text-[13px] text-muted m-0 mt-0.5">Used {used} of {cfg.dailyCap} in the last 24 hours. Fact sheets from candidates take about a minute each, so a run does a few at a time.</p>
          </div>
          <form action={runNow}><GenerateButton className="h-10 px-5 rounded-lg ring-1 ring-line text-[13.5px] text-ink hover:bg-cream" busyLabel="Running…" message="The agent is working. This can take a few minutes. Please keep this page open.">Run now</GenerateButton></form>
        </div>
        {would.length > 0 && (
          <ul className="list-none p-0 mt-4 mb-0 divide-y divide-line text-[13.5px]">
            {would.slice(0, 25).map((i) => (
              <li key={`${i.kind}${i.id}`} className="py-2 flex gap-3">
                <span className="text-muted w-[88px] shrink-0 capitalize">{i.kind}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{i.title}</span>
                <span className="tabular-nums text-muted">{Math.round(i.confidence * 100)}%</span>
              </li>
            ))}
          </ul>
        )}
        {would.length === 0 && <p className="text-[13px] text-muted mt-3 mb-0">Nothing at {pct}% or more is waiting.</p>}
      </section>

      <section className={`${card} p-5`}>
        <h2 className="text-[15px] font-medium text-ink m-0">What the agent did</h2>
        {recent.length === 0 ? <p className="text-[13px] text-muted mt-2 mb-0">Nothing yet.</p> : (
          <ul className="list-none p-0 mt-3 mb-0 divide-y divide-line">
            {recent.map((a) => (
              <li key={a.id} className="py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px]">
                <span className="text-muted w-[150px] shrink-0">{KIND[a.action]}</span>
                <span className="min-w-0 flex-1 text-ink">{String(a.meta?.name ?? a.meta?.title ?? a.entity_id)}</span>
                <span className="text-[12px] text-muted tabular-nums">{new Date(a.created_at).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
                {a.undone ? <span className="text-[12px] text-muted">undone</span> : (
                  <form action={undo}><input type="hidden" name="id" value={a.id} /><button className="text-[12px] text-red-alert hover:underline">Undo</button></form>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
