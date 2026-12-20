"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { GROUPS, INBOX } from "./AdminNav";

/** Cmd/Ctrl+K: type a few letters, press Enter, jump to any admin page. */
export function QuickJump({ isAdmin, hideTrigger }: { isAdmin: boolean; hideTrigger?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const all = useMemo(
    () => [{ ...INBOX, group: "Start" }, ...GROUPS.flatMap((g) => g.items.filter((x) => !x.adminOnly || isAdmin).map((x) => ({ ...x, group: g.label })))],
    [isAdmin],
  );
  const hits = all.filter((x) => (x.label + " " + x.group).toLowerCase().includes(q.trim().toLowerCase())).slice(0, 8);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); setQ(""); setI(0); }
      else if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);

  const go = (href: string) => { setOpen(false); router.push(href); };

  return (
    <>
      {!hideTrigger && <button type="button" onClick={() => { setOpen(true); setQ(""); setI(0); }} className="hidden md:inline font-mono text-[11px] uppercase tracking-[0.12em] text-muted hover:text-teal border border-line rounded-full px-2.5 py-1">
        Jump to… <span className="opacity-60">⌘K</span>
      </button>}
      {open && (
        <div className="fixed inset-0 z-50 bg-black/30 flex items-start justify-center pt-[15vh] px-4" onClick={() => setOpen(false)}>
          <div className="w-full max-w-[480px] rounded-card bg-paper border border-line shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <input
              ref={input}
              value={q}
              onChange={(e) => { setQ(e.target.value); setI(0); }}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setI((x) => Math.min(x + 1, hits.length - 1)); }
                else if (e.key === "ArrowUp") { e.preventDefault(); setI((x) => Math.max(x - 1, 0)); }
                else if (e.key === "Enter" && hits[i]) go(hits[i].href);
              }}
              placeholder="Go to a page: submissions, fact sheets, team…"
              className="w-full px-4 py-3.5 text-[15px] bg-paper border-b border-line focus:outline-none"
            />
            <ul className="list-none m-0 p-1.5 max-h-[320px] overflow-auto">
              {hits.length === 0 && <li className="px-3 py-3 text-[13px] text-muted">No page matches.</li>}
              {hits.map((h, n) => (
                <li key={h.href}>
                  <button type="button" onMouseEnter={() => setI(n)} onClick={() => go(h.href)} className={`w-full text-left px-3 py-2 rounded-card text-[14px] flex justify-between ${n === i ? "bg-cream text-deep-teal" : "text-ink"}`}>
                    <span>{h.label}</span><span className="font-mono text-[11px] uppercase tracking-[0.1em] text-muted">{h.group}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </>
  );
}
