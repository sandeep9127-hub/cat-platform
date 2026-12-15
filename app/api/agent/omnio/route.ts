import { NextResponse, type NextRequest } from "next/server";
import { rateLimit, getClientIp } from "@/lib/security/ratelimit";
import { isJson, releaseVoice, reserveVoice, SESSION_SEC } from "@/lib/ask/voice-keys";
import { createOmnioInteraction, omnioEnabled, OMNIO_USD_PER_SEC } from "@/lib/ask/omnio";

/**
 * POST /api/agent/omnio → start one Soniox Omnio conversation for talk mode.
 * Creates the interaction here (instructions and tools stay on the server) and
 * returns the grant: the connection URL and a single-use key for that one
 * interaction. The session's full cost (10 minutes at Omnio's hourly price) is
 * reserved in the daily "voice" pool before the interaction is created.
 * Off unless OMNIO=on.
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!omnioEnabled()) return NextResponse.json({ error: "Voice is not available." }, { status: 404 });
  // JSON only: a cross-site form can't send it without a CORS preflight.
  if (!isJson(req)) return NextResponse.json({ error: "Expected application/json" }, { status: 415 });
  const limited = await rateLimit({ key: "ask_omnio", ip: getClientIp(req), limit: 4, windowSec: 60 });
  if (!limited.ok) return NextResponse.json({ error: "Too many voice sessions. Please wait a minute." }, { status: 429 });

  const body = (await req.json().catch(() => ({}))) as { initial_state?: unknown };
  const session = await reserveVoice("omnio_session", SESSION_SEC * OMNIO_USD_PER_SEC);
  if (!session) {
    return NextResponse.json({ error: "Voice has reached today's limit. You can still type your question." }, { status: 429 });
  }
  try {
    // The reference ties the interaction to this budget reservation, not to a person.
    const grant = await createOmnioInteraction({
      maxSeconds: SESSION_SEC,
      reference: `hub-${session}`,
      initialState: body.initial_state,
      signal: AbortSignal.timeout(10_000),
    });
    return NextResponse.json(grant, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    await releaseVoice(session).catch(() => {});
    console.error("[ask_omnio] create interaction failed:", (e as Error).message);
    return NextResponse.json({ error: "Voice is temporarily unavailable. You can still type your question." }, { status: 502 });
  }
}
