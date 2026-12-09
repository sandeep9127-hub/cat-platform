import { LANDSCAPE_FACTSHEETS, type FactTable } from "@/lib/data/landscape-factsheets";

/**
 * "The landscape in detail": the factsheet's own tables (people, climate and
 * agroclimatic features, land use, ecosystems, landholdings), copied as
 * written. Two wide key-value cards, then three compact share tables.
 */
export function LandscapeFacts({ slug, landscapeName }: { slug: string; landscapeName: string }) {
  const f = LANDSCAPE_FACTSHEETS[slug];
  if (!f) return null;
  const wide = [f.people, f.features].filter(Boolean) as FactTable[];
  const narrow = [f.land, f.ecosystems, f.landholding].filter(Boolean) as FactTable[];
  if (!wide.length && !narrow.length) return null;

  return (
    <section
      id="landscape-facts"
      aria-labelledby="landscape-facts-title"
      className="mt-16 lg:mt-20 max-w-page mx-auto px-5 sm:px-7 lg:px-10"
    >
      <div className="mb-8">
        <span className="eyebrow">The landscape in detail</span>
        <h2
          id="landscape-facts-title"
          className="font-sans font-semibold text-[clamp(26px,3vw,40px)] tracking-[-0.03em] leading-[1.05] text-ink mt-3"
        >
          {landscapeName} in detail
        </h2>
        {f.location && (
          <p className="font-sans text-[15px] text-ink-soft leading-[1.55] mt-3 max-w-[70ch]">{f.location}</p>
        )}
      </div>

      {wide.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
          {wide.map((t) => (
            <FactCard key={t.title} t={t} />
          ))}
        </div>
      )}
      {narrow.length > 0 && (
        <div className={"grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-start" + (wide.length ? " mt-5" : "")}>
          {narrow.map((t) => (
            <FactCard key={t.title} t={t} compact />
          ))}
        </div>
      )}
      <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted mt-5">
        Source · CAT landscape factsheet, December 2026
      </p>
    </section>
  );
}

function FactCard({ t, compact = false }: { t: FactTable; compact?: boolean }) {
  const cols = Math.max(t.header?.length ?? 0, ...t.rows.map((r) => r.length));
  const multi = cols > 2;
  return (
    <div
      className="relative min-w-0 rounded-card border border-line bg-paper"
      style={{ boxShadow: "0 1px 2px rgba(26,38,37,0.04), 0 14px 32px -26px rgba(26,38,37,0.22)" }}
    >
      <div className="p-5 sm:p-6">
        <h3 className="font-mono text-[11px] uppercase tracking-[0.16em] text-teal font-semibold flex gap-2 items-center mb-1">
          <span className="w-3.5 h-px bg-teal" aria-hidden />
          {t.title}
        </h3>
        {t.caption && <p className="font-sans text-[12.5px] text-muted mt-1">{t.caption}</p>}
        <div className="overflow-x-auto mt-3">
          <table className="w-full text-left border-collapse">
            {t.header && (multi || !compact) && (
              <thead>
                <tr>
                  {t.header.map((h, i) => (
                    <th
                      key={i}
                      scope="col"
                      className={
                        "font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted font-medium pb-2 border-b border-line align-bottom " +
                        (i === 0 ? "pr-4" : "px-2 text-right last:pr-0")
                      }
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            <tbody>
              {t.rows.map((r, ri) => (
                <tr key={ri} className="border-b border-line/70 last:border-0">
                  {r.map((c, ci) =>
                    ci === 0 ? (
                      <th
                        key={ci}
                        scope="row"
                        className={
                          "font-sans font-normal text-ink-soft py-2.5 pr-4 align-top " +
                          (compact ? "text-[13.5px]" : "text-[14px] w-[38%]")
                        }
                      >
                        {c}
                      </th>
                    ) : (
                      <td
                        key={ci}
                        className={
                          "py-2.5 align-top text-ink " +
                          (compact || multi
                            ? "px-2 last:pr-0 text-right font-sans text-[13.5px] tabular-nums font-medium"
                            : "font-sans text-[14px] leading-[1.55]")
                        }
                      >
                        {c}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {t.note && <p className="font-sans text-[12.5px] text-ink-soft leading-[1.5] mt-3">{t.note}</p>}
        {t.source && <p className="font-sans italic text-[12px] text-muted leading-[1.45] mt-3">{t.source}</p>}
      </div>
    </div>
  );
}
