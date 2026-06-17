"use client";

import { useCallback, useState } from "react";
import { enqueueAttempt } from "@/lib/offline-queue";
import type { ModuleId, Difficulty } from "@/lib/constants";
import type { ClientPrompt } from "@/lib/content/repository";
import type { ScoreBreakdown, SpeechSegment } from "@/types";

export interface SubmitPayload {
  difficulty?: Difficulty;
  promptId?: string;
  promptText?: string;
  expectedText?: string;
  transcript?: string;
  durationSec?: number;
  responseTimeSec?: number;
  acceptableAnswers?: string[];
  submittedOrder?: string[];
  keyPoints?: string[];
  segments?: SpeechSegment[];
  useAi?: boolean;
  model?: string | null;
}

export interface PracticeResult {
  breakdown: ScoreBreakdown;
  rewards: {
    xpEarned: number;
    leveledUp: boolean;
    level: number;
    currentStreak: number;
    unlocked: { code: string; title: string; xpReward: number; icon: string }[];
  };
  wpm: number;
  idealAnswer: string | null;
  correctSentence: string | null;
  ai: { strengths: string[]; improvements: string[]; idealAnswer?: string } | null;
}

export function usePracticeSession(module: ModuleId) {
  const [prompt, setPrompt] = useState<ClientPrompt | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchNext = useCallback(
    async (difficulty?: Difficulty) => {
      setLoading(true);
      setError(null);
      setResult(null);
      try {
        const params = new URLSearchParams({ module });
        if (difficulty) params.set("difficulty", difficulty);
        const res = await fetch(`/api/practice/next?${params}`, { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Could not load a prompt.");
          setPrompt(null);
          return null;
        }
        setPrompt(data.prompt as ClientPrompt);
        return data.prompt as ClientPrompt;
      } catch {
        setError("Network error while loading content.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [module],
  );

  const submit = useCallback(
    async (payload: SubmitPayload) => {
      setSubmitting(true);
      setError(null);
      const body = { module, promptId: prompt?.id, difficulty: prompt?.difficulty, ...payload };
      try {
        const res = await fetch("/api/practice/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Could not score your attempt.");
          return null;
        }
        setResult(data as PracticeResult);
        return data as PracticeResult;
      } catch {
        // Offline: queue the attempt so it syncs (XP/history) when back online.
        enqueueAttempt(body);
        setError("You're offline — this attempt was saved and will sync automatically when you reconnect.");
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    [module, prompt],
  );

  const reset = useCallback(() => setResult(null), []);

  return { prompt, loading, submitting, result, error, fetchNext, submit, reset };
}
