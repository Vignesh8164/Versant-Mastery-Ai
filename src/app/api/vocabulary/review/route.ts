import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { vocabReviewSchema } from "@/lib/validators";
import { checkAchievements } from "@/lib/gamification";
import { ok, parseBody, serverError, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseBody(req, vocabReviewSchema);
  if ("error" in parsed) return parsed.error;
  const { wordId, correct } = parsed.data;

  try {
    const existing = await prisma.vocabularyProgress.findUnique({
      where: { userId_wordId: { userId: user.id, wordId } },
    });

    const timesReviewed = (existing?.timesReviewed ?? 0) + 1;
    const correctCount = (existing?.correctCount ?? 0) + (correct ? 1 : 0);

    // Simple spaced repetition.
    let status: string;
    let nextReviewMs: number;
    if (!correct) {
      status = "learning";
      nextReviewMs = Date.now() + 10 * 60 * 1000; // 10 minutes
    } else if (correctCount >= 3) {
      status = "mastered";
      nextReviewMs = Date.now() + 7 * DAY;
    } else {
      status = "learning";
      nextReviewMs = Date.now() + 1 * DAY;
    }

    const progress = await prisma.vocabularyProgress.upsert({
      where: { userId_wordId: { userId: user.id, wordId } },
      update: { status, timesReviewed, correctCount, lastReviewed: new Date(), nextReview: new Date(nextReviewMs) },
      create: {
        userId: user.id,
        wordId,
        status,
        timesReviewed,
        correctCount,
        lastReviewed: new Date(),
        nextReview: new Date(nextReviewMs),
      },
    });

    const unlocked = await checkAchievements(user.id);
    return ok({ progress: { status: progress.status, timesReviewed, correctCount }, unlocked });
  } catch (err) {
    console.error("vocab review error", err);
    return serverError("Could not save your review.");
  }
}
