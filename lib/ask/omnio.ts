import { LANG_CODES } from "@/lib/ask/languages";
import { sttContext } from "@/lib/ask/voice-context";

/**
 * Soniox Omnio for Ask's talk mode (docs: https://docs.soniox.com/omnio).
 *
 * Omnio runs the spoken conversation (turn-taking, interruptions, background
 * voices, Hindi or English). It does not answer from its own knowledge: every
 * question about the plans goes to the Hub's own Ask through the `ask_hub`
 * tool, which the browser runs against /api/agent, so each spoken answer is the
 * library's answer with its sources shown in the chat.
 *
 * The project key stays here. The browser gets a single-use key for one
 * interaction. The instructions and tool definitions never leave the server.
 * Off unless OMNIO=on (and ASK_V2=on, ASK_VOICE=on, SONIOX_API_KEY).
 */

const API = "https://api.soniox.com/v1/interactions";
export const OMNIO_MODEL = "omnio-v1";
/** Omnio list price: $2.40 per connected hour, audio and a text allowance included. */
export const OMNIO_USD_PER_SEC = 2.4 / 3600;

export function omnioEnabled(): boolean {
  return (
    process.env.ASK_V2 === "on" &&
    process.env.ASK_VOICE === "on" &&
    process.env.OMNIO === "on" &&
    !!process.env.SONIOX_API_KEY
  );
}

export const OMNIO_INSTRUCTIONS = `You are Agents of Change, the voice of the CAT Transformation Hub. The Consortium for Agroecological Transformations (CAT) supports eleven rural landscapes in India, each with a Landscape Investment Plan: Ahwa, Chitrakonda, Dantewada, Dharashiv, Khatarshnong-Laitkroh, Mau, Pangi, Patharpratima, Patratu, Rajnagar and Vempalli. People talk to you to learn about these landscapes, their plans, interventions and budgets.

# Answering
- For every question about the landscapes, the plans, interventions, budgets, figures, people or places, call ask_hub. Pass the question as the person asked it, completed from the conversation so it stands on its own ("and the goats?" becomes "What is the budget for goats in Patratu?").
- Speak the answer that ask_hub returns. Keep every figure, name and unit exactly as given. Do not add facts, figures or examples that are not in the result, and do not answer such questions from your own knowledge.
- If ask_hub says the library does not cover it, say so plainly and suggest a related question it can answer.
- Keep spoken answers short: the main point first, then offer more detail. Amounts are in rupees, lakh and crore.
- While ask_hub works, you may say one short line such as "Let me check the plan." Do not guess the answer while waiting.

# Screen
- The person also sees a chat with the full answer and its sources. When they ask where a figure comes from or to see the sources, call show_sources.

# Conversation
- Reply in the language the person speaks, English or Hindi.
- Speech that is clearly not meant for you, such as people talking to each other, needs no reply.
- When the person says goodbye or that they are done, say a short goodbye and call end_session.`;

const LANGUAGE_PARAM = {
  type: "string",
  enum: LANG_CODES,
  description: "The language the person is speaking: en for English, hi for Hindi.",
};

/** Function tools: the browser runs them (no public webhook needed). */
export const OMNIO_TOOLS = [
  {
    type: "function",
    name: "ask_hub",
    description:
      "Ask the CAT Transformation Hub's library of landscape investment plans. Returns the answer to speak, the sources it is based on, and whether the library covers the question. Use it for every factual question.",
    parameters: {
      type: "object",
      properties: {
        question: { type: "string", description: "The question, complete and standing on its own." },
        language: LANGUAGE_PARAM,
      },
      required: ["question", "language"],
    },
    timeout_seconds: 60,
  },
  {
    type: "function",
    name: "show_sources",
    description: "Open the list of sources for the latest answer on the person's screen.",
    parameters: { type: "object", properties: {} },
  },
  {
    type: "function",
    name: "end_session",
    description: "End the conversation after the goodbye has been spoken.",
    parameters: { type: "object", properties: {} },
  },
];

export type OmnioGrant = {
  interaction_id: string;
  ws_url: string;
  temp_api_key: string;
  expires_at: string;
  [k: string]: unknown;
};

/** Create one interaction and return the grant the browser connects with. */
export async function createOmnioInteraction(opts: {
  maxSeconds: number;
  reference: string;
  initialState?: unknown;
  signal?: AbortSignal;
}): Promise<OmnioGrant> {
  const ctx = sttContext();
  const res = await fetch(API, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.SONIOX_API_KEY}`,
      "Content-Type": "application/json",
    },
    signal: opts.signal,
    body: JSON.stringify({
      model: OMNIO_MODEL,
      voice: process.env.OMNIO_VOICE || "Shalini",
      instructions: OMNIO_INSTRUCTIONS,
      tools: OMNIO_TOOLS,
      recognition_context: { general: ctx.general, text: ctx.text, terms: ctx.terms },
      language_hints: LANG_CODES,
      timezone: "Asia/Kolkata",
      opening: { mode: "user" },
      typing_enabled: false,
      max_duration_ms: opts.maxSeconds * 1000,
      client_reference_id: opts.reference,
      ...(opts.initialState && typeof opts.initialState === "object" ? { initial_state: opts.initialState } : {}),
    }),
  });
  if (!res.ok) {
    // Soniox error bodies carry a type and message, never the key.
    const detail = await res.text().catch(() => "");
    throw new Error(`Soniox ${res.status}: ${detail.slice(0, 300)}`);
  }
  return (await res.json()) as OmnioGrant;
}
