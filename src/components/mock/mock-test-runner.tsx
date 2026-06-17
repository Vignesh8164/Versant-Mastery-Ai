"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardList, Play, Loader2, SkipForward, Volume2, Clock, Trophy, ArrowRight, Headphones } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { ScoreGauge } from "@/components/score-gauge";
import { RecordPanel, type RecordResult } from "@/components/practice/record-panel";
import { useTextToSpeech } from "@/hooks/use-text-to-speech";
import { useSettingsStore } from "@/stores/settings-store";
import { MOCK_TEST_BLUEPRINT, MODULE_META, type ModuleId } from "@/lib/constants";
import { formatDuration, wordCount } from "@/lib/utils";
import type { ClientPrompt } from "@/lib/content/repository";

interface Section {
  part: string;
  module: ModuleId;
  label: string;
  perItemSeconds: number;
  prompts: ClientPrompt[];
}
interface FlatItem extends Section {
  prompt: ClientPrompt;
  sectionIndex: number;
  itemInSection: number;
  sectionTotal: number;
}
interface ResponseRecord {
  part: string;
  module: ModuleId;
  promptId?: string;
  transcript: string;
  durationSec: number;
  responseTimeSec?: number;
  submittedOrder?: string[];
}
interface MockResult {
  overall: number;
  sectionScores: Record<string, number>;
  improvement: { module: string; score: number; note: string }[];
  xpEarned: number;
}

type Phase = "intro" | "running" | "scoring" | "result";

