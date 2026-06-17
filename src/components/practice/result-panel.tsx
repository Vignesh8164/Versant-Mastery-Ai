"use client";

import { useEffect } from "react";
import { Lightbulb, TrendingUp, Trophy, Zap, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreGauge } from "@/components/score-gauge";
import { WordHighlights } from "@/components/practice/word-highlights";
import { useToast } from "@/hooks/use-toast";
import { round } from "@/lib/utils";
import type { PracticeResult } from "@/hooks/use-practice";

const SUBSCORES: { key: keyof PracticeResult["breakdown"]; label: string }[] = [
  { key: "accuracy", label: "Accuracy" },
  { key: "pronunciation", label: "Pronunciation" },
  { key: "fluency", label: "Fluency" },
  { key: "vocabulary", label: "Vocabulary" },
  { key: "grammar", label: "Grammar" },
  { key: "completeness", label: "Completeness" },
];

export function ResultPanel({ result, onNext }: { result: PracticeResult; onNext: () => void }) {
  const { toast } = useToast();
  const { breakdown, rewards, ai, idealAnswer } = result;

  useEffect(() => {
    if (rewards?.leveledUp) {
      toast({ title: `🎉 Level ${rewards.level}!`, description: "You leveled up. Keep going!" });
    }
    rewards?.unlocked?.forEach((u) => {
      toast({ title: `🏆 Achievement unlocked: ${u.title}`, description: `+${u.xpReward} XP` });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-5">
      <Card className="animate-fade-in overflow-hidden">
        <div className="flex flex-col items-center gap-6 p-6 sm:flex-row sm:items-start">
          <ScoreGauge value={breakdown.overall} label="Overall" />
          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-semibold">Your results</h3>
              <Badge variant="success" className="gap-1">
                <Zap className="h-3 w-3" /> +{rewards?.xpEarned ?? 0} XP
              </Badge>
              {rewards?.currentStreak ? (
                <Badge variant="warning" className="gap-1">
                  🔥 {rewards.currentStreak} day streak
                </Badge>
              ) : null}
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {SUBSCORES.map(({ key, label }) => {
                const v = breakdown[key];
                if (typeof v !== "number") return null;
                return (
                  <div key={key} className="rounded-lg border bg-muted/40 p-3">
                    <div className="text-xs text-muted-foreground">{label}</div>
                    <div className="text-xl font-bold">{round(v)}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {breakdown.words && breakdown.words.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Word-by-word feedback</CardTitle>
          </CardHeader>
          <CardContent>
            <WordHighlights words={breakdown.words} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4 text-primary" /> Feedback
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {breakdown.feedback.map((f, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {ai && (ai.strengths.length > 0 || ai.improvements.length > 0) && (
        <Card className="border-primary/30 bg-accent/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" /> AI coach feedback
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1 text-sm font-semibold text-success">Strengths</p>
              <ul className="space-y-1 text-sm">
                {ai.strengths.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1 text-sm font-semibold text-warning">To improve</p>
              <ul className="space-y-1 text-sm">
                {ai.improvements.map((s, i) => (
                  <li key={i}>• {s}</li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      )}

      {idealAnswer && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Lightbulb className="h-4 w-4 text-amber-500" /> Model answer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm leading-relaxed text-muted-foreground">{idealAnswer}</p>
          </CardContent>
        </Card>
      )}

      <div className="flex justify-end gap-2">
        <Button onClick={onNext} size="lg">
          Next <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
