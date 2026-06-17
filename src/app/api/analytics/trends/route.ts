import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { dateKey, round } from "@/lib/utils";
import { MODULE_META, type ModuleId } from "@/lib/constants";
import { ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(req.url);
  const days = Math.min(Math.max(Number(searchParams.get("days") ?? 30), 7), 180);
  const since = new Date();
  since.setDate(since.getDate() - days);

  const [activity, scores, mocks] = await Promise.all([
    prisma.activityLog.findMany({ where: { userId: user.id, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } }),
    prisma.score.findMany({ where: { userId: user.id, createdAt: { gte: since } }, orderBy: { createdAt: "asc" } }),
    prisma.mockTest.findMany({
      where: { userId: user.id, status: "completed", completedAt: { gte: since } },
      orderBy: { completedAt: "asc" },
      select: { overallScore: true, completedAt: true },
    }),
  ]);

  // Daily aggregation (sessions, minutes, xp, avg score).
  const dailyMap = new Map<string, { date: string; sessions: number; minutes: number; xp: number; scoreSum: number; scoreN: number }>();
  for (const a of activity) {
    const key = a.date;
    const row = dailyMap.get(key) ?? { date: key, sessions: 0, minutes: 0, xp: 0, scoreSum: 0, scoreN: 0 };
    row.sessions += 1;
    row.minutes += round(a.durationSec / 60, 1);
    row.xp += a.xpEarned;
    if (a.score != null) {
      row.scoreSum += a.score;
      row.scoreN += 1;
    }
    dailyMap.set(key, row);
  }
  const daily = Array.from(dailyMap.values()).map((d) => ({
    date: d.date,
    sessions: d.sessions,
    minutes: round(d.minutes, 1),
    xp: d.xp,
    avgScore: d.scoreN ? round(d.scoreSum / d.scoreN) : 0,
  }));

  // Skill trend by day (avg of each skill column).
  const skillMap = new Map<string, { date: string; fluency: number[]; pronunciation: number[]; vocabulary: number[]; sentenceMastery: number[] }>();
  for (const s of scores) {
    const key = dateKey(s.createdAt);
    const row = skillMap.get(key) ?? { date: key, fluency: [], pronunciation: [], vocabulary: [], sentenceMastery: [] };
    if (s.fluency != null) row.fluency.push(s.fluency);
    if (s.pronunciation != null) row.pronunciation.push(s.pronunciation);
    if (s.vocabulary != null) row.vocabulary.push(s.vocabulary);
    if (s.grammar != null) row.sentenceMastery.push(s.grammar);
    skillMap.set(key, row);
  }
  const avg = (arr: number[]) => (arr.length ? round(arr.reduce((a, b) => a + b, 0) / arr.length) : 0);
  const skillTrends = Array.from(skillMap.values()).map((r) => ({
    date: r.date,
    fluency: avg(r.fluency),
    pronunciation: avg(r.pronunciation),
    vocabulary: avg(r.vocabulary),
    sentenceMastery: avg(r.sentenceMastery),
  }));

  // Module distribution.
  const distMap = new Map<string, number>();
  for (const s of scores) distMap.set(s.module, (distMap.get(s.module) ?? 0) + 1);
  const moduleDistribution = Array.from(distMap.entries()).map(([module, count]) => ({
    module,
    label: MODULE_META[module as ModuleId]?.short ?? module,
    count,
  }));

  const mockHistory = mocks.map((m) => ({ date: m.completedAt ? dateKey(m.completedAt) : "", overall: round(m.overallScore ?? 0) }));

  return ok({ daily, skillTrends, moduleDistribution, mockHistory });
}
