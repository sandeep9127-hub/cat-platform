import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

/** Serves a contributed photo from storage. Ids are random and the key is built here, never taken from the caller. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  if (!/^[a-f0-9-]{36}$/.test(id)) return new NextResponse("Not found", { status: 404 });
  try {
    const { getObjectBytes } = await import("@/lib/storage/r2");
    const bytes = await getObjectBytes(`solutions/uploads/${id}.webp`);
    return new NextResponse(Buffer.from(bytes), {
      headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
