"use client";

import { useCallback, useEffect, useState } from "react";
import { Waves, Gauge, Timer, Pause, MessageSquareWarning, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreGauge } from "@/components/score-gauge";
import { MiniTrend } from "@/components/charts/lazy-charts";
import { RecordPanel, type RecordResult } from "@/components/practice/record-panel";
import type { FluencyMetrics } from "@/types";

interface AnalyzeResult {
  metrics: FluencyMetrics;
  fluencyScore: number;
  feedback: string[];
  fillers: { word: string; count: number }[];
  fillerCount: number;
  suggestions: string[];
}

export default function FluencyPage() {
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [trend, setTrend] = useState<{ date: string; overall: number }[]>([]);

  const loadTrend = useCallback(async () => {
    const res = await fetch("/api/analytics/trends?days=14", { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setTrend((data.skillTrends ?? []).map((s: { date: string; fluency: number }) => ({ date: s.date.slice(5), overall: s.fluency })));
    }
  }, []);

  useEffect(() => {
    loadTrend();
  }, [loadTrend]);

  const analyze = async (res: RecordResult) => {
    setAnalyzing(true);
    setResult(null);
    try {
      const r = await fetch("/api/fluency/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript: res.transcript, durationSec: res.durationSec, segments: res.segments }),
      });
      const data = await r.json();
      setResult(data);
    } finally {
      setAnalyzing(false);
    }
  };

  const m = result?.metrics;
  const metricCards = m
    ? [
        { label: "Words / min", value: m.wpm, icon: Gauge },
        { label: "Consistency", value: `${m.consistency}`, icon: Waves },
        { label: "Long pauses", value: m.longPauses, icon: Pause },
        { label: "Filler words", value: result!.fillerCount, icon: MessageSquareWarning },
      ]
    : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Waves className="h-6 w-6 text-sky-500" /> Fluency Coach
        </h1>
        <p className="text-muted-foreground">
          Speak freely for 30–60 seconds on any topic. We'll analyze your pace, pauses and filler words.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Free speaking</CardTitle>
          <CardDescription>
            Try: “Describe your typical weekend” or “Talk about a goal you have.”
          </CardDescription>
        </CardHeader>
        <CardContent>
          {analyzing ? (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin" /> Analyzing your speech…
            </div>
          ) : (
            <RecordPanel onComplete={analyze} maxSeconds={90} ctaLabel="Analyze" />
          )}
        </CardContent>
      </Card>

      {result && m && (
        <Card className="animate-fade-in">
          <CardContent className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-start">
            <ScoreGauge value={result.fluencyScore} label="Fluency" />
            <div className="flex-1 space-y-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {metricCards.map((c) => (
                  <div key={c.label} className="rounded-lg border bg-muted/40 p-3 text-center">
                    <c.icon className="mx-auto mb-1 h-4 w-4 text-muted-foreground" />
                    <div className="text-xl font-bold">{c.value}</div>
                    <div className="text-xs text-muted-foreground">{c.label}</div>
                  </div>
                ))}
              </div>
              {result.fillers.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="text-muted-foreground">Fillers detected:</span>
                  {result.fillers.map((f) => (
                    <Badge key={f.word} variant="warning">
                      {f.word} ×{f.count}
                    </Badge>
                  ))}
                </div>
              )}
              <ul className="space-y-1 text-sm">
                {[...result.feedback, ...result.suggestions].slice(0, 4).map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Timer className="h-4 w-4 text-primary" /> Your fluency over time
          </CardTitle>
          <CardDescription>Fluency score from your recent practice sessions.</CardDescription>
        </CardHeader>
        <CardContent>
          <MiniTrend data={trend} />
        </CardContent>
      </Card>
    </div>
  );
}
