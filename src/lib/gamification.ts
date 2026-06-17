import "server-only";
import { prisma } from "@/lib/db";
import { dateKey, round } from "@/lib/utils";
import { levelForXp, xpForAttempt, xpForLevel } from "@/lib/constants";

export interface RewardSummary {
  xpEarned: number;
  totalXp: number;
  level: number;
  leveledUp: boolean;
  currentStreak: number;
  unlocked: { code: string; title: string; xpReward: number; icon: string }[];
}

/** Ensure a stats row exists for a user. */
async function ensureStats(userId: string) {
  return prisma.userStats.upsert({
    where: { userId },
    update: {},
    create: { userId },
  });
}

/** Recompute rolling skill averages directly from the Score table. */
export async function recomputeUserAverages(userId: string) {
  const agg = await prisma.score.aggregate({
    where: { userId },
    _avg: { overall: true, fluency: true, pronunciation: true, vocabulary: true, grammar: true },
  });

  // Listening ≈ performance on listen-and-respond modules.
  const listening = await prisma.score.aggregate({
    where: { userId, module: { in: ["repeat", "short_answer"] } },
    _avg: { overall: true },
  });

  await prisma.userStats.update({
    where: { userId },
    data: {
      avgOverall: round(agg._avg.overall ?? 0),
      avgFluency: round(agg._avg.fluency ?? 0),
      avgPronunciation: round(agg._avg.pronunciation ?? 0),
      avgVocabulary: round(agg._avg.vocabulary ?? 0),
      avgSentenceMastery: round(agg._avg.grammar ?? 0),
      avgListening: round(listening._avg.overall ?? 0),
    },
  });
}

/** Pure streak transition. */
export function computeStreak(last: Date | null, now: Date, current: number): number {
  if (!last) return 1;
  const lastKey = dateKey(last);
  const todayKey = dateKey(now);
  if (lastKey === todayKey) return Math.max(current, 1);
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (lastKey === dateKey(yesterday)) return current + 1;
  return 1; // streak broken
}

/**
 * Award XP / update streak & totals for a completed attempt, recompute skill
 * averages, then evaluate achievements. Call AFTER the Score row is created.
 */
export async function awardForAttempt(args: {
  userId: string;
  module: string;
  score: number;
  durationSec: number;
}): Promise<RewardSummary> {
  const { userId, module, score, durationSec } = args;
  const stats = await ensureStats(userId);
  const now = new Date();

  const xpEarned = xpForAttempt(score);
  const totalXp = stats.xp + xpEarned;
  const { level } = levelForXp(totalXp);
  const leveledUp = level > stats.level;
  const currentStreak = computeStreak(stats.lastActiveDate, now, stats.currentStreak);
  const longestStreak = Math.max(stats.longestStreak, currentStreak);

  await prisma.userStats.update({
    where: { userId },
    data: {
      xp: totalXp,
      level,
      currentStreak,
      longestStreak,
      lastActiveDate: now,
      totalSessions: stats.totalSessions + 1,
      totalPracticeSeconds: stats.totalPracticeSeconds + Math.round(durationSec),
    },
  });

  await prisma.activityLog.create({
    data: { userId, date: dateKey(now), module, durationSec: Math.round(durationSec), xpEarned, score },
  });

  await recomputeUserAverages(userId);
  const unlocked = await checkAchievements(userId);

  return {
    xpEarned: xpEarned + unlocked.reduce((a, u) => a + u.xpReward, 0),
    totalXp,
    level,
    leveledUp,
    currentStreak,
    unlocked,
  };
}

/** Evaluate all achievement thresholds and unlock newly-earned ones. */
export async function checkAchievements(userId: string) {
  const [stats, catalog, existing, vocabMastered, mocks] = await Promise.all([
    prisma.userStats.findUnique({ where: { userId } }),
    prisma.achievement.findMany(),
    prisma.userAchievement.findMany({ where: { userId } }),
    prisma.vocabularyProgress.count({ where: { userId, status: "mastered" } }),
    prisma.mockTest.findMany({ where: { userId, status: "completed" }, select: { overallScore: true } }),
  ]);
  if (!stats) return [];

  const metrics: Record<string, number> = {
    totalSessions: stats.totalSessions,
    currentStreak: stats.currentStreak,
    level: stats.level,
    avgFluency: stats.avgFluency,
    avgPronunciation: stats.avgPronunciation,
    vocabMastered,
    mockCompleted: mocks.length,
    mockBestScore: mocks.reduce((m, t) => Math.max(m, t.overallScore ?? 0), 0),
  };

  const unlockedNow: { code: string; title: string; xpReward: number; icon: string }[] = [];
  const existingMap = new Map(existing.map((e) => [e.achievementId, e]));

  for (const ach of catalog) {
    const value = metrics[ach.metric] ?? 0;
    const prior = existingMap.get(ach.id);
    if (prior?.unlocked) continue;
    const progress = Math.min(value, ach.threshold);

    if (value >= ach.threshold) {
      await prisma.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: ach.id } },
        update: { unlocked: true, unlockedAt: new Date(), progress: ach.threshold },
        create: { userId, achievementId: ach.id, unlocked: true, unlockedAt: new Date(), progress: ach.threshold },
      });
      // Bonus XP for the achievement.
      await prisma.userStats.update({
        where: { userId },
        data: { xp: { increment: ach.xpReward } },
      });
      unlockedNow.push({ code: ach.code, title: ach.title, xpReward: ach.xpReward, icon: ach.icon });
    } else {
      await prisma.userAchievement.upsert({
        where: { userId_achievementId: { userId, achievementId: ach.id } },
        update: { progress },
        create: { userId, achievementId: ach.id, progress, unlocked: false },
      });
    }
  }

  // Recompute level in case bonus XP pushed it up.
  if (unlockedNow.length) {
    const fresh = await prisma.userStats.findUnique({ where: { userId } });
    if (fresh) {
      const { level } = levelForXp(fresh.xp);
      if (level !== fresh.level) await prisma.userStats.update({ where: { userId }, data: { level } });
    }
  }

  return unlockedNow;
}

export { xpForLevel, levelForXp };
