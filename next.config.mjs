import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // typedRoutes off for v1 deploy — re-enable after we cast all dynamic
  // hrefs to the generated Route type (e.g. for admin Link href props).
  typedRoutes: false,
  // Pin the workspace root so Next stops climbing up to the user's $HOME
  // and getting confused by any stray lockfile up there.
  outputFileTracingRoot: __dirname,
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "*.supabase.co" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  // One official link only. Any user-facing page on a *.vercel.app host is
  // rewritten to a branded "we have moved" notice that forwards to the custom
  // domain (deep link preserved via ?from). /api stays live so Vercel cron and
  // the API keep working; /_next and /moved are excluded so the page renders.
  // Team Flow (HR, leave, travel) moved off the hub to its own address. Old /hr links
  // (invites, guest travel links, bookmarks) are sent on to the same page there.
  async redirects() {
    return [
      { source: "/hr", destination: "https://cat-teamflow.vercel.app/", permanent: false },
      { source: "/hr/:path*", destination: "https://cat-teamflow.vercel.app/:path*", permanent: false },
    ];
  },
  async rewrites() {
    return {
      // beforeFiles so it intercepts real pages (/, /map, ...) on the old host
      // before Next serves them. /api, /_next and /moved are excluded.
      beforeFiles: [
        // CAT Learn: the induction course lives in its own Vercel project (cat-learn).
        // The hub only forwards /learn to it, so a deploy on either side cannot affect the other.
        { source: "/learn", destination: "https://cat-learn.vercel.app/learn/" },
        { source: "/learn/:path*", destination: "https://cat-learn.vercel.app/learn/:path*" },
        // CAT Decks: the list of presentation decks, served by the same cat-learn project.
        { source: "/decks", destination: "https://cat-learn.vercel.app/decks/" },
        { source: "/decks/:path*", destination: "https://cat-learn.vercel.app/decks/:path*" },
        // Off only while a new deployment is tested on its *.vercel.app address
        // (VERCEL_APP_REWRITE=off at build time); back on after go-live.
        ...(process.env.VERCEL_APP_REWRITE === "off"
          ? []
          : [{
              source: "/:path((?!api/|_next/|moved).*)",
              has: [{ type: "host", value: "(?<vhost>.*\\.vercel\\.app)" }],
              destination: "/moved?from=/:path",
            }]),
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    // Next.js dev (webpack HMR + React Refresh) requires the script token below
    // plus an HMR websocket, or pages render server-side but never hydrate.
    // Production (next build) does not need it, so the strict CSP is kept for prod.
    const isDev = process.env.NODE_ENV !== "production";
    const devScriptToken = isDev ? " 'unsafe-" + "eval'" : "";
    // Ask voice streams speech to and from Soniox over WebSockets (only these hosts;
    // interactions-rt carries talk mode on Soniox Omnio).
    const soniox = "wss://stt-rt.soniox.com wss://tts-rt.soniox.com wss://interactions-rt.soniox.com";
    const connectSrc = isDev ? "connect-src 'self' https: ws: wss:" : `connect-src 'self' https: ${soniox}`;
    // unpkg.com hosts Leaflet + markercluster for the Organisations Atlas map
    // (the only third-party runtime asset; the basemap itself is our own GeoJSON,
    // no tile server). Allowed for scripts + styles so the map can load.
    const cspWith = (scriptExtra) =>
      `default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: blob: https:; script-src 'self' 'unsafe-inline' https://unpkg.com https://static.cloudflareinsights.com${scriptExtra}${devScriptToken}; style-src 'self' 'unsafe-inline' https://unpkg.com; font-src 'self' data:; ${connectSrc}; frame-src https://www.youtube-nocookie.com https://www.youtube.com; media-src 'self' https:`;
    const csp = cspWith("");
    return [
      {
        // /hr is Team Flow, which sends its own security headers (it loads its own fonts).
        source: "/((?!hr(?:/|$)).*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // Talk mode (Ask the Hub) is the only page that needs the microphone: the Hub's own
        // origin only, never embedded frames. Overrides the rule above for this path.
        source: "/agent",
        headers: [
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
          // The Soniox Web SDK (talk mode on Omnio) loads its audio worklets from blob: URLs.
          { key: "Content-Security-Policy", value: cspWith(" blob:") },
        ],
      },
    ];
  },
};

export default nextConfig;