export function MockTestRunner() {
  const [phase, setPhase] = useState<Phase>("intro");
  const [mockId, setMockId] = useState<string | null>(null);
  const [items, setItems] = useState<FlatItem[]>([]);
  const [index, setIndex] = useState(0);
  const [responses, setResponses] = useState<ResponseRecord[]>([]);
  const [typed, setTyped] = useState("");
  const [starting, setStarting] = useState(false);
  const [result, setResult] = useState<MockResult | null>(null);
  const tts = useTextToSpeech();
  const { autoPlayPrompts, ttsRate, ttsVoiceURI } = useSettingsStore();

  const current = items[index];

  const start = async () => {
    setStarting(true);
    try {
      const res = await fetch("/api/mock/start", { method: "POST" });
      const data = await res.json();
      if (!res.ok) return;
      const sections: Section[] = data.sections;
      const flat: FlatItem[] = [];
      sections.forEach((s, si) => {
        s.prompts.forEach((prompt, pi) => {
          flat.push({ ...s, prompt, sectionIndex: si, itemInSection: pi, sectionTotal: s.prompts.length });
        });
      });
      setMockId(data.mockTestId);
      setItems(flat);
      setIndex(0);
      setResponses([]);
      setPhase("running");
    } finally {
      setStarting(false);
    }
  };

  const submitAll = useCallback(
    async (all: ResponseRecord[]) => {
      if (!mockId) return;
      setPhase("scoring");
      try {
        const res = await fetch("/api/mock/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mockTestId: mockId, responses: all }),
        });
        const data = await res.json();
        setResult(data);
        setPhase("result");
      } catch {
        setPhase("result");
      }
    },
    [mockId],
  );

  const advance = useCallback(
    (record: ResponseRecord) => {
      const all = [...responses, record];
      setResponses(all);
      setTyped("");
      if (index + 1 >= items.length) {
        submitAll(all);
      } else {
        setIndex((i) => i + 1);
      }
    },
    [responses, index, items.length, submitAll],
  );

  // Auto-speak listening prompts on each item.
  useEffect(() => {
    if (phase !== "running" || !current) return;
    if (!autoPlayPrompts) return;
    const speakText = current.module === "repeat" ? current.prompt.text : current.module === "short_answer" ? current.prompt.question : undefined;
    if (speakText) setTimeout(() => tts.speak(speakText, { rate: ttsRate, voiceURI: ttsVoiceURI }), 300);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase]);

  const onRecord = (res: RecordResult) => {
    advance({
      part: current.part,
      module: current.module,
      promptId: current.prompt.id,
      transcript: res.transcript,
      durationSec: res.durationSec,
      responseTimeSec: res.durationSec,
    });
  };

  const onTyped = () => {
    advance({
      part: current.part,
      module: current.module,
      promptId: current.prompt.id,
      transcript: typed.trim(),
      durationSec: 0,
      submittedOrder: typed.trim() ? typed.trim().split(/\s+/) : [],
    });
  };

  const skip = () => {
    advance({ part: current.part, module: current.module, promptId: current.prompt.id, transcript: "", durationSec: 0 });
  };

  const totalQuestions = useMemo(() => MOCK_TEST_BLUEPRINT.reduce((a, s) => a + s.count, 0), []);

  // ─────────────────────────── Render ────────────────────────────
  if (phase === "intro") {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <ClipboardList className="h-6 w-6 text-primary" /> Full Mock Versant Test
          </h1>
          <p className="text-muted-foreground">A complete, timed simulation across all six parts.</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Test structure · {totalQuestions} questions</CardTitle>
            <CardDescription>Each part mirrors the real Versant assessment.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {MOCK_TEST_BLUEPRINT.map((s) => (
              <div key={s.part} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <span className="font-medium">
                  Part {s.part}: {s.label}
                </span>
                <span className="text-muted-foreground">
                  {s.count} questions · ~{s.perItemSeconds}s each
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Button size="xl" onClick={start} disabled={starting} className="w-full">
          {starting ? <Loader2 className="h-5 w-5 animate-spin" /> : <Play className="h-5 w-5" />} Start mock test
        </Button>
      </div>
    );
  }

  if (phase === "scoring") {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <h2 className="text-xl font-semibold">Scoring your test…</h2>
        <p className="text-muted-foreground">Analyzing all {responses.length} responses.</p>
      </div>
    );
  }

  if (phase === "result" && result) {
    return (
      <div className="mx-auto max-w-3xl space-y-6">
        <Card className="animate-fade-in">
          <CardContent className="flex flex-col items-center gap-6 p-8 text-center sm:flex-row sm:text-left">
            <ScoreGauge value={result.overall} size={160} label="Overall" />
            <div className="flex-1 space-y-2">
              <h1 className="flex items-center justify-center gap-2 text-2xl font-bold sm:justify-start">
                <Trophy className="h-6 w-6 text-amber-500" /> Mock test complete!
              </h1>
              <p className="text-muted-foreground">You earned +{result.xpEarned} XP. Here's your breakdown by section.</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Section scores</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {MOCK_TEST_BLUEPRINT.map((s) => {
              const score = result.sectionScores[s.module] ?? 0;
              return (
                <div key={s.part}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>
                      Part {s.part}: {s.label}
                    </span>
                    <span className="font-medium">{score}</span>
                  </div>
                  <Progress value={score} />
                </div>
              );
            })}
          </CardContent>
        </Card>

        {result.improvement.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Where to focus next</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {result.improvement.map((imp) => (
                <div key={imp.module} className="flex items-center gap-2 text-sm">
                  <Badge variant="warning" className="capitalize">
                    {imp.module.replace("_", " ")}
                  </Badge>
                  <span className="text-muted-foreground">{imp.note}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        <div className="flex justify-end gap-2">
          <Button variant="outline" asChild>
            <Link href="/analytics">View analytics</Link>
          </Button>
          <Button onClick={() => { setPhase("intro"); setResult(null); }}>
            Take another <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  // running
  if (!current) return null;
  const overallProgress = (index / items.length) * 100;
  const isSpeaking = current.module !== "sentence_build";

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm">
          <Badge variant="secondary">
            Part {current.part}: {current.label}
          </Badge>
          <span className="text-muted-foreground">
            Question {index + 1} / {items.length}
          </span>
        </div>
        <Progress value={overallProgress} />
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" /> Suggested time: {formatDuration(current.perItemSeconds)} ·{" "}
          {current.module === "story" ? "Speak naturally about the scene" : current.module === "repeat" ? "Listen, then repeat" : ""}
        </p>
      </div>

      <Card key={index}>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">{MODULE_META[current.module].short}</CardTitle>
          {(current.module === "repeat" || current.module === "short_answer") && (
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                tts.speak(current.module === "repeat" ? current.prompt.text ?? "" : current.prompt.question ?? "", {
                  rate: ttsRate,
                  voiceURI: ttsVoiceURI,
                })
              }
            >
              <Volume2 className="h-4 w-4" /> Play
            </Button>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Prompt rendering per module */}
          {current.module === "reading" && (
            <div className="space-y-2">
              {current.prompt.title && <h3 className="font-semibold">{current.prompt.title}</h3>}
              <p className="text-lg leading-relaxed">{current.prompt.text}</p>
            </div>
          )}
          {current.module === "repeat" && (
            <div className="flex flex-col items-center gap-2 py-2 text-center">
              <Headphones className="h-8 w-8 text-primary" />
              <p className="text-sm text-muted-foreground">Listen to the sentence and repeat it exactly.</p>
            </div>
          )}
          {current.module === "short_answer" && <p className="py-2 text-center text-xl font-semibold">{current.prompt.question}</p>}
          {current.module === "story" && (
            <div className="rounded-lg bg-gradient-to-br from-indigo-500/15 to-pink-500/15 p-6 text-center">
              <h3 className="font-semibold">{current.prompt.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{current.prompt.imagePrompt}</p>
            </div>
          )}
          {current.module === "open_question" && <p className="py-2 text-lg font-semibold">{current.prompt.question}</p>}
          {current.module === "sentence_build" && (
            <p className="text-center text-base">
              Arrange / say: <span className="font-medium">{(current.prompt.scrambled ?? []).join(" · ")}</span>
            </p>
          )}

          <Separator />

          {/* Response input */}
          {isSpeaking ? (
            <RecordPanel onComplete={onRecord} maxSeconds={current.perItemSeconds + 30} allowEdit={false} ctaLabel="Save & next" />
          ) : (
            <div className="space-y-3">
              <Input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Type the correct sentence…" onKeyDown={(e) => e.key === "Enter" && onTyped()} />
              <Button onClick={onTyped} disabled={!typed.trim()} className="w-full">
                Save &amp; next <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          )}

          <button onClick={skip} className="mx-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
            <SkipForward className="h-3 w-3" /> Skip this question
          </button>
        </CardContent>
      </Card>
    </div>
  );
}
