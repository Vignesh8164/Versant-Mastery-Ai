"use client";

import { useCallback, useEffect, useState } from "react";
import { Volume2, Check, X, RotateCcw, GraduationCap, Loader2, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useTextToSpeech } from "@/hooks/use-text-to-speech";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface Word {
  id: string;
  word: string;
  meaning: string;
  partOfSpeech: string;
  synonyms: string[];
  antonyms: string[];
  exampleSentence: string;
  difficulty: string;
  status: string;
}

export default function VocabularyPage() {
  const [words, setWords] = useState<Word[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState({ reviewed: 0, known: 0 });
  const tts = useTextToSpeech();
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    setIndex(0);
    setFlipped(false);
    setStats({ reviewed: 0, known: 0 });
    try {
      const res = await fetch("/api/vocabulary/daily?limit=12", { cache: "no-store" });
      const data = await res.json();
      setWords(data.words ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const current = words[index];
  const done = !loading && words.length > 0 && index >= words.length;

  const review = async (correct: boolean) => {
    if (!current || saving) return;
    setSaving(true);
    try {
      const res = await fetch("/api/vocabulary/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wordId: current.id, correct }),
      });
      const data = await res.json();
      data?.unlocked?.forEach((u: { title: string; xpReward: number }) =>
        toast({ title: `🏆 ${u.title}`, description: `+${u.xpReward} XP` }),
      );
      setStats((s) => ({ reviewed: s.reviewed + 1, known: s.known + (correct ? 1 : 0) }));
      setFlipped(false);
      setIndex((i) => i + 1);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <GraduationCap className="h-6 w-6 text-cyan-500" /> Vocabulary Trainer
          </h1>
          <p className="text-muted-foreground">Daily flashcards with meanings, synonyms & usage.</p>
        </div>
      </div>

      {loading ? (
        <Card>
          <CardContent className="flex h-64 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : done || words.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
            <PartyPopper className="h-12 w-12 text-primary" />
            <h2 className="text-xl font-semibold">
              {words.length === 0 ? "No words due right now" : "Session complete!"}
            </h2>
            {words.length > 0 && (
              <p className="text-muted-foreground">
                You reviewed {stats.reviewed} words and knew {stats.known} of them.
              </p>
            )}
            <Button onClick={load}>
              <RotateCcw className="h-4 w-4" /> Start a new session
            </Button>
          </CardContent>
        </Card>
      ) : current ? (
        <>
          <div className="space-y-1">
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>
                Card {index + 1} of {words.length}
              </span>
              <span>Known: {stats.known}</span>
            </div>
            <Progress value={(index / words.length) * 100} />
          </div>

          <Card
            className="min-h-[280px] cursor-pointer select-none transition-shadow hover:shadow-md"
            onClick={() => setFlipped((f) => !f)}
          >
            <CardContent className="flex min-h-[280px] flex-col items-center justify-center gap-4 p-8 text-center">
              {!flipped ? (
                <>
                  <Badge variant="secondary" className="capitalize">
                    {current.partOfSpeech} · {current.difficulty}
                  </Badge>
                  <h2 className="text-4xl font-bold">{current.word}</h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      tts.speak(current.word);
                    }}
                  >
                    <Volume2 className="h-4 w-4" /> Pronounce
                  </Button>
                  <p className="text-sm text-muted-foreground">Tap to reveal meaning</p>
                </>
              ) : (
                <div className="space-y-3 text-left">
                  <h2 className="text-center text-2xl font-bold">{current.word}</h2>
                  <p className="text-lg">{current.meaning}</p>
                  {current.synonyms.length > 0 && (
                    <p className="text-sm">
                      <span className="font-semibold text-success">Synonyms:</span> {current.synonyms.join(", ")}
                    </p>
                  )}
                  {current.antonyms.length > 0 && (
                    <p className="text-sm">
                      <span className="font-semibold text-destructive">Antonyms:</span> {current.antonyms.join(", ")}
                    </p>
                  )}
                  <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-3 text-sm italic">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 shrink-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        tts.speak(current.exampleSentence);
                      }}
                    >
                      <Volume2 className="h-4 w-4" />
                    </Button>
                    “{current.exampleSentence}”
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => review(false)} disabled={saving}>
              <X className="h-4 w-4 text-destructive" /> Need practice
            </Button>
            <Button variant="success" className="flex-1" onClick={() => review(true)} disabled={saving}>
              <Check className="h-4 w-4" /> I knew it
            </Button>
          </div>
        </>
      ) : null}
    </div>
  );
}
