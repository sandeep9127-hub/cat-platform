// Local dev against the Neon "dev" branch (never the live site's data).
//   node scripts/dev-devdb.mjs [port]
import { spawn } from "node:child_process";
import { config } from "dotenv";

process.chdir(new URL("..", import.meta.url).pathname); // run from this checkout whichever folder launched us

config({ path: ".env.local", quiet: true });
if (!process.env.DATABASE_URL_DEV) { console.error("DATABASE_URL_DEV is not set in .env.local"); process.exit(1); }
const port = process.argv[2] ?? "3300";
const env = { ...process.env, DATABASE_URL: process.env.DATABASE_URL_DEV, AUTH_URL: `http://localhost:${port}`, AUTH_TRUST_HOST: "true", SUBMISSION_ALERTS: "off" }; // dev never emails the approvers
const child = spawn("npx", ["next", "dev", "-p", port], { stdio: "inherit", env });
child.on("exit", (code) => process.exit(code ?? 0));
