import { NextRequest, NextResponse } from "next/server";
import { sql } from "drizzle-orm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Serves a contributed photo. A photo is public only once it belongs to a published fact sheet;
 * until then (pending, rejected or abandoned) only a signed-in editor or admin can see it.
 * The storage key is built here from a validated id, never taken from the caller.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new NextResponse("Not found", { status: 404 });
  const key = `solutions/uploads/${id}.webp`;
  try {
    const { db } = await import("@/lib/db");
    const hit = (await db.execute(sql`
      SELECT 1 FROM "cat".solution_factsheets
      WHERE status = 'published' AND images @> ${JSON.stringify([{ key }])}::jsonb LIMIT 1`).catch(() => ({ rows: [] }))) as unknown as { rows: unknown[] };
    let published = hit.rows.length > 0;
    if (!published) {
      const { auth } = await import("@/auth");
      const role = ((await auth())?.user as { role?: string } | undefined)?.role;
      if (role !== "admin" && role !== "editor") return new NextResponse("Not found", { status: 404 });
    }
    const { getObjectBytes } = await import("@/lib/storage/r2");
    const bytes = await getObjectBytes(key);
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "content-type": "image/webp",
        "cache-control": published ? "public, max-age=86400" : "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
