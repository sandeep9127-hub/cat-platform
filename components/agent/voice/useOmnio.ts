"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BrowserConversation, InteractionToolError, type InteractionClientGrant } from "@soniox/client";
import type { LangCode } from "@/lib/ask/languages";
import { toSpoken } from "@/lib/ask/spoken";
import type { AnswerHandlers, VoiceState } from "./useVoice";

/**
 * Talk mode on Soniox Omnio (lib/ask/omnio.ts). The Web SDK records the
 * microphone, plays Omnio's speech and handles interruptions. Omnio's ask_hub
 * tool runs here: it sends the question through the chat's own `ask`, so the
 * answer and its sources land in the chat exactly as for a typed or spoken
 * question, and the spoken form of that answer goes back to Omnio to say.
 *
 * Returns the same shape as useVoice, so talk mode can use either engine.
 */

export function useOmnio(opts: {
  /** Ask the Hub one question in `lang`; the handlers stream the answer back. */
  ask: (question: string, handlers: AnswerHandlers, lang: LangCode) => void;
  /** Cancel the answer in flight. */
  stopAnswer: () => void;
  /** Open the sources list inside talk mode. */
  showSources: () => void;
}) {
  const [state, setState] = useState<VoiceState>("off");
  const [heard, setHeard] = useState("");
  const [caption, setCaption] = useState("");
  const [lastQuestion, setLastQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [outLevel, setOutLevel] = useState(0);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const convRef = useRef<BrowserConversation | null>(null);
  const asking = useRef(0); // ask_hub calls in flight

  const sync = useCallback(() => {
    const c = convRef.current;
    if (!c) return;
    const s = c.getSnapshot();
    const live = s.status === "live" || s.status === "resuming";
    const speaking = s.playing.length > 0;
    setState(
      s.status === "connecting"
        ? "connecting"
        : !live
          ? "off"
          : speaking
            ? "speaking"
            : asking.current > 0
              ? "thinking"
              : "listening",
    );
    setOutLevel(speaking ? 0.6 : 0); // the SDK reports no level; a steady pulse while Omnio speaks
    setHeard(s.hearing.final + s.hearing.nonfinal);
    for (let i = s.transcript.length - 1; i >= 0; i--) {
      const it = s.transcript[i];
      if (it.type === "agent_output") {
        setCaption(it.text ?? "");
        break;
      }
    }
    for (let i = s.transcript.length - 1; i >= 0; i--) {
      const it = s.transcript[i];
      if (it.type === "user_input") {
        setLastQuestion(it.text ?? "");
        break;
      }
    }
    if (s.status === "ended") {
      setStartedAt(null);
      if (s.end?.cause === "error") setError(s.error?.message || "The voice session stopped. Tap to start again.");
      else if (s.end?.cause === "connection_lost") setError("The connection dropped. Tap to start again.");
    }
  }, []);

  /** Run one ask_hub call through the chat; resolve with the full answer text. */
  const askHub = useCallback((question: string, lang: LangCode, signal: AbortSignal) => {
    return new Promise<string>((resolve, reject) => {
      let text = "";
      const onAbort = () => {
        optsRef.current.stopAnswer();
        reject(new InteractionToolError("The question was cancelled."));
      };
      signal.addEventListener("abort", onAbort, { once: true });
      optsRef.current.ask(
        question,
        {
          onDelta: (t) => {
            text += t;
          },
          onDone: () => {
            signal.removeEventListener("abort", onAbort);
            resolve(text.trim());
          },
          onError: (m) => {
            signal.removeEventListener("abort", onAbort);
            reject(new InteractionToolError(`The Hub could not answer: ${m}`));
          },
        },
        lang,
      );
    });
  }, []);

  const conversation = useCallback(() => {
    if (convRef.current) return convRef.current;
    const c = new BrowserConversation({
      get_grant: async ({ signal }) => {
        const res = await fetch("/api/agent/omnio", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // No app state is sent: the server builds the whole interaction.
          body: "{}",
          signal,
        });
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) throw new Error(j.error || `Could not start (${res.status}).`);
        return j as InteractionClientGrant;
      },
      tool_handlers: {
        ask_hub: async (args, call) => {
          const a = (args ?? {}) as { question?: unknown; language?: unknown };
          const question = typeof a.question === "string" ? a.question.trim().slice(0, 1000) : "";
          if (!question) throw new InteractionToolError("Pass the question to ask.");
          const lang: LangCode = a.language === "hi" ? "hi" : "en";
          asking.current++;
          sync();
          try {
            // Spoken form, as the current voice agent speaks it: no [1] markers, "₹66.61 cr" as words.
            const answer = toSpoken((await askHub(question, lang, call.signal)).replace(/\[\d+\]/g, ""), lang);
            if (!answer) return { covered: false, answer: "The library has no answer to this question." };
            return { covered: true, answer };
          } finally {
            asking.current--;
            sync();
          }
        },
        show_sources: () => {
          optsRef.current.showSources();
          return "The sources are open on the screen.";
        },
        end_session: (_args, call) => {
          call.stopAfterPlayback();
          return "Ending the conversation.";
        },
      },
    });
    c.subscribe(sync);
    c.on("warning", (w) => console.warn("[omnio]", w));
    convRef.current = c;
    return c;
  }, [askHub, sync]);

  /** Start from a tap, so the browser allows sound. */
  const start = useCallback(async () => {
    setError(null);
    setCaption("");
    setHeard("");
    try {
      await conversation().start();
      setStartedAt(Date.now());
    } catch (e) {
      const name = (e as Error)?.name ?? "";
      setError(
        name === "AudioPermissionError"
          ? "Microphone access is blocked. Allow it in the browser, then tap to start."
          : (e as Error)?.message || "Voice could not start.",
      );
      setState("off");
    }
  }, [conversation]);

  const end = useCallback(() => {
    void convRef.current?.stop();
    setStartedAt(null);
  }, []);

  const interrupt = useCallback(() => {
    convRef.current?.stopAgentOutput();
  }, []);

  useEffect(
    () => () => {
      convRef.current?.dispose();
      convRef.current = null;
    },
    [],
  );

  return {
    state,
    heard,
    caption,
    lastQuestion,
    level: 0,
    outLevel,
    error,
    start,
    end,
    startedAt,
    interrupt,
    exportRecording: () => null as string | null,
  };
}
