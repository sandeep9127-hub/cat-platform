import { NextRequest, NextResponse } from "next/server";
import { authoriseCronRequest } from "@/lib/ingestion/run";
import { runAgent } from "@/lib/agent/run";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Daily agent-mode pass. Does nothing unless an admin has switched agent mode on. */
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV === "production" && !authoriseCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const r = await runAgent();
  return NextResponse.json({ stopped: r.stopped ?? null, handled: r.items.length, usedToday: r.usedToday });
}
