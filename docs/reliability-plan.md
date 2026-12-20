# Keeping the Transformation Hub up: measures and plan

Honest framing: no site is "never down". The aim is (1) fewer things that can fail, (2) the public pages keep working when a part fails, (3) we hear about a failure within minutes, (4) recovery takes minutes, not hours, and no data is lost.

Audit date: 20 Dec 2026. Live: hub.agroecologyindia.org on Vercel; database on Neon (project "CAT hub", Singapore, compute never suspends).

## What the audit found

| # | Finding | Risk |
|---|---|---|
| 1 | Home, fact sheet, map and Ask pages read the database on every visit (no caching). Home took ~4 s, map ~2.4 s. | A slow or failed database takes the front door down; slow for everyone |
| 2 | No uptime check and no alert. We learn about an outage from a user. | Long, unnoticed outages |
| 3 | No error tracking beyond console logs. | Bugs found late |
| 4 | Neon keeps only **6 hours** of restore history. | A bad change or deletion noticed the next day cannot be undone |
| 5 | No last-resort error page if the root layout fails. | Blank screen |
| 6 | One database connection per server instance, no query time limit. | A slow query holds a page until the platform timeout |
| 7 | Third-party dependencies (Claude API, Voyage, R2 storage, Google Drive) each a point of failure for features, not for the whole site. | Features degrade |
| 8 | Deploys go straight from `main` to live. | A bad deploy is live to everyone until reverted |

## Done today (Phase 1, shipped)

- **Cached pages**: home and every fact sheet are now served from the edge cache and rebuilt in the background every 60 s. If the database is slow or down, the last good copy keeps being served. Tested: with the database unreachable, both still answered 200. Home went from ~4 s to ~16 ms.
- **/api/health**: returns 200 when the site and database answer, 503 when the database does not. Shows nothing else. For uptime monitors.
- **Last-resort error page** (`app/global-error.tsx`): plain page with a "Try again" button instead of a blank screen.

## Phase 2: this week (needs a decision or an account from you)

1. **Uptime monitoring + alerts** (30 min). Free tier of Better Stack or UptimeRobot: check `/api/health` and `/` every minute from outside, alert by email/WhatsApp to Sandeep and Chiranjit. This is the single most valuable step. I cannot create the account for you.
2. **Longer database history** (5 min, small cost). Raise Neon "history retention" from 6 hours to 7 days (Neon console, Settings, Storage). Gives point-in-time restore for a week. Also schedule a daily snapshot.
3. **Error tracking**: Sentry free plan (or Vercel's built-in error view). Add the DSN to Vercel env vars; I wire it in.
4. **Make /map degrade gracefully**: it filters by URL parameters so it cannot be fully cached. I will cache the data query (60 s, keep-last-good) and show a "temporarily unavailable, showing saved data" state if the database fails.
5. **Time limits**: 8-10 s database query limit on public pages only (admin and ingestion keep long limits), and a 15 s limit on every outbound fetch, so a slow partner can never hold a page.

## Phase 3: this month

6. **Ask fallback**: if the Claude API or search index fails, Ask shows a friendly "Ask is resting, browse the Atlas" state instead of an error. Daily AI budget already caps cost.
7. **Safer deploys**: protect `main` (pull request + passing build required), use Vercel preview deployments for review, and keep **Instant Rollback** as the standard first response to any bad deploy (one click, under a minute).
8. **Automated smoke test after each deploy**: hit `/`, `/map`, a fact sheet, `/api/health`; alert if any fails.
9. **Dependency hygiene**: Dependabot weekly, `npm audit` in CI.
10. **Offsite backup**: weekly logical dump of the database to a separate storage bucket (not the same R2 bucket), kept 8 weeks. Quarterly restore test on a Neon branch.
11. **Load test** the public pages before any launch or press push (ISR makes this cheap).

## If the site goes down: runbook

1. Open `https://hub.agroecologyindia.org/api/health`. 200 = the site is fine, check your network. 503 = database. No response = hosting.
2. Bad deploy? Vercel dashboard, Deployments, pick the last good one, **Instant Rollback**. Done in under a minute.
3. Database 503? Neon console: check the project status page; compute never suspends so this is usually a Neon incident or a runaway query (Monitoring, Queries). Cached pages keep serving meanwhile.
4. Bad data change? Neon: restore the branch to a time before the change (works only within the retention window, hence step 2 above).
5. Tell users: pinned note on the Hub's social handles; update when fixed.

## What I will not promise

Hosting, database and DNS providers have their own outages (typically 99.9%+, i.e. under ~9 hours a year). Caching means most of the public site still works through short database outages; a Vercel-wide or DNS outage cannot be fixed from our side.
