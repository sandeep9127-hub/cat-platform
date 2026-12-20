"use client";

import { useState } from "react";

/**
 * Submit button for a plain form post that takes a while (fact sheet generation is
 * web search plus a grounded write, up to about a minute). After the click it shows
 * a working state and a banner so nobody wonders whether anything happened, and it
 * blocks a second click that would start a duplicate run.
 */
export function GenerateButton({ children, className, busyLabel = "Generating…", message = "Generating the fact sheet. This takes up to a minute. Please keep this page open." }: { children: React.ReactNode; className: string; busyLabel?: string; message?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <>
      <button
        type="submit"
        aria-busy={busy}
        className={`${className} ${busy ? "opacity-70 cursor-wait" : ""}`}
        onClick={(e) => {
          if (busy) { e.preventDefault(); return; }
          // Let the browser submit the form first, then flip the state.
          setTimeout(() => setBusy(true), 0);
        }}
      >
        {busy ? (
          <span className="inline-flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-full border-2 border-current border-t-transparent animate-spin" />
            {busyLabel}
          </span>
        ) : children}
      </button>
      {busy && (
        <div role="status" aria-live="polite" className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-card bg-deep-teal text-paper px-5 py-3 text-[13.5px] shadow-xl flex items-center gap-3">
          <span className="inline-block w-4 h-4 rounded-full border-2 border-paper border-t-transparent animate-spin" />
          {message}
        </div>
      )}
    </>
  );
}
