"use client";

import { useEffect, useState } from "react";
import {
  Trophy,
  Footprints,
  Rocket,
  Medal,
  Award,
  Flame,
  Waves,
  Mic,
  BookMarked,
  ClipboardCheck,
  Star,
  Crown,
  Lock,
  Zap,
  type LucideProps,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

const ICONS: Record<string, React.ComponentType<LucideProps>> = {
  Footprints, Rocket, Medal, Award, Flame, Waves, Mic, BookMarked, ClipboardCheck, Trophy, Star, Crown,
};

interface Achievement {
  code: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  xpReward: number;
  threshold: number;
  unlocked: boolean;
  progress: number;
}

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [unlockedCount, setUnlockedCount] = useState(0);
  const [level, setLevel] = useState<{ level: number; xp: number; xpIntoLevel: number; xpForNext: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [a, s] = await Promise.all([
          fetch("/api/achievements", { cache: "no-store" }).then((r) => r.json()),
          fetch("/api/analytics/summary", { cache: "no-store" }).then((r) => r.json()),
        ]);
        setAchievements(a.achievements ?? []);
        setUnlockedCount(a.unlockedCount ?? 0);
        setLevel({ level: s.level, xp: s.xp, xpIntoLevel: s.xpIntoLevel, xpForNext: s.xpForNext });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Trophy className="h-6 w-6 text-amber-500" /> Achievements
        </h1>
        <p className="text-muted-foreground">Earn XP, level up and unlock badges as you practice.</p>
      </div>

      {/* Level header */}
      {level && (
        <Card className="overflow-hidden">
          <CardContent className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-2xl font-bold text-white">
              {level.level}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-semibold">Level {level.level}</span>
                <Badge variant="secondary" className="gap-1">
                  <Zap className="h-3 w-3" /> {level.xp.toLocaleString()} XP
                </Badge>
                <Badge variant="outline">
                  {unlockedCount}/{achievements.length} unlocked
                </Badge>
              </div>
              <div className="mt-2">
                <Progress value={level.xpForNext > 0 ? (level.xpIntoLevel / level.xpForNext) * 100 : 0} />
                <p className="mt-1 text-xs text-muted-foreground">
                  {level.xpIntoLevel} / {level.xpForNext} XP to level {level.level + 1}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((a) => {
            const Icon = ICONS[a.icon] ?? Trophy;
            const pct = a.threshold > 0 ? Math.min(100, (a.progress / a.threshold) * 100) : 0;
            return (
              <Card key={a.code} className={cn("transition-all", a.unlocked ? "border-primary/40" : "opacity-90")}>
                <CardContent className="flex gap-4 p-5">
                  <div
                    className={cn(
                      "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl",
                      a.unlocked ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {a.unlocked ? <Icon className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-semibold">{a.title}</h3>
                      <Badge variant={a.unlocked ? "success" : "secondary"} className="shrink-0 text-xs">
                        +{a.xpReward}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{a.description}</p>
                    {!a.unlocked && (
                      <div className="mt-2">
                        <Progress value={pct} className="h-1.5" />
                        <p className="mt-1 text-xs text-muted-foreground">
                          {a.progress}/{a.threshold}
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
