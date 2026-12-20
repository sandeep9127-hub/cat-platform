import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { MAX_DOC_BYTES, sniffDoc } from "@/lib/solutions/proof";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** One proof document (PDF or Word) per call. Stored privately: only editors can open it. */
export async function POST(req: NextRequest) {
  const { getClientIp, rateLimit } = await import("@/lib/security/ratelimit");
  const limited = await rateLimit({ key: "solution-upload-doc", ip: getClientIp(req), limit: 12, windowSec: 3600 });
  if (!limited.ok) return NextResponse.json({ error: "Too many uploads from this connection. Try again later." }, { status: 429 });
  const { storageEnabled, putObject } = await import("@/lib/storage/r2");
  if (!storageEnabled()) return NextResponse.json({ error: "Upload is not available right now." }, { status: 503 });

  if (Number(req.headers.get("content-length") ?? 0) > MAX_DOC_BYTES + 1024 * 1024) return NextResponse.json({ error: "That file is over 15 MB." }, { status: 413 });
  let file: File | null = null;
  try {
    const f = (await req.formData()).get("file");
    file = f instanceof File ? f : null;
  } catch {
    return NextResponse.json({ error: "Could not read the upload." }, { status: 400 });
  }
  if (!file) return NextResponse.json({ error: "No file attached." }, { status: 400 });
  if (file.size > MAX_DOC_BYTES) return NextResponse.json({ error: "That file is over 15 MB." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = await sniffDoc(bytes);
  if (!kind) return NextResponse.json({ error: "Use a PDF or a Word (.docx) file." }, { status: 415 });

  const id = randomUUID();
  const key = `solutions/proof/${id}.${kind}`;
  try {
    await putObject(key, bytes, kind === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    await (await import("@/lib/solutions/submissions")).recordUpload(key);
    const name = file.name.replace(/^.*[\\/]/, "").replace(/[^\w .()-]/g, "").slice(0, 120) || `report.${kind}`;
    return NextResponse.json({ ok: true, key, id, name });
  } catch (e) {
    console.error("[solutions/upload-doc]", (e as Error).message);
    return NextResponse.json({ error: "Could not save the file." }, { status: 500 });
  }
}
