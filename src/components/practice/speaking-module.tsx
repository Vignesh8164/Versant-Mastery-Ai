"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Volume2, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { DifficultySelect } from "@/components/practice/difficulty-select";
import { RecordPanel, type RecordResult } from "@/components/practice/record-panel";
import { ResultPanel } from "@/components/practice/result-panel";
import { usePracticeSession, type SubmitPayload } from "@/hooks/use-practice";
import { useTextToSpeech } from "@/hooks/use-text-to-speech";
import { useSettingsStore } from "@/stores/settings-store";
import { DIFFICULTY_META, type Difficulty, type ModuleId } from "@/lib/constants";
import type { ClientPrompt } from "@/lib/content/repository";

interface SpeakingModuleProps {
  module: ModuleId;
  title: string;
  description: string;
  showDifficulty?: boolean;
  maxSeconds?: number;
  /** Speak the prompt text aloud automatically (Repeat, Short Answer). */
  speakPrompt?: boolean;
  /** Text to speak — derived from the prompt. */
  getSpeakText?: (p: ClientPrompt) => string | undefined;
  allowEdit?: boolean;
  useAi?: boolean;
  renderPrompt: (p: ClientPrompt) => React.ReactNode;
  buildPayload?: (p: ClientPrompt, res: RecordResult) => SubmitPayload;
  tip?: string;
}

export function SpeakingModule(props: SpeakingModuleProps) {
  const {
    module,
    title,
    description,
    showDifficulty = true,
    maxSeconds,
    speakPrompt,
    getSpeakText,
    allowEdit = true,
    useAi,
    renderPrompt,
    buildPayload,
    tip,
  } = props;

  const { prompt, loading, submitting, result, error, fetchNext, submit } = usePracticeSession(module);
  const tts = useTextToSpeech();
  const { autoPlayPrompts, ttsRate, ttsVoiceURI, ollamaModel } = useSettingsStore();
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");

  const speak = useCallback(
    (p: ClientPrompt) => {
      const text = getSpeakText?.(p);
      if (text) tts.speak(text, { rate: ttsRate, voiceURI: ttsVoiceURI });
    },
    [getSpeakText, tts, ttsRate, ttsVoiceURI],
  );

  const loadNext = useCallback(
    async (d?: Difficulty | "all") => {
      const diff = (d ?? difficulty) === "all" ? undefined : ((d ?? difficulty) as Difficulty);
      const p = await fetchNext(diff);
      if (p && speakPrompt && autoPlayPrompts) {
        // small delay so audio isn't cut off by render
        setTimeout(() => speak(p), 350);
      }
    },
    [difficulty, fetchNext, speakPrompt, autoPlayPrompts, speak],
  );

  // initial load
  useEffect(() => {
    loadNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onDifficulty(d: Difficulty | "all") {
    setDifficulty(d);
    loadNext(d);
  }

  const handleComplete = useCallback(
    (res: RecordResult) => {
      if (!prompt) return;
      const payload: SubmitPayload = buildPayload
        ? buildPayload(prompt, res)
        : { transcript: res.transcript, segments: res.segments, durationSec: res.durationSec, useAi, model: ollamaModel };
      submit(payload);
    },
    [prompt, buildPayload, submit, useAi, ollamaModel],
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{title}</h1>
          <p className="text-muted-foreground">{description}</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => loadNext()} disabled={loading || submitting}>
          <RefreshCw className="h-4 w-4" /> New prompt
        </Button>
      </div>

      {showDifficulty && <DifficultySelect value={difficulty} onChange={onDifficulty} disabled={loading || submitting} />}

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between gap-3">
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={() => loadNext()}>
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {loading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-20 w-full" />
          </CardContent>
        </Card>
      ) : result ? (
        <ResultPanel result={result} onNext={() => loadNext()} />
      ) : prompt ? (
        <div className="space-y-5">
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">Your prompt</CardTitle>
                {prompt.difficulty && (
                  <CardDescription>
                    <Badge variant="secondary" className={DIFFICULTY_META[prompt.difficulty as Difficulty]?.color}>
                      {prompt.difficulty}
                    </Badge>
                  </CardDescription>
                )}
              </div>
              {speakPrompt && getSpeakText?.(prompt) && (
                <Button variant="outline" size="sm" onClick={() => speak(prompt)} disabled={tts.speaking}>
                  <Volume2 className="h-4 w-4" /> {tts.speaking ? "Playing…" : "Play"}
                </Button>
              )}
            </CardHeader>
            <CardContent>{renderPrompt(prompt)}</CardContent>
          </Card>

          {tip && <p className="text-center text-sm text-muted-foreground">{tip}</p>}

          {submitting ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border bg-card p-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Scoring your response…
            </div>
          ) : (
            <RecordPanel onComplete={handleComplete} maxSeconds={maxSeconds} allowEdit={allowEdit} submitting={submitting} />
          )}
        </div>
      ) : null}
    </div>
  );
}
