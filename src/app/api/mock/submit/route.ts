import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { mockSubmitSchema } from "@/lib/validators";
import { scoreSubmission } from "@/lib/scoring";
import { getScoringData } from "@/lib/content/repository";
import { checkAchievements } from "@/lib/gamification";
import { dateKey, round } from "@/lib/utils";
import { xpForAttempt, levelForXp } from "@/lib/constants";
import { ok, parseBody, serverError, unauthorized } from "@/lib/api";
import type { ModuleId } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseBody(req, mockSubmitSchema);
  if ("error" in parsed) return parsed.error;
  const { mockTestId, responses } = parsed.data;

  try {
    const mock = await prisma.mockTest.findFirst({ where: { id: mockTestId, userId: user.id } });
    if (!mock) return serverError("Mock test not found.");

    const sectionScores: Record<string, number[]> = {};
    const detailed: any[] = [];

    for (const r of responses) {
      const moduleId = r.module as ModuleId;
      let expectedText = r.expectedText;
      let acceptableAnswers = r.acceptableAnswers;
      let keyPoints = r.keyPoints;
      let correctSentence: string | undefined;

      if (r.promptId) {
        const data = await getScoringData(moduleId, r.promptId);
        if (data) {
          expectedText = data.expectedText ?? expectedText;
          acceptableAnswers = data.acceptableAnswers ?? acceptableAnswers;
          keyPoints = data.keyPoints ?? keyPoints;
          correctSentence = data.correctSentence;
        }
      }

      const breakdown = scoreSubmission({
        module: moduleId,
        expectedText: moduleId === "sentence_build" ? correctSentence ?? expectedText : expectedText,
        transcript: r.transcript,
        durationSec: r.durationSec,
        responseTimeSec: r.responseTimeSec,
        acceptableAnswers,
        submittedOrder: r.submittedOrder,
        keyPoints,
      });

      (sectionScores[moduleId] ??= []).push(breakdown.overall);
      detailed.push({ part: r.part, module: moduleId, overall: breakdown.overall, transcript: r.transcript });
    }

    // Section averages + overall.
    const sectionAvg: Record<string, number> = {};
    for (const [mod, arr] of Object.entries(sectionScores)) {
      sectionAvg[mod] = round(arr.reduce((a, b) => a + b, 0) / arr.length);
    }
    const allScores = Object.values(sectionScores).flat();
    const overall = allScores.length ? round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0;

    // Improvement areas: two weakest sections.
    const improvement = Object.entries(sectionAvg)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 2)
      .map(([mod, score]) => ({ module: mod, score, note: `Focus on ${mod.replace("_", " ")} (scored ${score}).` }));

    await prisma.mockTest.update({
      where: { id: mock.id },
      data: {
        status: "completed",
        overallScore: overall,
        sectionScoresJson: JSON.stringify(sectionAvg),
        responsesJson: JSON.stringify(detailed),
        improvementJson: JSON.stringify(improvement),
        completedAt: new Date(),
      },
    });

    // Reward: XP + streak + activity, then achievement check (reads mock table).
    const stats = await prisma.userStats.upsert({ where: { userId: user.id }, update: {}, create: { userId: user.id } });
    const xpEarned = xpForAttempt(overall) + 30; // bonus for completing a full test
    const totalXp = stats.xp + xpEarned;
    const now = new Date();
    const lastKey = stats.lastActiveDate ? dateKey(stats.lastActiveDate) : null;
    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const currentStreak = lastKey === dateKey(now) ? stats.currentStreak : lastKey === dateKey(yesterday) ? stats.currentStreak + 1 : 1;

    await prisma.userStats.update({
      where: { userId: user.id },
      data: {
        xp: totalXp,
        level: levelForXp(totalXp).level,
        currentStreak,
        longestStreak: Math.max(stats.longestStreak, currentStreak),
        lastActiveDate: now,
        totalSessions: stats.totalSessions + 1,
      },
    });
    await prisma.activityLog.create({
      data: { userId: user.id, date: dateKey(now), module: "mock", durationSec: 0, xpEarned, score: overall },
    });
    const unlocked = await checkAchievements(user.id);

    return ok({ overall, sectionScores: sectionAvg, improvement, xpEarned, unlocked });
  } catch (err) {
    console.error("mock submit error", err);
    return serverError("Could not score the mock test.");
  }
}
