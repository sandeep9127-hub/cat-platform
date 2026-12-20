import { NextRequest, NextResponse } from "next/server";
import { authoriseCronRequest } from "@/lib/ingestion/run";
import { cleanupSolutionUploads } from "@/lib/solutions/submissions";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** Weekly: delete photos and files that were uploaded but never used, and those of long-rejected submissions. */
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV === "production" && !authoriseCronRequest(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    return NextResponse.json({ ok: true, ...(await cleanupSolutionUploads()) });
  } catch (e) {
    console.error("[cron/solution-uploads]", (e as Error).message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
