import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";

/**
 * Public pages keep a saved copy and read the database only when something is
 * published (refreshPublic below), with a weekly rebuild as a safety net. Every
 * visit that reaches the database keeps it awake for at least five minutes, and
 * that awake time is what Neon counts.
 *
 * If you add a way to change public content, call refreshPublic() after the write.
 * Scripts can't reach the site's cache: they call refreshLiveSite() (./refresh-live).
 */
const WEEK = 604800;

export type PublicScope = "solutions" | "directory" | "entries" | "landscapes" | "library";
const tagOf = (s: PublicScope) => `public-${s}`;

/** Pages that read the database directly. Pages built on cachedPublic() data also refresh through its tag. */
const PAGES: Record<PublicScope, string[]> = {
  solutions: ["/(public)", "/(public)/principles", "/(public)/factsheet/[slug]"],
  directory: ["/(public)"],
  entries: ["/(public)", "/(public)/entry/[slug]", "/(public)/theme/[slug]", "/(public)/organisation/[slug]", "/(public)/landscape/[slug]"],
  landscapes: [
    "/(public)/landscapes", "/(public)/landscape/[slug]", "/(public)/landscape/[slug]/budget", "/(public)/landscape/[slug]/insights",
    "/(public)/landscape/[slug]/climate", "/(public)/landscape/[slug]/library",
  ],
  library: [],
};
export const ALL_SCOPES = Object.keys(PAGES) as PublicScope[];

/**
 * Save a database read until its scope is refreshed. Results are stored as JSON
 * (dates come back as strings). Errors are never saved. Scripts have no cache,
 * so there it simply runs the read.
 */
export function cachedPublic<A extends unknown[], R>(fn: (...args: A) => Promise<R>, key: string, scope: PublicScope, revalidate = WEEK): (...args: A) => Promise<R> {
  const cached = unstable_cache(fn, [key], { tags: [tagOf(scope)], revalidate });
  return async (...args) => {
    try {
      return await cached(...args);
    } catch (e) {
      if (/incrementalCache missing/.test((e as Error).message)) return fn(...args);
      throw e;
    }
  };
}

/** Rebuild the public pages that show this content on their next visit. Call after the write. */
export function refreshPublic(...scopes: PublicScope[]): void {
  try {
    for (const s of scopes) {
      revalidateTag(tagOf(s));
      for (const p of PAGES[s]) revalidatePath(p, "page");
    }
    if (scopes.includes("entries")) revalidatePath("/sitemap.xml");
  } catch (e) {
    // Outside a Next.js request (scripts): nothing to refresh here.
    if (!/static generation store missing/.test((e as Error).message)) console.error("[cache] refresh failed:", (e as Error).message);
  }
}
