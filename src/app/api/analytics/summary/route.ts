import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { levelForXp } from "@/lib/constants";
import { round } from "@/lib/utils";
import { ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const stats = await prisma.userStats.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
  const level = levelForXp(stats.xp);

  const recent = await prisma.practiceHistory.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { module: true, overallScore: true, createdAt: true },
  });

  const [mockCount, vocabMastered, lastMock] = await Promise.all([
    prisma.mockTest.count({ where: { userId: user.id, status: "completed" } }),
    prisma.vocabularyProgress.count({ where: { userId: user.id, status: "mastered" } }),
    prisma.mockTest.findFirst({
      where: { userId: user.id, status: "completed" },
      orderBy: { completedAt: "desc" },
      select: { overallScore: true, completedAt: true },
    }),
  ]);

  return ok({
    xp: stats.xp,
    level: level.level,
    xpIntoLevel: level.xpIntoLevel,
    xpForNext: level.xpForNext,
    currentStreak: stats.currentStreak,
    longestStreak: stats.longestStreak,
    totalSessions: stats.totalSessions,
    totalPracticeMinutes: round(stats.totalPracticeSeconds / 60),
    skills: {
      fluency: stats.avgFluency,
      pronunciation: stats.avgPronunciation,
      vocabulary: stats.avgVocabulary,
      sentenceMastery: stats.avgSentenceMastery,
      listening: stats.avgListening,
    },
    avgOverall: stats.avgOverall,
    mockCount,
    vocabMastered,
    lastMockScore: lastMock?.overallScore ?? null,
    recentScores: recent
      .reverse()
      .map((r) => ({ date: r.createdAt.toISOString().slice(0, 10), overall: round(r.overallScore ?? 0), module: r.module })),
  });
}
