import Link from "next/link";
import { redirect } from "next/navigation";
import { Flame, Zap, Target, CheckCircle2, GraduationCap, ArrowRight, Sparkles } from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { levelForXp, MODULE_META, MODULES, SKILL_LABELS, type Skill } from "@/lib/constants";
import { round } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MiniTrend } from "@/components/charts/lazy-charts";
import { ModuleIcon } from "@/components/module-icon";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  // Defense-in-depth: never assume a session exists. If the cookie is missing
  // (e.g. expired) redirect to login instead of throwing on `user.id`.
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [stats, recent, vocabMastered, mockCount] = await Promise.all([
    prisma.userStats.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } }),
    prisma.practiceHistory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { module: true, overallScore: true, createdAt: true },
    }),
    prisma.vocabularyProgress.count({ where: { userId: user.id, status: "mastered" } }),
    prisma.mockTest.count({ where: { userId: user.id, status: "completed" } }),
  ]);

  const level = levelForXp(stats.xp);
  const levelPct = level.xpForNext > 0 ? round((level.xpIntoLevel / level.xpForNext) * 100) : 0;
  const trend = recent
    .slice()
    .reverse()
    .map((r) => ({ date: r.createdAt.toISOString().slice(5, 10), overall: round(r.overallScore ?? 0) }));

  const skills: { key: Skill; value: number }[] = [
    { key: "fluency", value: stats.avgFluency },
    { key: "pronunciation", value: stats.avgPronunciation },
    { key: "vocabulary", value: stats.avgVocabulary },
    { key: "sentenceMastery", value: stats.avgSentenceMastery },
    { key: "listening", value: stats.avgListening },
  ];

  const statCards = [
    { label: "Total XP", value: stats.xp.toLocaleString(), icon: Zap, color: "text-amber-500" },
    { label: "Day streak", value: `${stats.currentStreak}`, icon: Flame, color: "text-orange-500" },
    { label: "Sessions", value: `${stats.totalSessions}`, icon: CheckCircle2, color: "text-emerald-500" },
    { label: "Words mastered", value: `${vocabMastered}`, icon: GraduationCap, color: "text-cyan-500" },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">
            Welcome back, {(user.name?.trim() || user.email.split("@")[0]).split(" ")[0]} 👋
          </h1>
          <p className="text-muted-foreground">Here's your speaking progress at a glance.</p>
        </div>
        <Button asChild size="lg">
          <Link href="/plan">
            <Sparkles className="h-4 w-4" /> Today's plan
          </Link>
        </Button>
      </div>

      {/* Level + stat cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardDescription>Your level</CardDescription>
            <CardTitle className="flex items-baseline gap-2 text-3xl">
              Level {level.level}
              {user.targetScore && <span className="text-sm font-normal text-muted-foreground">Target {user.targetScore}</span>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <Progress value={levelPct} />
            <p className="text-xs text-muted-foreground">
              {level.xpIntoLevel} / {level.xpForNext} XP to level {level.level + 1}
            </p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          {statCards.map((s) => (
            <Card key={s.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted">
                  <s.icon className={`h-6 w-6 ${s.color}`} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{s.value}</div>
                  <div className="text-sm text-muted-foreground">{s.label}</div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Trend */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent score trend</CardTitle>
            <CardDescription>Overall score across your last attempts.</CardDescription>
          </CardHeader>
          <CardContent>
            <MiniTrend data={trend} />
          </CardContent>
        </Card>

        {/* Skills */}
        <Card>
          <CardHeader>
            <CardTitle>Skill breakdown</CardTitle>
            <CardDescription>Average across all practice.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {skills.map((s) => (
              <div key={s.key}>
                <div className="mb-1 flex justify-between text-sm">
                  <span>{SKILL_LABELS[s.key]}</span>
                  <span className="font-medium">{round(s.value)}</span>
                </div>
                <Progress value={s.value} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Quick start */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Quick practice</h2>
          {mockCount === 0 && <Badge variant="secondary">Try a full mock test →</Badge>}
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.filter((m) => m !== "vocabulary").map((m) => {
            const meta = MODULE_META[m];
            return (
              <Link key={m} href={meta.href} className="group">
                <Card className="h-full transition-shadow hover:shadow-md">
                  <CardContent className="flex items-start gap-4 p-5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
                      <ModuleIcon name={meta.icon} className={`h-6 w-6 ${meta.color}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="font-semibold">{meta.label}</h3>
                        <ArrowRight className="h-4 w-4 -translate-x-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{meta.description}</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
