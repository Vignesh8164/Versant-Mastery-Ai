"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface UseTextToSpeechResult {
  supported: boolean;
  speaking: boolean;
  voices: SpeechSynthesisVoice[];
  speak: (text: string, opts?: { rate?: number; voiceURI?: string | null; onEnd?: () => void }) => void;
  cancel: () => void;
}

/** Browser SpeechSynthesis wrapper for prompts (no paid TTS). */
export function useTextToSpeech(): UseTextToSpeechResult {
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    setSupported(true);

    const loadVoices = () => {
      const v = window.speechSynthesis.getVoices();
      // Prefer English voices first.
      const sorted = [...v].sort((a, b) => {
        const ae = a.lang.startsWith("en") ? 0 : 1;
        const be = b.lang.startsWith("en") ? 0 : 1;
        return ae - be;
      });
      setVoices(sorted);
    };
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const speak = useCallback(
    (text: string, opts?: { rate?: number; voiceURI?: string | null; onEnd?: () => void }) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window) || !text.trim()) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = opts?.rate ?? 1;
      u.lang = "en-US";
      if (opts?.voiceURI) {
        const match = window.speechSynthesis.getVoices().find((v) => v.voiceURI === opts.voiceURI);
        if (match) u.voice = match;
      } else {
        const en = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en"));
        if (en) u.voice = en;
      }
      u.onstart = () => setSpeaking(true);
      u.onend = () => {
        setSpeaking(false);
        opts?.onEnd?.();
      };
      u.onerror = () => setSpeaking(false);
      utterRef.current = u;
      window.speechSynthesis.speak(u);
    },
    [],
  );

  const cancel = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  }, []);

  useEffect(() => () => cancel(), [cancel]);

  return { supported, speaking, voices, speak, cancel };
}
