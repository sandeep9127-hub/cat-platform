import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Editors and admins download a contributor's proof document. Never public. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ file: string }> }) {
  const { auth } = await import("@/auth");
  const role = ((await auth())?.user as { role?: string } | undefined)?.role;
  if (role !== "admin" && role !== "editor") return new NextResponse("Not found", { status: 404 });
  const { file } = await ctx.params;
  const m = /^([a-f0-9-]{36})\.(pdf|docx)$/.exec(file);
  if (!m) return new NextResponse("Not found", { status: 404 });
  try {
    const { getObjectBytes } = await import("@/lib/storage/r2");
    const bytes = await getObjectBytes(`solutions/proof/${m[1]}.${m[2]}`);
    return new NextResponse(Buffer.from(bytes), {
      headers: {
        "content-type": m[2] === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "content-disposition": `attachment; filename="proof-${m[1].slice(0, 8)}.${m[2]}"`,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
