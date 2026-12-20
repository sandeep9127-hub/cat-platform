import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 8 * 1024 * 1024;

/** What the file really is, from its first bytes (the browser's label is not trusted). */
function sniff(b: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "png";
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "webp";
  return null;
}

/** One photo per call. Re-encoded to WebP so location data in the file never leaves our servers. */
export async function POST(req: NextRequest) {
  const { getClientIp, rateLimit } = await import("@/lib/security/ratelimit");
  const limited = await rateLimit({ key: "solution-upload", ip: getClientIp(req), limit: 30, windowSec: 3600 });
  if (!limited.ok) return NextResponse.json({ error: "Too many uploads from this connection. Try again later." }, { status: 429 });

  const { storageEnabled, putObject } = await import("@/lib/storage/r2");
  if (!storageEnabled()) return NextResponse.json({ error: "Photo upload is not available right now." }, { status: 503 });

  if (Number(req.headers.get("content-length") ?? 0) > 9 * 1024 * 1024) return NextResponse.json({ error: "That photo is over 8 MB." }, { status: 413 });
  let file: File | null = null;
  try {
    const fd = await req.formData();
    const f = fd.get("file");
    file = f instanceof File ? f : null;
  } catch {
    return NextResponse.json({ error: "Could not read the upload." }, { status: 400 });
  }
  if (!file) return NextResponse.json({ error: "No photo attached." }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: "That photo is over 8 MB." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!sniff(bytes)) return NextResponse.json({ error: "Use a JPG, PNG or WebP photo." }, { status: 415 });

  try {
    const sharp = (await import("sharp")).default;
    const out = await sharp(bytes, { limitInputPixels: 80_000_000 })
      .rotate() // honour the camera's orientation, then drop the metadata
      .resize({ width: 1800, height: 1800, fit: "inside", withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();
    const id = randomUUID();
    await putObject(`solutions/uploads/${id}.webp`, new Uint8Array(out), "image/webp");
    await (await import("@/lib/solutions/submissions")).recordUpload(`solutions/uploads/${id}.webp`);
    return NextResponse.json({ ok: true, key: `solutions/uploads/${id}.webp`, id });
  } catch (e) {
    console.error("[solutions/upload]", (e as Error).message);
    return NextResponse.json({ error: "That file could not be read as a photo." }, { status: 422 });
  }
}
