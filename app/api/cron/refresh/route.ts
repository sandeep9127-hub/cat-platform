import { NextRequest, NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { authoriseCronRequest } from "@/lib/ingestion/run";
import { ALL_SCOPES, refreshPublic } from "@/lib/cache/public";
import { PHASE1_TAG } from "@/lib/dashboards/landscapes-phase1/snapshot";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Rebuild every saved public page. Called by scripts after they change the live database; not on a schedule. */
export async function POST(req: NextRequest) {
  if (!authoriseCronRequest(req)) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  revalidateTag(PHASE1_TAG);
  refreshPublic(...ALL_SCOPES);
  return NextResponse.json({ ok: true });
}
