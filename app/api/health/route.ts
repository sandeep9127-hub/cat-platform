import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 15;

/**
 * For uptime monitors. 200 = the site and its database answer; 503 = the database does not.
 * Reveals nothing but ok / not ok and timing. Never cached.
 */
export async function GET() {
  const started = Date.now();
  let dbOk = false;
  try {
    const { db } = await import("@/lib/db");
    await Promise.race([
      db.execute(sql`select 1`),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 6000)),
    ]);
    dbOk = true;
  } catch {
    dbOk = false;
  }
  return NextResponse.json(
    { ok: dbOk, db: dbOk ? "up" : "down", ms: Date.now() - started },
    { status: dbOk ? 200 : 503, headers: { "cache-control": "no-store" } },
  );
}
