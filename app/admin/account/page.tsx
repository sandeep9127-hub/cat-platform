import { redirect } from "next/navigation";
import { and, eq, isNull } from "drizzle-orm";
import { auth } from "@/auth";
import { db, schema } from "@/lib/db";
import { hashPassword, verifyPassword, passwordProblem } from "@/lib/auth/password";
import { writeAudit } from "@/lib/audit";
import { pwFingerprint } from "@/lib/auth/linkfp";
import { sendEmail } from "@/lib/notify/email";

export const dynamic = "force-dynamic";

/**
 * True when the person signed in through an emailed link in the last hour AND the account's password
 * is still the one it had at that sign-in. Setting a new password changes the stored hash, which
 * ends this for good: single use, decided from the same row the password lives in.
 */
function freshFromLink(session: { user?: unknown } | null, currentHash: string | null | undefined): boolean {
  const u = session?.user as { linkAt?: number | null; linkFp?: string | null } | undefined;
  return typeof u?.linkAt === "number" && Date.now() - u.linkAt < 60 * 60 * 1000 && !!u.linkFp && u.linkFp === pwFingerprint(currentHash);
}

async function changePassword(formData: FormData) {
  "use server";
  const session = await auth();
  const uid = (session?.user as { id?: string } | undefined)?.id;
  if (!uid) redirect("/signin");

  const current = String(formData.get("current") || "");
  const next = String(formData.get("next") || "");
  const confirm = String(formData.get("confirm") || "");

  if (next !== confirm) redirect("/admin/account?error=match");
  const weak = passwordProblem(next);
  if (weak) redirect("/admin/account?error=weak");

  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, uid!)).limit(1);
  if (!u) redirect("/signin");
  // If a password already exists, require the current one, unless they just signed in
  // with an emailed link (forgot-password) or have no password yet.
  if (u.passwordHash && !freshFromLink(session, u.passwordHash) && !verifyPassword(current, u.passwordHash)) {
    redirect("/admin/account?error=current");
  }

  // Compare-and-swap on the old hash: if another request changed the password meanwhile, this one fails.
  const changed = await db.update(schema.users).set({ passwordHash: hashPassword(next) })
    .where(and(eq(schema.users.id, uid!), u.passwordHash ? eq(schema.users.passwordHash, u.passwordHash) : isNull(schema.users.passwordHash)))
    .returning({ id: schema.users.id });
  if (!changed.length) redirect("/admin/account?error=current");
  await writeAudit({
    actorUserId: uid ?? null,
    actorEmail: session?.user?.email ?? null,
    action: "account.password_changed",
    entityType: "user",
    entityId: uid ?? null,
  });
  // Tell the account owner, so an unexpected change is noticed.
  if (u.email) {
    await sendEmail({
      to: u.email,
      subject: "Your CAT Hub admin password was changed",
      text: "The password for your CAT Hub admin account was just changed. If this was not you, sign in with an emailed link and change it again, and tell the team.",
    });
  }
  redirect("/admin/account?ok=1");
}

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string; error?: string }>;
}) {
  const sp = await searchParams;
  const session = await auth();
  const email = session?.user?.email ?? "";
  const uid = (session?.user as { id?: string } | undefined)?.id;
  const [u] = uid
    ? await db.select().from(schema.users).where(eq(schema.users.id, uid)).limit(1)
    : [];
  const hasPassword = Boolean(u?.passwordHash);
  const needsCurrent = hasPassword && !freshFromLink(session, u?.passwordHash);

  const input =
    "w-full px-4 py-2.5 rounded-card bg-paper border border-line text-[14px] text-ink placeholder:text-muted focus:outline-none focus:border-teal transition-colors";

  return (
    <div className="space-y-6 max-w-[440px]">
      <header>
        <span className="mono-label">Account</span>
        <h1 className="font-serif text-[32px] sm:text-[40px] font-normal tracking-[-0.02em] text-ink mt-2">
          {hasPassword ? "Change password" : "Set a password"}
        </h1>
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted mt-2">{email}</p>
        {hasPassword && !needsCurrent ? (
          <p className="text-[13.5px] text-ink-soft mt-3">
            You signed in with an emailed link, so you can choose a new password without the old one.
          </p>
        ) : null}
      </header>

      {sp.ok ? (
        <div className="rounded-card border border-teal/30 bg-teal/10 text-deep-teal px-4 py-3 text-[13.5px]">
          Password updated. Use it next time you sign in.
        </div>
      ) : null}
      {sp.error ? (
        <div className="rounded-card border border-red-alert/30 bg-red-alert/10 text-red-alert px-4 py-3 text-[13.5px]">
          {sp.error === "match"
            ? "The two passwords do not match."
            : sp.error === "weak"
              ? "Password must be at least 8 characters."
              : "Your current password is wrong."}
        </div>
      ) : null}

      <form action={changePassword} className="flex flex-col gap-3">
        {needsCurrent ? (
          <label className="flex flex-col gap-1.5">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">Current password</span>
            <input type="password" name="current" autoComplete="current-password" className={input} />
          </label>
        ) : null}
        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">New password</span>
          <input type="password" name="next" required minLength={8} autoComplete="new-password" className={input} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-muted">Confirm new password</span>
          <input type="password" name="confirm" required minLength={8} autoComplete="new-password" className={input} />
        </label>
        <button className="mt-1 w-fit rounded-full bg-deep-teal text-paper px-6 py-2.5 text-[13px] font-medium hover:bg-teal active:scale-[0.98] transition-[transform,background-color] duration-150">
          {hasPassword ? "Update password" : "Set password"}
        </button>
      </form>
    </div>
  );
}
