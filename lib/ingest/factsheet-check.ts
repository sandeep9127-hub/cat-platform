import { LANDSCAPES } from "@/lib/data/landscapes";

/**
 * Structural guard that a factsheet file really is the named landscape's
 * factsheet (the file shared as Ahwa's held the Khasi factsheet). A file
 * passes only when:
 *   1. the landscape's name appears as a whole word in the title or first
 *      heading (the first few blocks of the document);
 *   2. its district or state (from LANDSCAPES) appears in the document;
 *   3. across the whole document, no other landscape's name is mentioned more
 *      often than this landscape's.
 * The file-name rule (plan.ts factsheetSlug) decides which landscape a file is
 * FOR (including the "Vemaplli" spelling); this check only confirms the content.
 */

/** Whole-word names a factsheet may use for its landscape. */
const NAMES: Record<string, string[]> = {
  "khatarshnong-laitkroh": ["Khasi", "Khatarshnong"],
};

export class WrongLandscapeError extends Error {}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (n: string) => new RegExp(`\\b${esc(n)}\\b`, "gi");
const has = (text: string, n: string) => new RegExp(`\\b${esc(n)}\\b`, "i").test(text);
const namesOf = (slug: string) => NAMES[slug] ?? [LANDSCAPES[slug]?.name ?? slug];
const count = (text: string, names: string[]) => names.reduce((n, nm) => n + (text.match(wordRe(nm))?.length ?? 0), 0);

/** District and state words for a landscape, e.g. ["Ramgarh", "Jharkhand"]. */
export function placeWords(slug: string): string[] {
  const p = LANDSCAPES[slug];
  if (!p) return [];
  const district = p.district
    .split(/[,(]/)
    .map((x) => x.replace(/\b(district|subdivision|formerly)\b/gi, "").replace(/[)]/g, "").trim())
    .filter((x) => x.length > 2);
  const state = p.region.includes(",") ? [p.region.split(",").pop()!.trim()] : [];
  // A district like "YSR Kadapa" is also written "Kadapa".
  const parts = district.flatMap((d) => (d.includes(" ") ? [d, ...d.split(" ").filter((w) => w.length > 3)] : [d]));
  return [...new Set([...parts, ...state])];
}

/**
 * @param headBlocks the title and first headings or table cells, in order
 * @param fullText   the whole document's text
 */
export function checkFactsheetLandscape(slug: string, headBlocks: string[], fullText: string): void {
  const name = LANDSCAPES[slug]?.name ?? slug;
  const own = namesOf(slug);
  const head = headBlocks.join(" \n ");
  if (!own.some((n) => has(head, n)))
    throw new WrongLandscapeError(`This file is named for ${name} but its title does not name ${name}; not loaded`);

  const places = placeWords(slug);
  if (places.length && !places.some((w) => has(fullText, w)))
    throw new WrongLandscapeError(`This file is named for ${name} but never mentions ${places.join(" or ")}; not loaded`);

  const mine = count(fullText, own);
  for (const other of Object.keys(LANDSCAPES)) {
    if (other === slug) continue;
    const theirs = count(fullText, namesOf(other));
    if (theirs > mine)
      throw new WrongLandscapeError(
        `This file is named for ${name} but is mostly about ${LANDSCAPES[other].name} (${theirs} mentions against ${mine}); not loaded`,
      );
  }
}
