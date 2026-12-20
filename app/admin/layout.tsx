import { sql } from "drizzle-orm";
import { requireAdmin } from "@/lib/auth/guard";
import { signOut } from "@/auth";
import { db } from "@/lib/db";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { QuickJump } from "@/components/admin/QuickJump";
import { LogOut } from "lucide-react";

/**
 * Admin desk shell: a left sidebar (grouped sections, search, counts, signed-in person) and a
 * quiet white work area. Access is gated by Auth.js: requireAdmin() redirects anyone who isn't a
 * signed-in editor/admin to /signin (middleware enforces the same on the edge).
 */
export const metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

async function queueCounts(): Promise<Record<string, number>> {
  try {
    const r = (await db.execute(sql`
      SELECT
        (SELECT count(*)::int FROM "cat".org_submissions WHERE status = 'pending') AS subs`)) as unknown as { rows: { subs: number }[] };
    const { countPendingSolutions } = await import("@/lib/solutions/submissions");
    return { "/admin/submissions": r.rows[0]?.subs ?? 0, "/admin/solutions": await countPendingSolutions().catch(() => 0) };
  } catch {
    return {};
  }
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireAdmin();
  const email = session.user?.email ?? "";
  const role = (session.user as { role?: string }).role ?? "";
  const counts = await queueCounts();

  return (
    <div className="min-h-dvh bg-white relative z-10 text-ink">
      <AdminSidebar
        isAdmin={role === "admin"}
        email={email}
        role={role}
        counts={counts}
        signOutSlot={
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/signin" });
            }}
          >
            <button type="submit" title="Sign out" aria-label="Sign out" className="grid place-items-center w-8 h-8 rounded-lg text-muted hover:text-ink hover:bg-black/[0.05]">
              <LogOut size={15} strokeWidth={1.75} />
            </button>
          </form>
        }
      />
      <QuickJump isAdmin={role === "admin"} hideTrigger />
      <main className="md:pl-[248px]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 py-7 w-full">{children}</div>
      </main>
    </div>
  );
}
