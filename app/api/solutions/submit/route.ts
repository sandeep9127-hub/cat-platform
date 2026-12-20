import { NextRequest, NextResponse, after } from "next/server";
import { parseContributor, parsePayload, insertSolutionSubmission, setVerification } from "@/lib/solutions/submissions";

export const runtime = "nodejs";
export const preferredRegion = "bom1";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: NextRequest) {
  const { getClientIp, rateLimit } = await import("@/lib/security/ratelimit");
  const limited = await rateLimit({ key: "solution-submit", ip: getClientIp(req), limit: 6, windowSec: 3600 });
  if (!limited.ok) return NextResponse.json({ error: "Too many submissions from this connection. Try again later." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Could not read the form." }, { status: 400 });
  }
  // Honeypot: real people never fill the hidden field.
  if (typeof body.website_url_confirm === "string" && body.website_url_confirm) return NextResponse.json({ ok: true });
  if (body.consent !== true) return NextResponse.json({ error: "Please tick the box to confirm you may share this." }, { status: 400 });

  const parsed = parsePayload(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const who = parseContributor(body);
  if (!who.ok) return NextResponse.json({ error: who.error }, { status: 400 });

  try {
    const id = await insertSolutionSubmission(parsed.payload, who.c);
    // The evidence check can take a minute (it may search the web); it runs after the reply.
    after(async () => {
      try {
        const { verifySubmission } = await import("@/lib/solutions/verify");
        await setVerification(id, await verifySubmission(parsed.payload, who.c));
      } catch (e) {
        console.error("[solutions] verify failed", id, (e as Error).message);
      }
      await notifyApprovers(parsed.payload.title).catch((e) => console.error("[solutions] email failed", (e as Error).message));
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("solutions/submit failed:", e);
    return NextResponse.json({ error: "Something went wrong saving this. Please try again." }, { status: 500 });
  }
}

/** Tell the approvers one is waiting. Nothing the submitter typed goes into the email. */
async function notifyApprovers(_title: string): Promise<void> {
  const { writeAudit } = await import("@/lib/audit");
  const note = (result: string) => writeAudit({ action: "solution.notified", entityType: "solution_submission", meta: { result } });
  if (process.env.SUBMISSION_ALERTS === "off") return void (await note("skipped: SUBMISSION_ALERTS=off"));
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) return void (await note("skipped: email not configured"));
  const { sendEmail } = await import("@/lib/notify/email");
  const { siteUrl } = await import("@/lib/share/links");
  const { countPendingSolutions } = await import("@/lib/solutions/submissions");
  const to = (process.env.SUBMISSION_APPROVER_EMAILS || "sandeep@agroecologyindia.org,chiranjit@agroecologyindia.org,imran@agroecologyindia.org")
    .split(",").map((e) => e.trim().toLowerCase()).filter((e) => /^\S+@\S+\.\S+$/.test(e));
  const n = await countPendingSolutions();
  const link = (await siteUrl("/admin/solutions")) ?? "https://hub.agroecologyindia.org/admin/solutions";
  const result = await sendEmail({
    to: [...new Set(to)],
    subject: `Solutions waiting for review: ${n}`,
    text: `A new solution was submitted to the Solutions Atlas. ${n} waiting for review.\n\nReview: ${link}`,
  });
  await note(result);
}
