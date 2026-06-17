"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCw, Clock, BookOpenText, AlertTriangle, Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { RecordPanel, type RecordResult } from "@/components/practice/record-panel";
import { ResultPanel } from "@/components/practice/result-panel";
import { usePracticeSession } from "@/hooks/use-practice";
import { useSettingsStore } from "@/stores/settings-store";

const PREP_SECONDS = 30;
const SPEAK_SECONDS = 60;

const SCENE_EMOJI: { match: RegExp; emoji: string }[] = [
  { match: /station|train/i, emoji: "🚉" },
  { match: /park|sunrise|garden/i, emoji: "🌳" },
  { match: /market/i, emoji: "🛍️" },
  { match: /rain|street/i, emoji: "🌧️" },
  { match: /beach/i, emoji: "🏖️" },
  { match: /coffee|cafe/i, emoji: "☕" },
  { match: /school|playground|class/i, emoji: "🏫" },
  { match: /mountain|trail/i, emoji: "⛰️" },
  { match: /library/i, emoji: "📚" },
  { match: /airport|terminal/i, emoji: "✈️" },
  { match: /river/i, emoji: "🏞️" },
];

function emojiFor(text: string): string {
  return SCENE_EMOJI.find((s) => s.match.test(text))?.emoji ?? "🖼️";
}

export function StoryModule() {
  const { prompt, loading, submitting, result, error, fetchNext, submit } = usePracticeSession("story");
  const { ollamaModel } = useSettingsStore();
  const [phase, setPhase] = useState<"prep" | "ready" | "result">("prep");
  const [prepLeft, setPrepLeft] = useState(PREP_SECONDS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }, []);

  const startPrep = useCallback(() => {
    clearTimer();
    setPhase("prep");
    setPrepLeft(PREP_SECONDS);
    timerRef.current = setInterval(() => {
      setPrepLeft((s) => {
        if (s <= 1) {
          clearTimer();
          setPhase("ready");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }, [clearTimer]);

  const loadNext = useCallback(async () => {
    clearTimer();
    const p = await fetchNext();
    if (p) startPrep();
  }, [fetchNext, startPrep, clearTimer]);

  useEffect(() => {
    loadNext();
    return () => clearTimer();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleComplete = useCallback(
    (res: RecordResult) => {
      submit({ transcript: res.transcript, segments: res.segments, durationSec: res.durationSec, useAi: true, model: ollamaModel });
      setPhase("result");
    },
    [submit, ollamaModel],
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Story Retelling</h1>
          <p className="text-muted-foreground">
            Study the scene for {PREP_SECONDS}s, then retell the story in your own words for up to {SPEAK_SECONDS}s.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={loadNext} disabled={loading || submitting}>
          <RefreshCw className="h-4 w-4" /> New scene
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-5 w-2/3" />
          </CardContent>
        </Card>
      ) : result || (submitting && phase === "result") ? (
        submitting ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border bg-card p-10 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" /> Evaluating your story…
          </div>
        ) : result ? (
          <ResultPanel result={result} onNext={loadNext} />
        ) : null
      ) : prompt ? (
        <div className="space-y-5">
          {/* Scene */}
          <Card className="overflow-hidden">
            <div className="flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-pink-500/15 p-10 text-center">
              <span className="text-6xl">{emojiFor(`${prompt.title} ${prompt.imagePrompt}`)}</span>
              <h3 className="text-xl font-semibold">{prompt.title}</h3>
              <p className="max-w-xl text-muted-foreground">{prompt.imagePrompt}</p>
            </div>
            {prompt.keyPoints && prompt.keyPoints.length > 0 && (
              <CardContent className="pt-4">
                <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                  <BookOpenText className="h-4 w-4 text-primary" /> Things to include
                </p>
                <ul className="grid gap-1 text-sm text-muted-foreground sm:grid-cols-2">
                  {prompt.keyPoints.map((k, i) => (
                    <li key={i}>• {k}</li>
                  ))}
                </ul>
              </CardContent>
            )}
          </Card>

          {/* Prep timer or record */}
          {phase === "prep" ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Clock className="h-4 w-4 text-primary" /> Preparation time
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="text-center font-mono text-3xl font-bold">{prepLeft}s</div>
                <Progress value={((PREP_SECONDS - prepLeft) / PREP_SECONDS) * 100} />
                <Button className="w-full" onClick={() => { clearTimer(); setPhase("ready"); }}>
                  <Sparkles className="h-4 w-4" /> I'm ready — start speaking
                </Button>
              </CardContent>
            </Card>
          ) : submitting ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border bg-card p-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Evaluating your story…
            </div>
          ) : (
            <RecordPanel onComplete={handleComplete} maxSeconds={SPEAK_SECONDS} submitting={submitting} ctaLabel="Submit story" />
          )}
        </div>
      ) : null}
    </div>
  );
}
