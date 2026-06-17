"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, AlertTriangle, Loader2, RotateCcw, Check, GripVertical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { DifficultySelect } from "@/components/practice/difficulty-select";
import { RecordPanel, type RecordResult } from "@/components/practice/record-panel";
import { ResultPanel } from "@/components/practice/result-panel";
import { usePracticeSession } from "@/hooks/use-practice";
import { cn } from "@/lib/utils";
import { DIFFICULTY_META, type Difficulty } from "@/lib/constants";

interface Token {
  id: number;
  word: string;
}

export function SentenceBuildModule() {
  const { prompt, loading, submitting, result, error, fetchNext, submit } = usePracticeSession("sentence_build");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [bank, setBank] = useState<Token[]>([]);
  const [answer, setAnswer] = useState<Token[]>([]);
  const [typed, setTyped] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const setup = useCallback((scrambled: string[] | undefined) => {
    const toks = (scrambled ?? []).map((word, id) => ({ id, word }));
    setBank(toks);
    setAnswer([]);
    setTyped("");
  }, []);

  const loadNext = useCallback(
    async (d?: Difficulty | "all") => {
      const diff = (d ?? difficulty) === "all" ? undefined : ((d ?? difficulty) as Difficulty);
      const p = await fetchNext(diff);
      setup(p?.scrambled);
    },
    [difficulty, fetchNext, setup],
  );

  useEffect(() => {
    loadNext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onDifficulty(d: Difficulty | "all") {
    setDifficulty(d);
    loadNext(d);
  }

  const addToAnswer = (t: Token) => {
    setBank((b) => b.filter((x) => x.id !== t.id));
    setAnswer((a) => [...a, t]);
  };
  const removeFromAnswer = (t: Token) => {
    setAnswer((a) => a.filter((x) => x.id !== t.id));
    setBank((b) => [...b, t]);
  };
  const resetTokens = () => prompt && setup(prompt.scrambled);

  const reorder = (from: number, to: number) => {
    setAnswer((a) => {
      const copy = [...a];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  };

  const submitOrder = () => {
    const words = answer.map((t) => t.word);
    submit({ submittedOrder: words, transcript: words.join(" ") });
  };
  const submitTyped = () => {
    if (!typed.trim()) return;
    submit({ transcript: typed.trim(), submittedOrder: typed.trim().split(/\s+/) });
  };
  const submitVoice = (res: RecordResult) => {
    submit({ transcript: res.transcript, durationSec: res.durationSec, segments: res.segments });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Sentence Builds</h1>
          <p className="text-muted-foreground">Put the words in the correct order to form a grammatical sentence.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => loadNext()} disabled={loading || submitting}>
          <RefreshCw className="h-4 w-4" /> New sentence
        </Button>
      </div>

      <DifficultySelect value={difficulty} onChange={onDifficulty} disabled={loading || submitting} />

      {error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading ? (
        <Card>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-12 w-full" />
          </CardContent>
        </Card>
      ) : result ? (
        <ResultPanel result={result} onNext={() => loadNext()} />
      ) : prompt ? (
        <Tabs defaultValue="drag">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="drag">Drag &amp; Drop</TabsTrigger>
            <TabsTrigger value="voice">Voice</TabsTrigger>
            <TabsTrigger value="type">Type</TabsTrigger>
          </TabsList>

          {/* Drag & drop / click-to-place */}
          <TabsContent value="drag" className="space-y-4">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="text-base">Build the sentence</CardTitle>
                {prompt.difficulty && (
                  <Badge variant="secondary" className={DIFFICULTY_META[prompt.difficulty as Difficulty]?.color}>
                    {prompt.difficulty}
                  </Badge>
                )}
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Answer area */}
                <div className="min-h-[64px] rounded-lg border-2 border-dashed bg-muted/30 p-3">
                  {answer.length === 0 ? (
                    <p className="py-3 text-center text-sm text-muted-foreground">
                      Tap words below (or drag to reorder here) to build your sentence.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {answer.map((t, i) => (
                        <button
                          key={t.id}
                          draggable
                          onDragStart={() => setDragIndex(i)}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragIndex !== null && dragIndex !== i) reorder(dragIndex, i);
                            setDragIndex(null);
                          }}
                          onClick={() => removeFromAnswer(t)}
                          className="inline-flex items-center gap-1 rounded-lg border bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground shadow-sm"
                        >
                          <GripVertical className="h-3 w-3 opacity-60" />
                          {t.word}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Word bank */}
                <div className="flex flex-wrap gap-2">
                  {bank.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => addToAnswer(t)}
                      className="rounded-lg border bg-card px-3 py-1.5 text-sm font-medium shadow-sm transition-colors hover:bg-accent"
                    >
                      {t.word}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <Button variant="outline" onClick={resetTokens} disabled={submitting} className="flex-1">
                    <RotateCcw className="h-4 w-4" /> Reset
                  </Button>
                  <Button onClick={submitOrder} disabled={submitting || answer.length === 0} className="flex-1">
                    {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Check answer
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Voice */}
          <TabsContent value="voice" className="space-y-4">
            <Card>
              <CardContent className="p-4">
                <p className="mb-3 text-sm text-muted-foreground">
                  Words: <span className="font-medium text-foreground">{(prompt.scrambled ?? []).join(" · ")}</span>
                </p>
                <p className="mb-3 text-sm">Say the full, correct sentence aloud.</p>
                {submitting ? (
                  <div className="flex items-center justify-center gap-2 p-6 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin" /> Scoring…
                  </div>
                ) : (
                  <RecordPanel onComplete={submitVoice} submitting={submitting} ctaLabel="Check answer" />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Type */}
          <TabsContent value="type" className="space-y-4">
            <Card>
              <CardContent className="space-y-3 p-4">
                <p className="text-sm text-muted-foreground">
                  Words: <span className="font-medium text-foreground">{(prompt.scrambled ?? []).join(" · ")}</span>
                </p>
                <Input
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder="Type the correct sentence…"
                  onKeyDown={(e) => e.key === "Enter" && submitTyped()}
                />
                <Button onClick={submitTyped} disabled={submitting || !typed.trim()} className="w-full">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} Check answer
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}
