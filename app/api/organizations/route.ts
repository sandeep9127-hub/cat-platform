import { NextResponse } from "next/server";
import { getDirectory } from "@/lib/db/directory";
import { cachedPublic } from "@/lib/cache/public";

export const runtime = "nodejs";
export const preferredRegion = "bom1";
// The CDN keeps the response for an hour; behind it, a saved copy is used until an organisation changes.
export const dynamic = "force-dynamic";

const savedDirectory = cachedPublic(getDirectory, "directory-v1", "directory");

export async function GET() {
  try {
    const data = await savedDirectory();
    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (e) {
    console.error("organizations directory fetch failed:", e);
    return NextResponse.json({ error: "directory_unavailable" }, { status: 500 });
  }
}
