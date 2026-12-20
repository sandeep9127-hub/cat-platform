"use client";

/** Last resort: shown only if the root layout itself fails. Plain HTML, no dependencies that could fail too. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#faf8f3", color: "#1c2b24", margin: 0 }}>
        <main style={{ maxWidth: 560, margin: "0 auto", padding: "96px 24px" }}>
          <p style={{ letterSpacing: ".12em", textTransform: "uppercase", fontSize: 12, color: "#8a3b2a" }}>Something went wrong</p>
          <h1 style={{ fontSize: 36, lineHeight: 1.1, margin: "16px 0" }}>The Transformation Hub is having a moment.</h1>
          <p style={{ fontSize: 17, lineHeight: 1.55 }}>
            We have been told and are on it. Please try again in a minute.
          </p>
          <button onClick={() => reset()} style={{ marginTop: 24, padding: "12px 20px", borderRadius: 999, border: "1px solid #1c2b24", background: "#1c2b24", color: "#fff", fontSize: 15, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
