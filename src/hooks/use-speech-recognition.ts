"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { buildSessionTranscript, mergeTranscript } from "@/lib/audio/transcript";
import type { SpeechSegment } from "@/types";

// Opt-in lifecycle logging for on-device debugging (phone has no devtools handy).
// Enable with NEXT_PUBLIC_DEBUG_AUDIO=true (always on in development).
const DEBUG =
  typeof process !== "undefined" &&
  (process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEBUG_AUDIO === "true");
const dbg = (...args: unknown[]) => {
  if (DEBUG) console.debug("[speech]", ...args);
};

// Android ends recognition frequently; auto-restart keeps a continuous session
// alive. Bounded so a genuinely dead engine can't spin forever.
const MAX_AUTO_RESTARTS = 8;

interface UseSpeechRecognitionResult {
  supported: boolean;
  listening: boolean;
  transcript: string; // finalized text
  interim: string; // in-progress text
  segments: SpeechSegment[];
  error: string | null;
  start: () => boolean;
  stop: () => void;
  reset: () => void;
}

/**
 * Live transcription via the browser Web Speech API.
 *
 * Text is REBUILT from `event.results` on every event (see lib/audio/transcript),
 * never appended, so re-emitted/growing results can't duplicate phrases. Finals
 * from earlier auto-restart sessions are kept in `committed*` refs and merged with
 * the current session — once. Segments are timestamped per finalized result for
 * the fluency analyzer.
 */
export function useSpeechRecognition(lang = "en-US"): UseSpeechRecognitionResult {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [segments, setSegments] = useState<SpeechSegment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const startTimeRef = useRef<number>(0);
  const manualStopRef = useRef<boolean>(false);
  const restartsRef = useRef<number>(0);

  // Finalized output from PREVIOUS (restarted) sessions.
  const committedTextRef = useRef<string>("");
  const committedSegsRef = useRef<SpeechSegment[]>([]);
  // Current session, rebuilt from event.results each event (not appended).
  const sessionFinalTextRef = useRef<string>("");
  const sessionSegsRef = useRef<SpeechSegment[]>([]);
  const sessionStampsRef = useRef<number[]>([]); // arrival time per finalized index

  useEffect(() => {
    if (typeof window === "undefined") return;
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    setSupported(!!Ctor);
  }, []);

  const resetState = useCallback(() => {
    committedTextRef.current = "";
    committedSegsRef.current = [];
    sessionFinalTextRef.current = "";
    sessionSegsRef.current = [];
    sessionStampsRef.current = [];
    restartsRef.current = 0;
    setTranscript("");
    setInterim("");
    setSegments([]);
  }, []);

  const buildRecognition = useCallback(() => {
    const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Ctor) return null;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      dbg("onstart");
      setListening(true);
    };

    rec.onresult = (event: SpeechRecognitionEvent) => {
      // Rebuild this session's text from the authoritative result list. Never
      // append — that is what caused progressive phrase duplication.
      const { finalText, interimText, finals } = buildSessionTranscript(event.results);

      // Stamp each newly-finalized index once, for approximate segment timing.
      while (sessionStampsRef.current.length < finals.length) {
        sessionStampsRef.current.push(performance.now() - startTimeRef.current);
      }
      const baseEnd = committedSegsRef.current.length
        ? committedSegsRef.current[committedSegsRef.current.length - 1].endMs
        : 0;
      const sessionSegs: SpeechSegment[] = finals.map((text, i) => ({
        text,
        startMs: i === 0 ? baseEnd : sessionStampsRef.current[i - 1] ?? baseEnd,
        endMs: sessionStampsRef.current[i] ?? performance.now() - startTimeRef.current,
      }));

      sessionFinalTextRef.current = finalText;
      sessionSegsRef.current = sessionSegs;
      if (finals.length) restartsRef.current = 0; // healthy session

      if (interimText) dbg("interim:", interimText);
      if (finalText) dbg("final(rebuilt):", finalText);

      setTranscript(mergeTranscript(committedTextRef.current, finalText));
      setSegments([...committedSegsRef.current, ...sessionSegs]);
      setInterim(interimText);
    };

    rec.onerror = (e: SpeechRecognitionErrorEvent) => {
      dbg("onerror:", e.error);
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        setError("Microphone permission denied.");
        manualStopRef.current = true;
        setListening(false);
        try {
          rec.abort();
        } catch {
          /* ignore */
        }
        return;
      }
      // no-speech / aborted / network / audio-capture are transient (common on
      // Android) — let onend auto-restart (bounded) instead of killing the session.
    };

    rec.onend = () => {
      dbg("onend", { manualStop: manualStopRef.current, restarts: restartsRef.current });
      if (!manualStopRef.current && recognitionRef.current && restartsRef.current < MAX_AUTO_RESTARTS) {
        // Commit this session's finals so the fresh next session can neither lose
        // nor duplicate them, then restart for continuous capture.
        committedTextRef.current = mergeTranscript(committedTextRef.current, sessionFinalTextRef.current);
        committedSegsRef.current = [...committedSegsRef.current, ...sessionSegsRef.current];
        sessionFinalTextRef.current = "";
        sessionSegsRef.current = [];
        sessionStampsRef.current = [];
        restartsRef.current += 1;
        try {
          recognitionRef.current.start();
          return;
        } catch (err) {
          dbg("restart failed", err);
        }
      }
      setListening(false);
    };

    return rec;
  }, [lang]);

  const start = useCallback(() => {
    setError(null);
    resetState();
    manualStopRef.current = false;
    startTimeRef.current = performance.now();

    const rec = buildRecognition();
    if (!rec) {
      setError("Speech recognition is not supported in this browser. Try Chrome or Edge.");
      return false;
    }
    recognitionRef.current = rec;
    try {
      rec.start();
      dbg("start()");
      setListening(true);
      return true;
    } catch (err) {
      dbg("start() threw", err);
      setError("Could not start speech recognition.");
      return false;
    }
  }, [buildRecognition, resetState]);

  const stop = useCallback(() => {
    dbg("stop()");
    manualStopRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
    setInterim("");
  }, []);

  const reset = useCallback(() => {
    resetState();
    setError(null);
  }, [resetState]);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      try {
        recognitionRef.current?.abort();
      } catch {
        /* ignore */
      }
    };
  }, []);

  return { supported, listening, transcript, interim, segments, error, start, stop, reset };
}
