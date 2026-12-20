"use client";

import { palette } from "@/lib/design/palette";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Globe, MapPin } from "lucide-react";
import { GeographyPicker } from "@/components/geo/GeographyPicker";
import { DomainPicker } from "@/components/organizations/DomainPicker";
import type { GeoHit } from "@/lib/db/geo";

/** Map a picked canonical place to the legacy state/district/block fields (+ id).
 *  The hierarchy is fixed (state → district → block → village), so the hit's type
 *  tells us what each ancestor in `path` (nearest-first) is. */
function hitToLoc(hit: GeoHit): { state: string; district: string; block: string; geographyId: string } {
  const p = hit.path;
  let state = "", district = "", block = "";
  switch (hit.type) {
    case "state": state = hit.name; break;
    case "district": district = hit.name; state = p[0] ?? ""; break;
    case "block": block = hit.name; district = p[0] ?? ""; state = p[1] ?? ""; break;
    case "landscape": block = hit.name; state = p[0] ?? ""; break;
    case "village": block = p[0] ?? ""; district = p[1] ?? ""; state = p[2] ?? ""; break;
    default: district = hit.name; state = p[0] ?? "";
  }
  return { state, district, block, geographyId: hit.id };
}

type Org = {
  id: string;
  name: string;
  orgType: string;
  domains: string[];
  locationCount: number;
  states: string[];
  website: string | null;
};
type Loc = { orgId: string; lat: number; lng: number; state: string | null; district: string | null };

const TYPE_ORDER = [
  "NGO",
  "Civil Society (CSO/CBO)",
  "Community",
  "Non-profit",
  "Farmer / FPO",
  "Market player",
  "Finance",
  "Donor",
  "Educational / Research",
  "Other",
];

// Load Leaflet + markercluster from CDN once.
let leafletPromise: Promise<any> | null = null;
function loadLeaflet(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject();
  if ((window as any).L?.markerClusterGroup) return Promise.resolve((window as any).L);
  if (leafletPromise) return leafletPromise;
  leafletPromise = new Promise((resolve, reject) => {
    const css = (href: string) => {
      const l = document.createElement("link");
      l.rel = "stylesheet";
      l.href = href;
      document.head.appendChild(l);
    };
    css("https://unpkg.com/leaflet@1.9.4/dist/leaflet.css");
    css("https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.css");
    css("https://unpkg.com/leaflet.markercluster@1.5.3/dist/MarkerCluster.Default.css");
    const s1 = document.createElement("script");
    s1.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    s1.onload = () => {
      const s2 = document.createElement("script");
      s2.src = "https://unpkg.com/leaflet.markercluster@1.5.3/dist/leaflet.markercluster.js";
      s2.onload = () => resolve((window as any).L);
      s2.onerror = reject;
      document.body.appendChild(s2);
    };
    s1.onerror = reject;
    document.body.appendChild(s1);
  });
  return leafletPromise;
}

