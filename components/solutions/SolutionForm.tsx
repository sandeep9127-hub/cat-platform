"use client";

import { useRef, useState } from "react";

type Opt = { slug: string; name: string };
type Img = { key: string; id: string; preview: string; caption: string; credit: string; alt: string };
type Row = { label: string; value: string; sourceUrl: string };
type Out = { claim: string; figure: string; sourceUrl: string };
type Src = { url: string; note: string };
type Doc = { key: string; id: string; name: string; note: string };

const field = "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[15px] text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-teal/40";
const label = "block text-[13.5px] font-medium text-ink mb-1.5";
const hint = "text-[12.5px] text-muted mt-1.5 leading-snug";
const card = "rounded-2xl border border-line bg-white p-5 sm:p-7 mt-6";
const sectionTitle = "font-sans font-semibold text-[19px] tracking-[-0.01em] text-ink";

const SCALES = [
  ["pilot", "Pilot"], ["block", "One block"], ["district", "One district"], ["multi_district", "Several districts"],
  ["state", "One state"], ["multi_state", "Several states"], ["national", "National"],
];

export function SolutionForm({ themes, principles, states }: { themes: Opt[]; principles: { slug: string; title: string }[]; states: { code: string; name: string }[] }) {
  const [f, setF] = useState({
    title: "", oneLiner: "", summary: "", stateCode: "", district: "", latitude: "", longitude: "",
    leadOrganisation: "", implementers: "", funders: "", startYear: "", scaleBand: "",
    whatsWorking: "", whyItMatters: "", whatsNext: "",
    contributorName: "", contributorEmail: "", contributorOrganisation: "", website_url_confirm: "",
  });
  const [themeSel, setThemeSel] = useState<string[]>([]);
  const [princSel, setPrincSel] = useState<string[]>([]);
  const [metrics, setMetrics] = useState<Row[]>([{ label: "", value: "", sourceUrl: "" }]);
  const [outcomes, setOutcomes] = useState<Out[]>([{ claim: "", figure: "", sourceUrl: "" }]);
  const [sources, setSources] = useState<Src[]>([{ url: "", note: "" }]);
  const [images, setImages] = useState<Img[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const docRef = useRef<HTMLInputElement>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));
  const toggle = (arr: string[], v: string, max: number) =>
    arr.includes(v) ? arr.filter((x) => x !== v) : arr.length >= max ? arr : [...arr, v];
  const split = (s: string) => s.split(/[,\n;]/).map((x) => x.trim()).filter(Boolean);

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setUploading(true);
    for (const file of Array.from(files).slice(0, 6 - images.length)) {
      const fd = new FormData();
      fd.append("file", file);
      try {
        const r = await fetch("/api/solutions/upload", { method: "POST", body: fd });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Upload failed");
        setImages((p) => [...p, { key: j.key, id: j.id, preview: URL.createObjectURL(file), caption: "", credit: "", alt: "" }]);
      } catch (e) {
        setError((e as Error).message);
      }
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function addDocs(files: FileList | null) {
    if (!files?.length) return;
    setError("");
    setUploading(true);
    for (const file of Array.from(files).slice(0, 3 - docs.length)) {
      const fd = new FormData();
      fd.append("file", file);
      try {
        const r = await fetch("/api/solutions/upload-doc", { method: "POST", body: fd });
        const j = await r.json();
        if (!r.ok) throw new Error(j.error || "Upload failed");
        setDocs((p) => [...p, { key: j.key, id: j.id, name: j.name, note: "" }]);
      } catch (e) {
        setError((e as Error).message);
      }
    }
    setUploading(false);
    if (docRef.current) docRef.current.value = "";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!consent) return setError("Please tick the box to confirm you may share this.");
    setBusy(true);
    try {
      const r = await fetch("/api/solutions/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...f, themes: themeSel, principles: princSel, consent,
          implementers: split(f.implementers), funders: split(f.funders),
          metrics, outcomes, sources: sources.filter((s) => s.url.trim()),
          documents: docs.map(({ key, name, note }) => ({ key, name, note })),
          images: images.map(({ key, caption, credit, alt }) => ({ key, caption, credit, alt })),
        }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || "Could not send this.");
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (done)
    return (
      <div className={card} role="status">
        <h2 className={sectionTitle}>Thank you. We have your solution.</h2>
        <p className="text-[15.5px] text-ink-soft mt-3 leading-relaxed max-w-[56ch]">
          An editor will check it against your sources and, if it holds up, add it to the Atlas. We will write to the
          email you gave if we have questions. Nothing is shown publicly until it has been approved.
        </p>
        <a href="/map" className="inline-block mt-5 text-teal underline underline-offset-4">Back to the Atlas</a>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate>
      <section className={card} aria-labelledby="s1">
        <h2 id="s1" className={sectionTitle}>1. The basics</h2>
        <div className="mt-5 grid gap-5">
          <div><label className={label} htmlFor="title">Name of the solution or programme</label>
            <input id="title" className={field} value={f.title} onChange={set("title")} maxLength={160} required /></div>
          <div><label className={label} htmlFor="oneLiner">One line: what it does</label>
            <input id="oneLiner" className={field} value={f.oneLiner} onChange={set("oneLiner")} maxLength={220} required />
            <p className={hint}>For example: Women farmers run seed banks that keep local millet varieties in use.</p></div>
          <fieldset>
            <legend className={label}>Theme (choose up to 3)</legend>
            <div className="flex flex-wrap gap-2">
              {themes.map((t) => (
                <button key={t.slug} type="button" aria-pressed={themeSel.includes(t.slug)}
                  onClick={() => setThemeSel((p) => toggle(p, t.slug, 3))}
                  className={`rounded-full border px-3 py-1.5 text-[13.5px] ${themeSel.includes(t.slug) ? "bg-teal text-white border-teal" : "border-line text-ink-soft hover:border-ink/40"}`}>
                  {t.name}
                </button>
              ))}
            </div>
          </fieldset>
        </div>
      </section>

      <section className={card} aria-labelledby="s2">
        <h2 id="s2" className={sectionTitle}>2. What it is</h2>
        <div className="mt-5">
          <label className={label} htmlFor="summary">Describe it in a few sentences</label>
          <textarea id="summary" className={field} rows={5} value={f.summary} onChange={set("summary")} maxLength={1500} required />
          <p className={hint}>What is done, by whom, and how. Plain words, no jargon. {f.summary.length}/1500</p>
        </div>
      </section>

      <section className={card} aria-labelledby="s3">
        <h2 id="s3" className={sectionTitle}>3. Where and who</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div><label className={label} htmlFor="stateCode">State</label>
            <select id="stateCode" className={field} value={f.stateCode} onChange={set("stateCode")} required>
              <option value="">Choose…</option>
              {states.map((s) => <option key={s.code} value={s.code}>{s.name}</option>)}
            </select></div>
          <div><label className={label} htmlFor="district">District (optional)</label>
            <input id="district" className={field} value={f.district} onChange={set("district")} maxLength={120} /></div>
          <div><label className={label} htmlFor="latitude">Latitude (optional)</label>
            <input id="latitude" inputMode="decimal" className={field} value={f.latitude} onChange={set("latitude")} placeholder="e.g. 20.76" /></div>
          <div><label className={label} htmlFor="longitude">Longitude (optional)</label>
            <input id="longitude" inputMode="decimal" className={field} value={f.longitude} onChange={set("longitude")} placeholder="e.g. 73.69" /></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="leadOrganisation">Lead organisation</label>
            <input id="leadOrganisation" className={field} value={f.leadOrganisation} onChange={set("leadOrganisation")} maxLength={200} required /></div>
          <div><label className={label} htmlFor="implementers">Implementing partners (optional)</label>
            <input id="implementers" className={field} value={f.implementers} onChange={set("implementers")} placeholder="Separate with commas" /></div>
          <div><label className={label} htmlFor="funders">Funders (optional)</label>
            <input id="funders" className={field} value={f.funders} onChange={set("funders")} placeholder="Separate with commas" /></div>
          <div><label className={label} htmlFor="startYear">Year it started (optional)</label>
            <input id="startYear" inputMode="numeric" className={field} value={f.startYear} onChange={set("startYear")} maxLength={4} /></div>
          <div><label className={label} htmlFor="scaleBand">Scale (optional)</label>
            <select id="scaleBand" className={field} value={f.scaleBand} onChange={set("scaleBand")}>
              <option value="">Choose…</option>
              {SCALES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
            </select></div>
        </div>
      </section>

      <section className={card} aria-labelledby="s4">
        <h2 id="s4" className={sectionTitle}>4. Scale and results</h2>
        <p className={hint}>Only figures you can point to a source for. Each is checked.</p>
        <div className="mt-4 grid gap-3">
          {metrics.map((m, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1.4fr_0.8fr_1.4fr]">
              <input aria-label={`Headline figure ${i + 1} label`} className={field} placeholder="What it measures (e.g. Farmers reached)" value={m.label}
                onChange={(e) => setMetrics((p) => p.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
              <input aria-label={`Headline figure ${i + 1} value`} className={field} placeholder="Value (e.g. 12,000)" value={m.value}
                onChange={(e) => setMetrics((p) => p.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} />
              <input aria-label={`Headline figure ${i + 1} source link`} className={field} placeholder="Link to the source" value={m.sourceUrl}
                onChange={(e) => setMetrics((p) => p.map((x, j) => j === i ? { ...x, sourceUrl: e.target.value } : x))} />
            </div>
          ))}
          {metrics.length < 4 && <button type="button" className="text-teal text-[14px] text-left underline underline-offset-4"
            onClick={() => setMetrics((p) => [...p, { label: "", value: "", sourceUrl: "" }])}>Add another figure</button>}
        </div>
        <h3 className="text-[15px] font-medium text-ink mt-7">Outcomes</h3>
        <div className="mt-3 grid gap-3">
          {outcomes.map((o, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1.8fr_0.7fr_1.3fr]">
              <input aria-label={`Outcome ${i + 1}`} className={field} placeholder="What changed (e.g. Yields rose after the switch)" value={o.claim}
                onChange={(e) => setOutcomes((p) => p.map((x, j) => j === i ? { ...x, claim: e.target.value } : x))} />
              <input aria-label={`Outcome ${i + 1} figure`} className={field} placeholder="Figure" value={o.figure}
                onChange={(e) => setOutcomes((p) => p.map((x, j) => j === i ? { ...x, figure: e.target.value } : x))} />
              <input aria-label={`Outcome ${i + 1} source link`} className={field} placeholder="Link to the source" value={o.sourceUrl}
                onChange={(e) => setOutcomes((p) => p.map((x, j) => j === i ? { ...x, sourceUrl: e.target.value } : x))} />
            </div>
          ))}
          {outcomes.length < 6 && <button type="button" className="text-teal text-[14px] text-left underline underline-offset-4"
            onClick={() => setOutcomes((p) => [...p, { claim: "", figure: "", sourceUrl: "" }])}>Add another outcome</button>}
        </div>
      </section>

      <section className={card} aria-labelledby="s5">
        <h2 id="s5" className={sectionTitle}>5. What stands out</h2>
        <p className={hint}>Fill what applies; leave the rest blank. Two short sentences each.</p>
        <div className="mt-4 grid gap-5">
          <div><label className={label} htmlFor="ww">What is working</label>
            <textarea id="ww" className={field} rows={2} value={f.whatsWorking} onChange={set("whatsWorking")} maxLength={400} /></div>
          <div><label className={label} htmlFor="wm">Why it matters</label>
            <textarea id="wm" className={field} rows={2} value={f.whyItMatters} onChange={set("whyItMatters")} maxLength={400} /></div>
          <div><label className={label} htmlFor="wn">What comes next</label>
            <textarea id="wn" className={field} rows={2} value={f.whatsNext} onChange={set("whatsNext")} maxLength={400} /></div>
        </div>
      </section>

      <section className={card} aria-labelledby="s6">
        <h2 id="s6" className={sectionTitle}>6. Principles it puts into practice</h2>
        <p className={hint}>Tick the ones that fit (optional).</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {principles.map((p) => (
            <label key={p.slug} className="flex items-start gap-2.5 text-[14.5px] text-ink cursor-pointer">
              <input type="checkbox" className="mt-1" checked={princSel.includes(p.slug)} onChange={() => setPrincSel((s) => toggle(s, p.slug, 13))} />
              <span>{p.title}</span>
            </label>
          ))}
        </div>
      </section>

      <section className={card} aria-labelledby="s7">
        <h2 id="s7" className={sectionTitle}>7. Your sources</h2>
        <p className={hint}>Links to a programme page, report, news piece or government page that backs what you wrote. We read them and check your claims against them. No link or file? Leave this empty and we will search public sources ourselves.</p>
        <div className="mt-4 grid gap-3">
          {sources.map((s, i) => (
            <div key={i} className="grid gap-2 sm:grid-cols-[1.4fr_1fr]">
              <input aria-label={`Source ${i + 1} link`} className={field} placeholder="https://…" value={s.url}
                onChange={(e) => setSources((p) => p.map((x, j) => j === i ? { ...x, url: e.target.value } : x))} />
              <input aria-label={`Source ${i + 1} note`} className={field} placeholder="What it shows (optional)" value={s.note}
                onChange={(e) => setSources((p) => p.map((x, j) => j === i ? { ...x, note: e.target.value } : x))} />
            </div>
          ))}
          {sources.length < 8 && <button type="button" className="text-teal text-[14px] text-left underline underline-offset-4"
            onClick={() => setSources((p) => [...p, { url: "", note: "" }])}>Add another source</button>}
        </div>
        <h3 className="text-[15px] font-medium text-ink mt-7">Or upload a report</h3>
        <p className={hint}>A PDF or Word (.docx) file, up to 15 MB, up to 3 files. Only our editors can open it; it is not shown publicly.</p>
        <div className="mt-3 grid gap-3">
          {docs.map((d, i) => (
            <div key={d.id} className="grid gap-2 sm:grid-cols-[1.2fr_1.2fr_auto] items-center">
              <span className="text-[14.5px] text-ink truncate" title={d.name}>{d.name}</span>
              <input aria-label={`Uploaded file ${i + 1} note`} className={field} placeholder="What it shows (optional)" value={d.note} maxLength={240}
                onChange={(e) => setDocs((p) => p.map((x, j) => j === i ? { ...x, note: e.target.value } : x))} />
              <button type="button" className="text-[13px] text-muted underline" onClick={() => setDocs((p) => p.filter((_, j) => j !== i))}>Remove</button>
            </div>
          ))}
          {docs.length < 3 && (
            <div>
              <input ref={docRef} type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" multiple className="sr-only" id="proofdocs" onChange={(e) => addDocs(e.target.files)} />
              <label htmlFor="proofdocs" className="inline-block cursor-pointer rounded-lg border border-line bg-white px-4 py-2.5 text-[14.5px] text-ink hover:border-ink/40">
                {uploading ? "Uploading…" : "Choose a PDF or Word file"}
              </label>
            </div>
          )}
        </div>
      </section>

      <section className={card} aria-labelledby="s8">
        <h2 id="s8" className={sectionTitle}>8. Photos</h2>
        <p className={hint}>Up to 6 photos (JPG, PNG or WebP, 8 MB each). Location data in the file is removed. Add who took each photo.</p>
        <div className="mt-4 grid gap-4">
          {images.map((im, i) => (
            <div key={im.id} className="grid gap-3 sm:grid-cols-[140px_1fr] items-start">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={im.preview} alt={im.alt || "Uploaded photo"} className="w-full sm:w-[140px] h-[100px] object-cover rounded-lg border border-line" />
              <div className="grid gap-2">
                <input aria-label={`Photo ${i + 1} caption`} className={field} placeholder="Caption" value={im.caption} maxLength={200}
                  onChange={(e) => setImages((p) => p.map((x, j) => j === i ? { ...x, caption: e.target.value } : x))} />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input aria-label={`Photo ${i + 1} credit`} className={field} placeholder="Photo credit (required)" value={im.credit} maxLength={120}
                    onChange={(e) => setImages((p) => p.map((x, j) => j === i ? { ...x, credit: e.target.value } : x))} />
                  <input aria-label={`Photo ${i + 1} description for screen readers`} className={field} placeholder="Describe it for screen readers" value={im.alt} maxLength={200}
                    onChange={(e) => setImages((p) => p.map((x, j) => j === i ? { ...x, alt: e.target.value } : x))} />
                </div>
                <button type="button" className="text-[13px] text-muted underline text-left" onClick={() => setImages((p) => p.filter((_, j) => j !== i))}>Remove photo</button>
              </div>
            </div>
          ))}
          {images.length < 6 && (
            <div>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" id="photos" onChange={(e) => addFiles(e.target.files)} />
              <label htmlFor="photos" className="inline-block cursor-pointer rounded-lg border border-line bg-white px-4 py-2.5 text-[14.5px] text-ink hover:border-ink/40">
                {uploading ? "Uploading…" : images.length ? "Add more photos" : "Choose photos"}
              </label>
            </div>
          )}
        </div>
      </section>

      <section className={card} aria-labelledby="s9">
        <h2 id="s9" className={sectionTitle}>9. About you</h2>
        <p className={hint}>Only the team sees this. We use it to ask questions about the submission.</p>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
          <div><label className={label} htmlFor="cn">Your name</label>
            <input id="cn" className={field} value={f.contributorName} onChange={set("contributorName")} maxLength={120} required /></div>
          <div><label className={label} htmlFor="ce">Your email</label>
            <input id="ce" type="email" className={field} value={f.contributorEmail} onChange={set("contributorEmail")} maxLength={200} required />
            <p className={hint}>An email at your organisation’s own domain helps us confirm the submission.</p></div>
          <div className="sm:col-span-2"><label className={label} htmlFor="co">Your organisation (optional)</label>
            <input id="co" className={field} value={f.contributorOrganisation} onChange={set("contributorOrganisation")} maxLength={160} /></div>
          {/* Honeypot: hidden from people, filled by bots */}
          <div aria-hidden className="hidden"><input tabIndex={-1} autoComplete="off" value={f.website_url_confirm} onChange={set("website_url_confirm")} /></div>
        </div>
        <label className="flex items-start gap-2.5 mt-6 text-[14.5px] text-ink cursor-pointer">
          <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I have the right to share this information and these photos, and I agree that CAT may publish them on the Solutions Atlas with the credits I gave.</span>
        </label>
      </section>

      {error && <p role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-[14.5px] text-red-800">{error}</p>}
      <button type="submit" disabled={busy || uploading}
        className="mt-6 rounded-lg bg-teal px-6 py-3 text-[15.5px] font-medium text-white disabled:opacity-60">
        {busy ? "Sending…" : "Send for review"}
      </button>
    </form>
  );
}
