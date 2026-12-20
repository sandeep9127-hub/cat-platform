"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Inbox, FileText, Users, KeyRound, Compass, Wallet, FileBarChart, BookOpen, Map, Files, ScrollText, Link2,
  Building2, LineChart, BarChart3, Bot, ShieldCheck, UserCog, History, UserCircle, Menu, X, Search, Lightbulb } from "lucide-react";
import { GROUPS, INBOX, type Item } from "./AdminNav";

const ICON: Record<string, React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>> = {
  "/admin/inbox": Inbox, "/admin/submissions": FileText, "/admin/solutions": Lightbulb, "/admin/access-requests": KeyRound, "/admin/candidates": Compass,
  "/admin/budget-changes": Wallet, "/admin/report-changes": FileBarChart, "/admin/factsheets": BookOpen, "/admin/landscapes": Map,
  "/admin/documents": Files, "/admin/briefs": ScrollText, "/admin/sources": Link2, "/admin/organizations": Building2,
  "/admin/budget-tables": LineChart, "/admin/quality": ShieldCheck, "/admin/team": UserCog, "/admin/audit": History, "/admin/account": UserCircle, "/admin/analytics": BarChart3, "/admin/agent": Bot,
};

const isOn = (path: string, href: string) => path === href || path.startsWith(href + "/");

/**
 * Left sidebar for the admin desk (the Zendesk / Slite / Lemni pattern): grouped sections with
 * icons, a quick-jump search at the top, live counts on queues, the signed-in person at the bottom.
 * On small screens it becomes a top bar with a slide-in drawer.
 */
export function AdminSidebar({
  isAdmin, email, role, counts, signOutSlot,
}: { isAdmin: boolean; email: string; role: string; counts: Record<string, number>; signOutSlot: React.ReactNode }) {
  const path = usePathname() ?? "";
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);

  const row = (i: Item) => {
    const on = isOn(path, i.href);
    const Icon = ICON[i.href] ?? FileText;
    const n = counts[i.href] ?? 0;
    return (
      <li key={i.href}>
        <Link
          href={i.href}
          aria-current={on ? "page" : undefined}
          className={`group flex items-center gap-2.5 h-9 px-2.5 rounded-lg text-[13.5px] transition-colors ${
            on ? "bg-white text-ink font-medium shadow-[0_1px_2px_rgba(26,38,37,0.08)] ring-1 ring-line" : "text-ink-soft hover:bg-black/[0.04] hover:text-ink"
          }`}
        >
          <Icon size={16} strokeWidth={1.75} className={on ? "text-teal" : "text-muted group-hover:text-ink-soft"} />
          <span className="truncate">{i.label}</span>
          {n > 0 && (
            <span className={`ml-auto min-w-[20px] text-center rounded-full px-1.5 text-[11px] tabular-nums ${on ? "bg-teal/10 text-deep-teal" : "bg-black/[0.06] text-ink-soft"}`}>{n}</span>
          )}
        </Link>
      </li>
    );
  };

  const nav = (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3">
        <Link href="/admin" className="flex items-center gap-2 font-sans font-semibold text-[16px] tracking-[-0.01em] text-deep-teal">
          <span className="grid place-items-center w-7 h-7 rounded-lg bg-deep-teal text-paper text-[13px]">C</span>
          CAT desk
        </Link>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))}
          className="mt-3.5 w-full flex items-center gap-2 h-9 px-2.5 rounded-lg bg-white ring-1 ring-line text-[13px] text-muted hover:text-ink-soft"
        >
          <Search size={15} strokeWidth={1.75} /> Search or jump to…
          <kbd className="ml-auto font-mono text-[10.5px] opacity-70">⌘K</kbd>
        </button>
      </div>

      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-2.5 pb-3">
        <ul className="list-none m-0 p-0 space-y-0.5">{row(INBOX)}</ul>
        {GROUPS.map((g) => {
          const items = g.items.filter((i) => !i.adminOnly || isAdmin);
          return (
            <div key={g.label} className="mt-5">
              <p className="px-2.5 mb-1 text-[11px] font-medium uppercase tracking-[0.08em] text-muted">{g.label}</p>
              <ul className="list-none m-0 p-0 space-y-0.5">{items.map(row)}</ul>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-line px-3 py-3 flex items-center gap-2.5">
        <span className="grid place-items-center w-8 h-8 rounded-full bg-teal/15 text-deep-teal text-[12px] font-semibold uppercase">{email.slice(0, 1)}</span>
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[12.5px] text-ink truncate">{email}</p>
          <p className="m-0 text-[11px] uppercase tracking-[0.08em] text-muted">{role}</p>
        </div>
        {signOutSlot}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden md:block fixed inset-y-0 left-0 w-[248px] bg-cream border-r border-line z-30">{nav}</aside>
      <div className="md:hidden sticky top-0 z-40 bg-cream border-b border-line h-12 flex items-center px-3 gap-3">
        <button type="button" aria-label={open ? "Close menu" : "Open menu"} onClick={() => setOpen((o) => !o)} className="grid place-items-center w-9 h-9 rounded-lg ring-1 ring-line bg-white">
          {open ? <X size={16} /> : <Menu size={16} />}
        </button>
        <Link href="/admin" className="font-semibold text-[15px] text-deep-teal">CAT desk</Link>
      </div>
      {open && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="w-[272px] max-w-[85vw] bg-cream h-full shadow-xl">{nav}</div>
          <button type="button" aria-label="Close menu" className="flex-1 bg-black/30" onClick={() => setOpen(false)} />
        </div>
      )}
    </>
  );
}
