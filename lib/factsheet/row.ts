import type { FactSheet, FactSheetRow } from "@/lib/factsheet/generate";

/** Map a snake_case DB row to the FactSheet shape the RAG embedder expects. */
export function rowToFactSheet(r: FactSheetRow): FactSheet {
  return {
    slug: r.slug,
    title: r.title,
    one_liner: r.one_liner,
    summary: r.summary,
    state_code: r.state_code,
    district: r.district,
    latitude: r.latitude,
    longitude: r.longitude,
    themes: Array.isArray(r.themes) ? r.themes : [],
    scale_band: r.scale_band,
    lead_organisation: r.lead_organisation,
    implementers: Array.isArray(r.implementers) ? r.implementers : [],
    funders: Array.isArray(r.funders) ? r.funders : [],
    principle_alignment: Array.isArray(r.principle_alignment) ? r.principle_alignment : [],
    start_year: r.start_year,
    metrics: Array.isArray(r.metrics) ? r.metrics : [],
    insight: r.insight ?? {
      whats_working: null, whats_hard: null, why_it_matters: null, whats_next: null,
    },
    outcomes: Array.isArray(r.outcomes) ? r.outcomes : [],
    citations: Array.isArray(r.citations) ? r.citations : [],
    source_name: r.source_name,
    source_url: r.source_url,
    confidence: r.confidence,
  };
}