export function OrganizationsExplorer() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [locs, setLocs] = useState<Loc[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [stateF, setStateF] = useState("");
  const [typeF, setTypeF] = useState("");
  const [domainF, setDomainF] = useState("");
  const [page, setPage] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Org | null>(null);
  const [detailOrg, setDetailOrg] = useState<Org | null>(null);

  const mapEl = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const clusterRef = useRef<any>(null);
  const highlightRef = useRef<any>(null);

  // fetch directory
  useEffect(() => {
    fetch("/api/organizations")
      .then((r) => r.json())
      .then((d) => {
        setOrgs(d.orgs || []);
        setLocs(d.locations || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const states = useMemo(
    () => Array.from(new Set(orgs.flatMap((o) => o.states))).sort(),
    [orgs]
  );
  const domains = useMemo(
    () => Array.from(new Set(orgs.flatMap((o) => o.domains))).sort(),
    [orgs]
  );

  // filtered orgs
  const filteredOrgs = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return orgs.filter((o) => {
      if (ql && !o.name.toLowerCase().includes(ql)) return false;
      if (typeF && o.orgType !== typeF) return false;
      if (stateF && !o.states.includes(stateF)) return false;
      if (domainF && !o.domains.includes(domainF)) return false;
      return true;
    });
  }, [orgs, q, typeF, stateF, domainF]);

  const filteredOrgIds = useMemo(() => new Set(filteredOrgs.map((o) => o.id)), [filteredOrgs]);

  // locations to show: belong to a filtered org, and (if state filter) in that state
  const filteredLocs = useMemo(
    () =>
      locs.filter(
        (l) => filteredOrgIds.has(l.orgId) && (!stateF || l.state === stateF)
      ),
    [locs, filteredOrgIds, stateF]
  );

  useEffect(() => {
    setPage(0);
    highlightRef.current?.clearLayers();
  }, [q, stateF, typeF, domainF]);

  // init map
  useEffect(() => {
    if (loading || !mapEl.current) return;
    let cancelled = false;
    loadLeaflet().then((L) => {
      if (cancelled || mapRef.current) return;
      const map = L.map(mapEl.current, {
        scrollWheelZoom: true,
        attributionControl: true,
        minZoom: 4,
        maxZoom: 16,
        zoomControl: true,
      }).setView([22.5, 80], 5);
      // Base maps. Satellite (Esri World Imagery) is the familiar default — the
      // "Google Maps" look anyone can relate to. Crucially, imagery carries NO
      // drawn international borders, so we still render our own Survey-of-India
      // correct boundaries on top (below) rather than an OpenStreetMap-style tile
      // that would draw disputed borders. "Clean" is the minimal cream + outline.
      const esriSat = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 18, attribution: "Imagery: Esri, Maxar, Earthstar Geographics" }
      );
      const cleanBase = L.layerGroup(); // no tiles → the cream container shows through
      esriSat.addTo(map); // default view
      // CoRE Stack's Survey-of-India tehsil boundaries, as a light overlay you can
      // switch on for administrative context. Off by default so satellite reads clean.
      const tehsilLayer = L.tileLayer.wms(
        "https://geoserver.core-stack.org:8443/geoserver/wms",
        {
          layers: "pan_india_asset:SOI_tehsil_pan_india_dataset",
          format: "image/png",
          transparent: true,
          version: "1.1.1",
          opacity: 0.5,
          attribution: "Tehsil boundaries: Survey of India via CoRE Stack",
        }
      );
      L.control
        .layers(
          { Satellite: esriSat, Clean: cleanBase },
          { "Tehsil boundaries": tehsilLayer },
          // Bottom-right, so it never collides with the counter badge (top-right),
          // matching the Solutions Atlas map's corner layout.
          { collapsed: true, position: "bottomright" }
        )
        .addTo(map);
      // India outline from our own border-correct GeoJSON (the same geometry
      // the Solutions Atlas uses — 36 states/UTs incl. J&K, Ladakh, Arunachal),
      // instead of OpenStreetMap tiles which draw disputed international borders.
      fetch("/geo/india-states.json")
        .then((r) => r.json())
        .then((gj) => {
          const india = L.geoJSON(gj, {
            // Correct international + state borders drawn ON TOP of any base. Stroke
            // is strong enough to read over satellite imagery; fill stays barely
            // tinted so the imagery shows through (and gives the "Clean" base its
            // soft teal landmass). interactive:false so it never intercepts a pin.
            style: { color: "#e9efe9", weight: 0.9, opacity: 0.7, fillColor: palette.teal, fillOpacity: 0.04, className: "og-country" },
            interactive: false,
          }).addTo(map);
          india.bringToBack();
          // The outline reads differently on each base: a light admin line over
          // satellite imagery, a teal landmass over the cream "Clean" base.
          map.on("baselayerchange", (e: any) => {
            india.setStyle(
              e?.name === "Clean"
                ? { color: palette.teal, weight: 0.7, opacity: 0.5, fillColor: palette.teal, fillOpacity: 0.08 }
                : { color: "#e9efe9", weight: 0.9, opacity: 0.7, fillColor: palette.teal, fillOpacity: 0.04 }
            );
          });
          // Fit to where the data actually is (mainland) rather than the full
          // GeoJSON — the Andaman/Lakshadweep islands would otherwise force a
          // zoom-out that shrinks mainland India. Loosen the pan boundary to
          // the full country so the islands stay reachable.
          try {
            const pts = locs.filter((l) => l.lat && l.lng).map((l) => [l.lat, l.lng]) as [number, number][];
            if (pts.length) map.fitBounds(pts, { padding: [16, 16] });
            else map.fitBounds(india.getBounds(), { padding: [12, 12] });
            map.setMaxBounds(india.getBounds().pad(0.4));
          } catch {}
        })
        .catch(() => {});
      const cluster = L.markerClusterGroup({ chunkedLoading: true, maxClusterRadius: 50 });
      map.addLayer(cluster);
      // a separate, non-clustered layer for the highlighted org's pins so they
      // always show on top of the cluster dots
      const hl = L.layerGroup().addTo(map);
      mapRef.current = map;
      clusterRef.current = cluster;
      highlightRef.current = hl;
      renderMarkers(L);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading]);

  // re-render markers when filter changes
  useEffect(() => {
    const L = (window as any).L;
    if (!L || !clusterRef.current) return;
    renderMarkers(L);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredLocs]);

  function renderMarkers(L: any) {
    const cluster = clusterRef.current;
    const orgById = new Map(orgs.map((o) => [o.id, o]));
    cluster.clearLayers();
    const markers = filteredLocs.map((l) => {
      const o = orgById.get(l.orgId);
      const m = L.circleMarker([l.lat, l.lng], {
        // Glowing core pin, matching the Landscapes map dots: teal core with a
        // paper-coloured ring; og-dot adds the soft outer glow.
        radius: 5,
        color: "#fbf8f2",
        weight: 1.4,
        fillColor: palette.teal,
        fillOpacity: 0.9,
        className: "og-dot",
      });
      m.bindPopup(
        `<strong>${o ? esc(o.name) : "Organisation"}</strong><br/>${esc(l.district || "")}${
          l.district && l.state ? ", " : ""
        }${esc(l.state || "")}<br/><span style="color:#6B7280;font-size:11px">${o ? esc(o.orgType) : ""}</span>` +
          (o?.website ? `<br/><a href="${esc(o.website)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:#2D7574">${esc(o.website)}</a>` : "")
      );
      return m;
    });
    cluster.addLayers(markers);
  }

  function focusOrg(o: Org) {
    const L = (window as any).L;
    if (!L || !mapRef.current || !highlightRef.current) return;
    const hl = highlightRef.current;
    hl.clearLayers();
    const myLocs = locs.filter((l) => l.orgId === o.id);
    const pts = myLocs.map((l) => [l.lat, l.lng]) as [number, number][];
    if (!pts.length) return;

    const pinIcon = L.divIcon({
      className: "og-pin",
      html:
        `<svg width="30" height="40" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg">` +
        `<path d="M15 0C6.7 0 0 6.7 0 15c0 10.3 15 25 15 25s15-14.7 15-25C30 6.7 23.3 0 15 0z" fill="#2D7574" stroke="#fff" stroke-width="2.5"/>` +
        `<circle cx="15" cy="15" r="5.5" fill="#fff"/></svg>`,
      iconSize: [30, 40],
      iconAnchor: [15, 40],
      popupAnchor: [0, -36],
    });

    myLocs.forEach((l, i) => {
      const m = L.marker([l.lat, l.lng], { icon: pinIcon, zIndexOffset: 1000 }).addTo(hl);
      m.bindPopup(
        `<strong>${esc(o.name)}</strong><br/>${esc(l.district || "")}${l.district && l.state ? ", " : ""}${esc(l.state || "")}` +
          (o.website ? `<br/><a href="${esc(o.website)}" target="_blank" rel="noopener noreferrer" style="font-size:11px;color:#2D7574">${esc(o.website)}</a>` : "")
      );
      if (i === 0) setTimeout(() => m.openPopup(), 380);
    });

    if (pts.length === 1) mapRef.current.setView(pts[0], 11, { animate: true });
    else mapRef.current.fitBounds(pts, { maxZoom: 11, padding: [60, 60], animate: true });
  }

  function clearHighlight() {
    highlightRef.current?.clearLayers();
  }

  const PAGE = 24;
  const pageCount = Math.ceil(filteredOrgs.length / PAGE);
  const shown = filteredOrgs.slice(page * PAGE, page * PAGE + PAGE);

  return (
    <div className="og">
      {/* header */}
      <header className="og-head">
        <div>
          <div className="og-eyebrow">Who’s working where</div>
          <h1 className="og-title">Organisations Atlas</h1>
          <p className="og-sub" aria-live="polite">
            {loading ? (
              <>
                <span className="og-skel og-skel-line" aria-hidden />
                <span className="sr-only">Loading the directory</span>
              </>
            ) : (
              `${orgs.length} organisations across ${locs.length.toLocaleString()} work locations.`
            )}
          </p>
        </div>
        <button className="og-add" onClick={() => { setEditTarget(null); setFormOpen(true); }}>
          + Add or update an organisation
        </button>
      </header>

      {/* filters */}
      <div className="og-filters">
        <input
          className="og-input"
          aria-label="Search organisations"
          placeholder="Search organisations…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select className="og-select" aria-label="Filter by state" value={stateF} onChange={(e) => setStateF(e.target.value)}>
          <option value="">All states</option>
          {states.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select className="og-select" aria-label="Filter by organisation type" value={typeF} onChange={(e) => setTypeF(e.target.value)}>
          <option value="">All types</option>
          {TYPE_ORDER.filter((t) => orgs.some((o) => o.orgType === t)).map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select className="og-select og-select-wide" aria-label="Filter by domain" value={domainF} onChange={(e) => setDomainF(e.target.value)}>
          <option value="">All domains</option>
          {domains.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        {(q || stateF || typeF || domainF) && (
          <button className="og-clear" onClick={() => { setQ(""); setStateF(""); setTypeF(""); setDomainF(""); }}>
            Clear
          </button>
        )}
        <span className="og-count">{filteredOrgs.length} orgs · {filteredLocs.length} points</span>
      </div>

      {/* split: list + map */}
      <div className="og-split">
        <div className="og-list" aria-busy={loading}>
          {loading &&
            Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="og-card og-card-skel" aria-hidden>
                <span className="og-skel" style={{ width: `${62 - (i % 3) * 12}%`, height: 16 }} />
                <span className="og-skel" style={{ width: "34%", height: 11, marginTop: 10 }} />
                <span className="og-skel-row">
                  <span className="og-skel" style={{ width: 84, height: 18 }} />
                  <span className="og-skel" style={{ width: 110, height: 18 }} />
                  <span className="og-skel" style={{ width: 70, height: 18 }} />
                </span>
              </div>
            ))}
          {shown.map((o) => (
            <article key={o.id} className="og-card" onClick={() => setDetailOrg(o)}>
              <div className="og-card-top">
                <h3 className="og-card-name">{o.name}</h3>
                <span className="og-type">{o.orgType}</span>
              </div>
              <div className="og-card-meta">
                <MapPin size={12} strokeWidth={1.8} aria-hidden className="og-meta-ic" />
                {o.locationCount} location{o.locationCount === 1 ? "" : "s"} · {o.states.length} state{o.states.length === 1 ? "" : "s"}
              </div>
              {o.domains.length > 0 && (
                <div className="og-domains">
                  {o.domains.slice(0, 4).map((d) => (
                    <span key={d} className="og-domain">{d}</span>
                  ))}
                  {o.domains.length > 4 && <span className="og-domain-more">{o.domains.length - 4} more</span>}
                </div>
              )}
              <div className="og-card-actions">
                <button className="og-view" onClick={(e) => { e.stopPropagation(); setDetailOrg(o); }}>
                  View details →
                </button>
                <button className="og-edit" onClick={(e) => { e.stopPropagation(); setEditTarget(o); setFormOpen(true); }}>
                  Suggest an edit
                </button>
                {o.website && (
                  <a
                    className="og-card-web"
                    href={o.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Globe size={12} strokeWidth={1.9} aria-hidden />
                    Website
                  </a>
                )}
              </div>
            </article>
          ))}
          {!loading && shown.length === 0 && <p className="og-empty">No organisations match these filters.</p>}
          {pageCount > 1 && (
            <div className="og-pager">
              <button disabled={page === 0} onClick={() => setPage((p) => p - 1)}>← Prev</button>
              <span>Page {page + 1} of {pageCount}</span>
              <button disabled={page >= pageCount - 1} onClick={() => setPage((p) => p + 1)}>Next →</button>
            </div>
          )}
        </div>
        <div className="og-mapwrap">
          <div className="og-map" ref={mapEl} />
          <div className="og-map-frame" aria-hidden />
          {!loading && (
            <>
              <div className="og-map-badge">
                <span className="n">{filteredLocs.length.toLocaleString()}</span>
                <span>points</span>
                <span className="dot">·</span>
                <span className="n">
                  {new Set(filteredLocs.map((l) => l.state).filter(Boolean)).size}
                </span>
                <span>states</span>
              </div>
              <div className="og-map-legend">
                <div><span className="lg-dot t" /> Work location</div>
                <div><span className="lg-dot c" /> Cluster · zoom in</div>
              </div>
            </>
          )}
        </div>
      </div>

      {detailOrg && (
        <OrgDetail
          org={detailOrg}
          locations={locs.filter((l) => l.orgId === detailOrg.id)}
          onClose={() => setDetailOrg(null)}
          onLocate={() => { focusOrg(detailOrg); setDetailOrg(null); }}
          onEdit={() => { setEditTarget(detailOrg); setDetailOrg(null); setFormOpen(true); }}
        />
      )}

      {formOpen && (
        <SubmitForm
          orgs={orgs}
          editTarget={editTarget}
          onClose={() => setFormOpen(false)}
        />
      )}

      <Styles />
    </div>
  );
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
}

// Render a modal at the document root so it escapes any ancestor stacking
// context (the sticky header was otherwise painting over the sheet's top).
/**
 * Dialog behaviour for the Organisations sheets: Escape closes, Tab stays
 * inside the sheet, focus moves in on open and returns to the opener on close.
 */
function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const sheet = ref.current;
    const focusables = () =>
      sheet
        ? Array.from(
            sheet.querySelectorAll<HTMLElement>(
              'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'
            )
          ).filter((el) => el.offsetParent !== null)
        : [];
    (focusables()[1] ?? focusables()[0] ?? sheet)?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "Tab") {
        const els = focusables();
        if (!els.length) return;
        const first = els[0], last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [onClose]);
  return ref;
}

function portal(node: ReactNode) {
  if (typeof document === "undefined") return null;
  return createPortal(node, document.body);
}

// ----- org detail panel ------------------------------------------------
function OrgDetail({
  org, locations, onClose, onLocate, onEdit,
}: {
  org: Org; locations: Loc[]; onClose: () => void; onLocate: () => void; onEdit: () => void;
}) {
  // group locations by state for a tidy "where they work" list
  const byState = new Map<string, string[]>();
  for (const l of locations) {
    const st = l.state || "—";
    const arr = byState.get(st) || [];
    if (l.district && !arr.includes(l.district)) arr.push(l.district);
    byState.set(st, arr);
  }
  const states = Array.from(byState.keys()).sort();
  const sheetRef = useDialog(onClose);

  return portal(
    <div className="og-modal" onClick={onClose}>
      <div
        ref={sheetRef}
        className="og-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="og-detail-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="og-close" onClick={onClose} aria-label="Close">×</button>
        <span className="og-type" style={{ display: "inline-block", marginBottom: 8 }}>{org.orgType}</span>
        <h2 id="og-detail-title" className="og-sheet-title">{org.name}</h2>

        <div className="og-detail-contact">
          <div className="og-dc-label">Contact</div>
          <div className="og-dc-links">
            {org.website ? (
              <a
                className="og-dc-link og-dc-web"
                href={org.website}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Globe size={14} strokeWidth={1.8} aria-hidden />
                <span>{org.website.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")}</span>
              </a>
            ) : (
              <div className="og-dc-link og-muted">
                <Globe size={14} strokeWidth={1.8} aria-hidden />
                <span>Website not listed</span>
              </div>
            )}
          </div>
        </div>

        {org.domains.length > 0 && (
          <div className="og-detail-block">
            <div className="og-dc-label">Works on</div>
            <div className="og-domains">
              {org.domains.map((d) => <span key={d} className="og-domain">{d}</span>)}
            </div>
          </div>
        )}

        <div className="og-detail-block">
          <div className="og-dc-label">
            Where they work · {locations.length} location{locations.length === 1 ? "" : "s"} across {states.length} state{states.length === 1 ? "" : "s"}
          </div>
          <ul className="og-where">
            {states.map((st) => (
              <li key={st}>
                <strong>{st}</strong>
                {byState.get(st)!.length ? <span className="og-muted">: {byState.get(st)!.slice(0, 8).join(", ")}{byState.get(st)!.length > 8 ? "…" : ""}</span> : null}
              </li>
            ))}
          </ul>
        </div>

        <div className="og-detail-actions">
          <button className="og-submit" style={{ flex: 1 }} onClick={onLocate}>Show on map</button>
          <button className="og-detail-edit" onClick={onEdit}>Suggest an edit</button>
        </div>
        <p className="og-note">Contact details are self-reported by the organisation.</p>
      </div>
    </div>
  );
}

// ----- submission form -------------------------------------------------
function SubmitForm({ orgs, editTarget, onClose }: { orgs: Org[]; editTarget: Org | null; onClose: () => void }) {
  const [mode, setMode] = useState<"new" | "edit">(editTarget ? "edit" : "new");
  const [targetId, setTargetId] = useState(editTarget?.id ?? "");
  const [f, setF] = useState({
    name: editTarget?.name ?? "",
    orgType: editTarget?.orgType ?? "",
    website: editTarget?.website ?? "",
    comments: "",
    contactPerson: "",
    contactEmail: "",
    submitterNote: "",
  });
  // One organisation can work in many places — collect a list of locations.
  type LocRow = { state: string; district: string; block: string; geographyId: string };
  const [locations, setLocations] = useState<LocRow[]>([
    { state: "", district: "", block: "", geographyId: "" },
  ]);
  // Domains as a canonical multi-select (curated library + reviewed custom terms).
  const [domainList, setDomainList] = useState<string[]>(editTarget?.domains ?? []);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [err, setErr] = useState("");
  // Which field the current error belongs to, so it can be announced on it.
  const [errField, setErrField] = useState<"name" | "email" | null>(null);
  const sheetRef = useDialog(onClose);

  const up = (k: string, v: string) => setF((s) => ({ ...s, [k]: v }));
  const addLoc = () =>
    setLocations((rows) => [...rows, { state: "", district: "", block: "", geographyId: "" }]);
  const removeLoc = (i: number) =>
    setLocations((rows) => (rows.length > 1 ? rows.filter((_, idx) => idx !== i) : rows));

  async function submit() {
    if (!f.name.trim()) { setErr("Enter the organisation's name."); setErrField("name"); return; }
    if (!/^\S+@\S+\.\S+$/.test(f.contactEmail.trim())) {
      setErr("Enter your email, like name@organisation.org, so we can verify the entry.");
      setErrField("email");
      return;
    }
    setBusy(true); setErr(""); setErrField(null);
    try {
      const cleanLocations = locations
        .map((l) => ({
          state: l.state.trim(),
          district: l.district.trim(),
          block: l.block.trim(),
          geographyId: l.geographyId || undefined,
        }))
        .filter((l) => l.state || l.district || l.block || l.geographyId);
      const res = await fetch("/api/organizations/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          submissionType: mode,
          targetOrgId: mode === "edit" ? targetId || null : null,
          name: f.name,
          orgType: f.orgType,
          website: f.website,
          domains: domainList,
          locations: cleanLocations,
          comments: f.comments,
          contactPerson: f.contactPerson,
          contactEmail: f.contactEmail,
          submitterNote: f.submitterNote,
        }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
    } catch {
      setErr("Couldn't send that. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return portal(
    <div className="og-modal" onClick={onClose}>
      <div
        ref={sheetRef}
        className="og-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="og-form-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <button className="og-close" onClick={onClose} aria-label="Close">×</button>
        {done ? (
          <div className="og-thanks">
            <h2 id="og-form-title">Thank you</h2>
            <p>Your submission has been received and will be reviewed before it appears in the directory.</p>
            <button className="og-submit" onClick={onClose}>Close</button>
          </div>
        ) : (
          <>
            <h2 id="og-form-title" className="og-sheet-title">Add or update an organisation</h2>
            <div className="og-toggle" role="group" aria-label="What would you like to do?">
              <button type="button" aria-pressed={mode === "new"} className={mode === "new" ? "on" : ""} onClick={() => setMode("new")}>New organisation</button>
              <button type="button" aria-pressed={mode === "edit"} className={mode === "edit" ? "on" : ""} onClick={() => setMode("edit")}>Suggest an edit</button>
            </div>

            {mode === "edit" && (
              <label className="og-field">
                <span>Which organisation?</span>
                <select value={targetId} onChange={(e) => {
                  setTargetId(e.target.value);
                  const o = orgs.find((x) => x.id === e.target.value);
                  if (o) { setF((s) => ({ ...s, name: o.name, orgType: o.orgType })); setDomainList(o.domains); }
                }}>
                  <option value="">Select…</option>
                  {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
                </select>
              </label>
            )}

            <label className="og-field"><span>Organisation name <em className="og-req">(required)</em></span>
              <input
                value={f.name}
                onChange={(e) => { up("name", e.target.value); if (errField === "name") { setErr(""); setErrField(null); } }}
                autoComplete="organization"
                aria-required="true"
                aria-invalid={errField === "name" || undefined}
                aria-describedby={errField === "name" ? "og-form-err" : undefined}
              /></label>
            <div className="og-row">
              <label className="og-field"><span>Type</span>
                <select value={f.orgType} onChange={(e) => up("orgType", e.target.value)}>
                  <option value="">Select…</option>
                  {TYPE_ORDER.map((t) => <option key={t} value={t}>{t}</option>)}
                </select></label>
              <label className="og-field"><span>Website</span>
                <div className="og-affix">
                  <span className="og-affix-pre">https://</span>
                  <input
                    className="og-affix-in"
                    value={f.website.replace(/^https?:\/\//i, "")}
                    onChange={(e) => {
                      const v = e.target.value.replace(/^https?:\/\//i, "");
                      up("website", v ? `https://${v}` : "");
                    }}
                    placeholder="example.org"
                    inputMode="url"
                  />
                </div></label>
            </div>

            {/* Work locations — one org can work in many places. */}
            <div className="og-locations">
              <div className="og-loc-head">
                <span>Where they work</span>
                <span className="og-loc-hint">Add a row for each location</span>
              </div>
              {locations.map((loc, i) => (
                <div key={i} className="og-loc-row" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <GeographyPicker
                      key={loc.geographyId || `row-${i}`}
                      placeholder="Type a district or place, then pick the exact one"
                      defaultValue={
                        loc.geographyId
                          ? {
                              id: loc.geographyId,
                              name: loc.district || loc.block || loc.state,
                              type: loc.block ? "block" : "district",
                              path: [loc.state].filter(Boolean),
                              label: [loc.district || loc.block, loc.state].filter(Boolean).join(" · "),
                              lgdCode: null,
                              verified: true,
                            }
                          : null
                      }
                      onChange={(hit) =>
                        setLocations((rows) =>
                          rows.map((r, idx) =>
                            idx === i
                              ? hit
                                ? hitToLoc(hit)
                                : { state: "", district: "", block: "", geographyId: "" }
                              : r
                          )
                        )
                      }
                    />
                  </div>
                  <button
                    type="button"
                    className="og-loc-del"
                    onClick={() => removeLoc(i)}
                    disabled={locations.length === 1}
                    aria-label="Remove this location"
                    title={locations.length === 1 ? "At least one location" : "Remove location"}
                  >×</button>
                </div>
              ))}
              <button type="button" className="og-add-loc" onClick={addLoc}>Add another location</button>
            </div>

            <div className="og-field"><span>Domains</span>
              <DomainPicker value={domainList} onChange={setDomainList} /></div>
            <label className="og-field"><span>Anything else</span>
              <textarea rows={2} value={f.comments} onChange={(e) => up("comments", e.target.value)} /></label>

            <div className="og-pii">
              <div className="og-pii-label">Your details (not published, used only to verify the entry)</div>
              <div className="og-row">
                <label className="og-field"><span>Your name</span>
                  <input value={f.contactPerson} onChange={(e) => up("contactPerson", e.target.value)} autoComplete="name" /></label>
                <label className="og-field"><span>Your email <em className="og-req">(required)</em></span>
                  <input
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    value={f.contactEmail}
                    onChange={(e) => { up("contactEmail", e.target.value); if (errField === "email") { setErr(""); setErrField(null); } }}
                    aria-required="true"
                    aria-invalid={errField === "email" || undefined}
                    aria-describedby={errField === "email" ? "og-form-err" : undefined}
                  /></label>
              </div>
            </div>

            <p id="og-form-err" className="og-err" role="alert" aria-live="assertive">{err}</p>
            <button className="og-submit" onClick={submit} disabled={busy}>
              {busy ? "Submitting…" : mode === "new" ? "Submit new organisation" : "Submit edit"}
            </button>
            <p className="og-note">Submissions are reviewed before they appear. Personal details are never shown publicly.</p>
          </>
        )}
      </div>
    </div>
  );
}

function Styles() {
  return (
    <style>{`
      .og { --t:#2D7574; --td:#1F5957; --ink:#1F261F; --muted:#6B7280; --paper:#fbf8f2; --line:rgba(31,38,31,.12);
        background: var(--paper); font-family: var(--font-inter), system-ui, sans-serif; color: var(--ink); }
      .og-head { display:flex; justify-content:space-between; align-items:flex-end; gap:20px; flex-wrap:wrap;
        max-width:1280px; margin:0 auto; padding:32px 24px 16px; }
      .og-eyebrow { font-family: var(--font-jetbrains),monospace; font-size:11px; letter-spacing:1.6px; text-transform:uppercase; color:#b5793a; }
      .og-title { font-family: var(--font-inter),sans-serif; font-size:clamp(40px,5vw,68px); font-weight:600; letter-spacing:-.04em; line-height:1.0; margin:6px 0 6px; }
      .og-sub { font-size:15px; color:var(--ink-soft); max-width:70ch; }
      .og-add { flex:0 0 auto; font-size:13px; font-weight:500; letter-spacing:-.01em;
        padding:11px 20px; border-radius:999px; border:0; cursor:pointer; background:var(--td); color:#fff; transition:transform .15s, background .15s; }
      .og-add:hover { background:#17423f; }
      .og-add:focus-visible { outline:2px solid var(--td); outline-offset:3px; }
      .og-add:active { transform:scale(.97); }
      .og-filters { display:flex; gap:10px; flex-wrap:wrap; align-items:center; max-width:1280px; margin:0 auto; padding:10px 24px 16px; }
      .og-input,.og-select { font-family:inherit; font-size:13.5px; padding:9px 12px; border:1px solid var(--line); border-radius: var(--radius-card); background:var(--paper); color:var(--ink); }
      .og-input:focus,.og-select:focus { outline:none; border-color:var(--teal); box-shadow:0 0 0 2px color-mix(in srgb, var(--teal) 25%, transparent); }
      .og-input { min-width:220px; flex:1 1 220px; }
      .og-clear { font-size:12px; color:var(--muted); background:none; border:0; cursor:pointer; text-decoration:underline; }
      .og-count { margin-left:auto; font-family:var(--font-jetbrains),monospace; font-size:11px; color:var(--muted); }
      .og-split { display:grid; grid-template-columns: 1fr 1fr; gap:0; max-width:1280px; margin:0 auto; padding:0 24px 40px;
        height: calc(100vh - 250px); min-height:520px; }
      .og-list { overflow-y:auto; padding-right:16px; display:flex; flex-direction:column; gap:0; }
      /* flex-shrink:0 — the list is a fixed-height flex column; without this the
         cards squash to fit and overflow:hidden clips them into cramped, overlapping
         rows. Keep each card at its natural height and let the list scroll. */
      /* List rows share the Solutions Atlas row language (EntryListItem):
         open rows on hairline dividers, teal-wash hover, title turns teal. */
      .og-card { flex:0 0 auto; position:relative; overflow:hidden; border-bottom:1px solid var(--line); padding:18px 12px; background:transparent; cursor:pointer; transition:background .2s; }
      .og-list > .og-card:first-child { border-top:1px solid var(--line); }
      .og-card:hover, .og-card:focus-within { background:color-mix(in srgb, var(--teal-wash) 45%, transparent); }
      .og-card:hover .og-card-name { color:var(--teal); }
      .og-card-top { display:flex; justify-content:space-between; align-items:baseline; gap:10px; }
      .og-card-name { font-family:var(--font-inter), system-ui, sans-serif; font-size:17px; font-weight:600; line-height:1.22; letter-spacing:-0.015em; min-width:0; transition:color .2s;
        overflow-wrap:anywhere; } /* full names, never truncated */
      .og-type { flex:0 0 auto; font-family:var(--font-jetbrains),monospace; font-size:11px; text-transform:uppercase; letter-spacing:.06em;
        color:var(--td); background:rgba(45,117,116,.08); border:1px solid rgba(45,117,116,.2); border-radius:999px; padding:3px 8px; white-space:nowrap; }
      .og-card-meta { font-size:12.5px; color:var(--muted); margin-top:5px; display:flex; align-items:center; gap:5px; flex-wrap:wrap; }
      .og-meta-ic { color:var(--td); opacity:.7; flex:0 0 auto; }
      .og-domains { display:flex; flex-wrap:wrap; gap:5px; margin-top:9px; }
      .og-domain { font-size:11px; padding:2px 8px; border-radius:999px; background:rgba(31,38,31,.05); color:var(--ink); }
      .og-domain-more { font-size:11px; color:var(--muted); padding:2px 4px; }
      .og-card-actions { display:flex; flex-wrap:wrap; gap:0 18px; margin-top:4px; align-items:center; }
      .og-card-actions > * { white-space:nowrap; }
      /* Actions in sentence case at reading size (Refero review: co2.is chevron
         links), with a 44px touch height. */
      .og-view, .og-edit { font-family:inherit; font-size:14px; letter-spacing:0; min-height:44px; display:inline-flex; align-items:center;
        background:none; border:0; cursor:pointer; padding:0; }
      .og-view { color:var(--td); font-weight:500; }
      .og-edit { color:var(--muted); }
      .og-card-web { font-family:inherit; font-size:14px; letter-spacing:0; min-height:44px; color:var(--td); text-decoration:none; margin-left:auto; display:inline-flex; align-items:center; gap:5px; }
      .og-view:hover, .og-edit:hover, .og-card-web:hover { text-decoration:underline; }
      /* website in detail */
      /* contact links — stacked with breathing room, icon-led */
      .og-dc-links { display:flex; flex-direction:column; gap:9px; margin-top:10px; }
      .og-dc-link { display:inline-flex; align-items:center; gap:8px; font-size:13.5px; color:var(--td); text-decoration:none; width:fit-content; }
      .og-dc-link > svg { flex:0 0 auto; opacity:.75; }
      .og-dc-link.og-muted { color:var(--muted); }
      a.og-dc-link:hover { text-decoration:underline; }
      /* multi-location repeater (submit form) */
      .og-locations { margin:4px 0 2px; }
      .og-loc-head { display:flex; align-items:baseline; gap:8px; margin-bottom:7px; }
      .og-loc-head > span:first-child { font-size:12.5px; font-weight:600; color:var(--ink); }
      .og-loc-hint { font-family:var(--font-jetbrains),monospace; font-size:11px; text-transform:uppercase; letter-spacing:.1em; color:var(--muted); }
      .og-loc-row { display:grid; grid-template-columns: 1fr 1fr 1fr auto; gap:8px; margin-bottom:8px; align-items:center; }
      .og-loc-in { width:100%; padding:10px 12px; border:1px solid var(--line); border-radius: var(--radius-card); font-size:14px; background:var(--cream); transition:background .15s, border-color .15s; }
      .og-loc-in:focus { outline:none; border-color:var(--td); background:#fff; }
      .og-loc-del { width:34px; height:34px; flex:0 0 auto; border:1px solid var(--line); border-radius: var(--radius-card); background:#fff; color:var(--muted); font-size:17px; line-height:1; cursor:pointer; transition:color .15s, border-color .15s; }
      .og-loc-del:hover:not(:disabled) { color:var(--red-alert); border-color:var(--red-alert); }
      .og-loc-del:disabled { opacity:.35; cursor:not-allowed; }
      /* Quiet ghost action (Skiff "Skip for now" register). */
      .og-add-loc { font-family:inherit; font-size:13px; color:var(--td); background:none; border:0; padding:6px 0; cursor:pointer; transition:color .15s; }
      .og-add-loc:hover { color:var(--ink); text-decoration:underline; text-underline-offset:3px; }
      /* detail panel */
      .og-detail-contact { background:rgba(45,117,116,.06); border:1px solid rgba(45,117,116,.18); border-radius: var(--radius-panel); padding:14px 16px; margin:6px 0 16px; }
      .og-dc-label { font-family:var(--font-jetbrains),monospace; font-size:11px; text-transform:uppercase; letter-spacing:.1em; color:var(--td); margin-bottom:6px; }
      .og-dc-row { font-size:15px; }
      .og-dc-desig { color:var(--muted); }
      .og-muted { color:var(--muted); }
      .og-detail-block { margin-bottom:16px; }
      .og-where { list-style:none; margin:6px 0 0; padding:0; display:flex; flex-direction:column; gap:5px; max-height:200px; overflow-y:auto; }
      .og-where li { font-size:13.5px; line-height:1.4; }
      .og-detail-actions { display:flex; gap:10px; margin-top:6px; }
      .og-detail-edit { flex:0 0 auto; font-family:var(--font-jetbrains),monospace; font-size:11px; text-transform:uppercase; letter-spacing:.06em;
        padding:0 16px; border-radius: var(--radius-card); border:1px solid var(--line); background:#fff; color:var(--ink); cursor:pointer; }
      .og-detail-edit:hover { border-color:var(--td); color:var(--td); }
      .og-empty { color:var(--muted); padding:30px 0; }
      /* Loading skeleton: quiet warm bars, pulse only when motion is allowed. */
      .og-skel { display:block; border-radius: var(--radius-tight); background:var(--line-soft); }
      .og-skel-line { width:min(340px,80%); height:15px; margin-top:4px; }
      .og-skel-row { display:flex; gap:6px; margin-top:12px; }
      .og-card-skel { cursor:default; }
      .og-card-skel:hover { background:transparent; }
      @media (prefers-reduced-motion: no-preference) {
        .og-skel { animation: og-skel-pulse 1.4s ease-in-out infinite; }
        @keyframes og-skel-pulse { 0%,100% { opacity:1 } 50% { opacity:.5 } }
      }
      .og-pager { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:14px 2px 30px; font-size:12.5px; color:var(--muted); }
      .og-pager button { font-family:inherit; font-size:12.5px; padding:6px 12px; border:1px solid var(--line); border-radius: var(--radius-card); background:#fff; cursor:pointer; }
      .og-pager button:disabled { opacity:.4; cursor:default; }
      /* ── Map styled to match the Landscapes / Solutions Atlas basemap ── */
      .og-mapwrap { position:relative; height:100%; min-height:520px; }
      .og-map { border:1px solid var(--line); border-radius: var(--radius-card); overflow:hidden; height:100%; min-height:520px; z-index:0;
        box-shadow: 0 1px 2px rgba(26,38,37,.04), 0 12px 32px -16px rgba(46,117,115,.20); }
      .og-map .leaflet-container { height:100%; width:100%;
        background: radial-gradient(ellipse 70% 55% at 50% 10%, rgba(232,242,235,.65), transparent 70%),
                    linear-gradient(180deg, rgba(248,243,232,1) 0%, rgba(244,237,221,.85) 100%); }
      /* soft lift under the landmass + glow on each work-location dot */
      .og-map .leaflet-overlay-pane path.og-country { filter: drop-shadow(0 5px 12px rgba(26,38,37,.10)); }
      .og-map .leaflet-overlay-pane path.og-dot { filter: drop-shadow(0 0 4px rgba(46,117,115,.55)); }
      /* dashed inner frame, echoing the Landscapes map */
      .og-map-frame { position:absolute; inset:14px; border:1px dashed var(--line); border-radius: var(--radius-card); pointer-events:none; z-index:650; }
      /* Leaflet controls in the same cream, hairline, mono language as the
         legend and the Solutions Atlas map (no default white Leaflet chrome). */
      .og-map .leaflet-top.leaflet-left { top:12px; left:12px; }
      .og-map .leaflet-bottom.leaflet-right { bottom:12px; right:12px; }
      .og-map .leaflet-bar, .og-map .leaflet-control-layers { border:1px solid var(--line) !important; border-radius: var(--radius-card) !important; overflow:hidden;
        background:rgba(251,248,242,.92) !important; backdrop-filter:blur(6px); box-shadow:0 6px 16px -10px rgba(26,38,37,.20), 0 1px 2px rgba(26,38,37,.04) !important; }
      .og-map .leaflet-bar a { background:transparent; color:var(--ink-soft); border-bottom:1px solid var(--line); width:32px; height:32px; line-height:32px; font-weight:400; }
      .og-map .leaflet-bar a:last-child { border-bottom:0; }
      .og-map .leaflet-bar a:hover { background:var(--teal-wash); color:var(--teal); }
      .og-map .leaflet-control-layers-expanded { padding:10px 12px; font-family:var(--font-jetbrains),monospace; font-size:11px; text-transform:uppercase; letter-spacing:.12em; color:var(--ink-soft); }
      .og-map .leaflet-control-layers-separator { border-top-color:var(--line); }
      .og-map .leaflet-control-attribution { background:rgba(251,248,242,.85); color:var(--muted); font-size:11px; border-radius: var(--radius-tight) 0 0 0; }
      /* teal counter badge, top-right */
      .og-map-badge { position:absolute; top:24px; right:24px; z-index:660; display:flex; align-items:center; gap:6px;
        font-family:var(--font-jetbrains),monospace; font-size:11px; text-transform:uppercase; letter-spacing:.14em; color:var(--cream);
        background: linear-gradient(135deg,var(--deep-teal) 0%,var(--teal) 60%,var(--deep-teal) 100%); padding:8px 12px; border-radius: var(--radius-card);
        border:1px solid rgba(251,248,242,.12); box-shadow:0 10px 28px -12px rgba(26,38,37,.45), inset 0 1px 0 rgba(255,255,255,.10); }
      .og-map-badge .n { color:var(--amber); font-size:12px; font-weight:600; }
      .og-map-badge .dot { opacity:.45; }
      /* legend, bottom-left */
      .og-map-legend { position:absolute; bottom:24px; left:24px; z-index:660; display:flex; flex-direction:column; gap:6px;
        font-family:var(--font-jetbrains),monospace; font-size:11px; text-transform:uppercase; letter-spacing:.14em; color:var(--ink-soft);
        background:rgba(251,248,242,.92); backdrop-filter:blur(6px); border:1px solid var(--line); border-radius: var(--radius-card); padding:9px 11px;
        box-shadow:0 6px 16px -10px rgba(26,38,37,.20); }
      .og-map-legend > div { display:flex; align-items:center; gap:7px; }
      .lg-dot { width:10px; height:10px; border-radius:999px; flex:0 0 auto; }
      .lg-dot.t { background:var(--teal); box-shadow:0 0 0 3px rgba(46,117,115,.18); }
      .lg-dot.c { background:linear-gradient(135deg,var(--teal),var(--navy-teal)); box-shadow:0 0 0 3px rgba(46,117,115,.18); }
      /* cluster bubbles → teal halo to match the dot language */
      .og .marker-cluster { background:transparent; }
      .og .marker-cluster div { background:linear-gradient(135deg, rgba(46,117,115,.94), rgba(31,89,87,.94)); color:#fbf8f2;
        font-family:var(--font-jetbrains),monospace; font-weight:600; border:1.5px solid rgba(251,248,242,.92);
        box-shadow:0 0 0 6px rgba(46,117,115,.16), 0 4px 10px -4px rgba(26,38,37,.4); }
      .og .marker-cluster span { line-height:30px; }
      .og-pin { background:transparent !important; border:0 !important; }
      .og-pin svg { filter: drop-shadow(0 3px 4px rgba(31,38,37,.35)); animation: og-drop .35s cubic-bezier(.2,.8,.2,1); transform-origin: 50% 100%; }
      @keyframes og-drop { 0% { transform: translateY(-12px) scale(.7); opacity:0; } 100% { transform: none; opacity:1; } }

      /* modal */
      .og-modal { position:fixed; inset:0; background:rgba(26,38,37,.5); display:flex; align-items:flex-start; justify-content:center; z-index:1000; padding:40px 16px; overflow-y:auto; }
      .og-sheet { background:var(--paper); border-radius: var(--radius-panel); max-width:560px; width:100%; padding:28px 28px 24px; position:relative; box-shadow:0 30px 80px -30px rgba(0,0,0,.5); }
      .og-close { position:absolute; top:14px; right:16px; width:32px; height:32px; border-radius:999px; border:1px solid var(--line); background:none; cursor:pointer; font-size:20px; color:var(--muted); }
      .og-sheet-title { font-family:var(--font-inter), system-ui, sans-serif; font-size:24px; font-weight:600; margin:0 0 14px; }
      .og-toggle { display:flex; gap:6px; background:rgba(31,38,31,.05); border-radius: var(--radius-card); padding:4px; margin-bottom:16px; }
      .og-toggle button { flex:1; font-family:inherit; font-size:13px; padding:8px; border:0; border-radius: var(--radius-card); background:none; cursor:pointer; color:var(--muted); }
      .og-toggle button.on { background:#fff; color:var(--ink); font-weight:600; box-shadow:0 1px 2px rgba(0,0,0,.06); }
      .og-field { display:flex; flex-direction:column; gap:5px; margin-bottom:13px; }
      .og-field > span { font-size:13px; color:var(--ink-soft); }
      .og-req { font-style:normal; color:var(--muted); }
      .og-field [aria-invalid="true"] { border-color:var(--red-alert); box-shadow:0 0 0 2px color-mix(in srgb, var(--red-alert) 18%, transparent); }
      /* Soft, calm form inputs (Skiff register) — distinct from the sharp data inputs. */
      .og-field input,.og-field select,.og-field textarea { font-family:inherit; font-size:14px; padding:11px 13px; border:1px solid var(--line); border-radius: var(--radius-card); background:var(--cream); color:var(--ink); transition:background .15s, border-color .15s; }
      .og-field input:focus,.og-field select:focus,.og-field textarea:focus { outline:none; border-color:var(--td); background:var(--paper); box-shadow:0 0 0 2px color-mix(in srgb, var(--teal) 25%, transparent); }
      /* Inline affix input (https:// prefix). */
      .og-affix { display:flex; align-items:stretch; border:1px solid var(--line); border-radius: var(--radius-card); background:var(--cream); overflow:hidden; transition:border-color .15s, background .15s; }
      .og-affix:focus-within { border-color:var(--td); background:#fff; }
      .og-affix-pre { display:inline-flex; align-items:center; padding:0 4px 0 13px; font-size:14px; color:var(--muted); }
      .og-affix-in { flex:1; min-width:0; border:0; background:transparent; padding:11px 13px 11px 2px; font-family:inherit; font-size:14px; color:var(--ink); }
      .og-affix-in:focus { outline:none; }
      .og-row { display:grid; grid-template-columns:1fr 1fr; gap:11px; }
      .og-pii { border-top:1px solid var(--line); margin-top:10px; padding-top:16px; }
      .og-pii-label { font-size:13px; color:var(--amber-deep); margin-bottom:8px; }
      .og-err { color:var(--red-alert); font-size:13px; margin:4px 0; min-height:0; }
      .og-err:empty { margin:0; }
      .og-submit { width:100%; margin-top:12px; font-family:inherit; font-size:14px; font-weight:500; letter-spacing:-.01em;
        padding:13px; border-radius:999px; border:0; cursor:pointer; background:var(--td); color:#fff; transition:background .15s, transform .15s; }
      .og-submit:hover:not(:disabled) { background:var(--teal); }
      .og-submit:active:not(:disabled) { transform:scale(.99); }
      .og-submit:disabled { opacity:.5; }
      .og-note { font-size:11.5px; color:var(--muted); margin-top:10px; text-align:center; }
      .og-thanks { text-align:center; padding:20px 0; }
      .og-thanks h2 { font-family:var(--font-inter), system-ui, sans-serif; font-size:26px; margin-bottom:8px; }
      .og-thanks p { color:var(--muted); font-size:14px; margin-bottom:18px; }

      /* Phones: an even two-column grid instead of wrapped controls of
         uneven widths. Search and domain span the full row. */
      @media (max-width: 640px) {
        .og-filters { display:grid; grid-template-columns:1fr 1fr; gap:8px; padding:8px 24px 14px; }
        .og-input, .og-select-wide { grid-column:1 / -1; min-width:0; }
        .og-select { width:100%; min-width:0; }
        .og-count { grid-column:1 / -1; margin-left:0; }
        /* Type pill drops below the name so long names get the full width. */
        .og-card-top { flex-direction:column; align-items:flex-start; gap:6px; }
        .og-clear { justify-self:start; }
      }
      @media (max-width: 900px) {
        .og-split { grid-template-columns:1fr; height:auto; }
        .og-list { padding-right:0; max-height:none; }
        .og-mapwrap { height:420px; min-height:0; margin-top:12px; }
        .og-map { height:420px; min-height:0; }
        .og-row { grid-template-columns:1fr; }
        /* 16px stops iOS Safari zooming the page when a field gets focus. */
        .og-field input,.og-field select,.og-field textarea,.og-affix-pre,.og-affix-in,.og-loc-in { font-size:16px; }
      }
    `}</style>
  );
}
