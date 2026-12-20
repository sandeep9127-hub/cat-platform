/**
 * Primary admins: owners of the desk. Other admins cannot demote, remove, or
 * change the password of a primary admin from the Team page; only the primary
 * admin themselves can change their own password (Account page).
 * Override the list with PRIMARY_ADMIN_EMAILS (comma-separated).
 */
const DEFAULT_PRIMARY = ["sandeep9127@gmail.com", "sandeep@agroecologyindia.org"];

export function primaryAdminEmails(): string[] {
  const env = (process.env.PRIMARY_ADMIN_EMAILS ?? "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return env.length ? env : DEFAULT_PRIMARY;
}

export function isPrimaryAdmin(email: string | null | undefined): boolean {
  return !!email && primaryAdminEmails().includes(email.trim().toLowerCase());
}
