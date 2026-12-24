/**
 * For scripts that change the live database: ask the live site to rebuild its
 * saved pages. Best-effort; says clearly when it didn't work.
 */
export async function refreshLiveSite(): Promise<boolean> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.warn("Live pages NOT refreshed: CRON_SECRET is not set.");
    return false;
  }
  try {
    const r = await fetch("https://hub.agroecologyindia.org/api/cron/refresh", {
      method: "POST", headers: { authorization: `Bearer ${secret}` }, redirect: "error", signal: AbortSignal.timeout(30_000),
    });
    if (!r.ok) throw new Error(`the site answered ${r.status}`);
    console.log("Live pages refreshed.");
    return true;
  } catch (e) {
    console.warn(`Live pages NOT refreshed: ${(e as Error).message}. They will show the old content until refreshed.`);
    return false;
  }
}
