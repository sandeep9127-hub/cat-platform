import { LANDSCAPES } from "@/lib/data/landscapes";

/** Names a factsheet may use for its landscape near the top (checked case-insensitively). */
const NAMES: Record<string, string[]> = {
  "khatarshnong-laitkroh": ["khasi", "khatarshnong"],
  vempalli: ["vempalli"],
};

export class WrongLandscapeError extends Error {}

/**
 * Guard against a file that carries another landscape's factsheet (the file
 * shared as Ahwa's held the Khasi factsheet): the landscape must be named in
 * the first part of the document, and no other landscape's name may lead it.
 */
export function checkFactsheetLandscape(slug: string, text: string): void {
  const head = text.slice(0, 600).toLowerCase();
  const names = NAMES[slug] ?? [LANDSCAPES[slug]?.name.toLowerCase() ?? slug];
  const own = Math.min(...names.map((n) => (head.includes(n) ? head.indexOf(n) : Infinity)));
  let other: { slug: string; at: number } | null = null;
  for (const s of Object.keys(LANDSCAPES)) {
    if (s === slug) continue;
    for (const n of NAMES[s] ?? [LANDSCAPES[s].name.toLowerCase()]) {
      const at = head.indexOf(n);
      if (at >= 0 && (!other || at < other.at)) other = { slug: s, at };
    }
  }
  if (!Number.isFinite(own) || (other && other.at < own)) {
    const seen = other ? LANDSCAPES[other.slug]?.name ?? other.slug : "another landscape";
    throw new WrongLandscapeError(
      `This file is named for ${LANDSCAPES[slug]?.name ?? slug} but its text is ${seen}'s factsheet; not loaded`,
    );
  }
}
