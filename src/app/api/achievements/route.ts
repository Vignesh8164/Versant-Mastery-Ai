import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { checkAchievements } from "@/lib/gamification";
import { ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  // Refresh progress before reading.
  await checkAchievements(user.id);

  const [catalog, mine] = await Promise.all([
    prisma.achievement.findMany({ orderBy: { threshold: "asc" } }),
    prisma.userAchievement.findMany({ where: { userId: user.id } }),
  ]);
  const map = new Map(mine.map((m) => [m.achievementId, m]));

  const achievements = catalog.map((a) => {
    const ua = map.get(a.id);
    return {
      code: a.code,
      title: a.title,
      description: a.description,
      icon: a.icon,
      category: a.category,
      xpReward: a.xpReward,
      threshold: a.threshold,
      unlocked: ua?.unlocked ?? false,
      unlockedAt: ua?.unlockedAt ?? null,
      progress: ua?.progress ?? 0,
    };
  });

  return ok({ achievements, unlockedCount: achievements.filter((a) => a.unlocked).length });
}
