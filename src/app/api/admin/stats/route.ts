import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { forbidden, ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (user.role !== "admin") return forbidden("Admin access required.");

  const [users, reading, repeat, shortAnswer, sentenceBuild, story, openQuestion, vocab, mocks, attempts, jobs] =
    await Promise.all([
      prisma.user.count(),
      prisma.readingPassage.count(),
      prisma.repeatSentence.count(),
      prisma.shortAnswerQuestion.count(),
      prisma.sentenceBuild.count(),
      prisma.storyPrompt.count(),
      prisma.openQuestion.count(),
      prisma.vocabularyWord.count(),
      prisma.mockTest.count(),
      prisma.practiceHistory.count(),
      prisma.contentGenerationJob.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
    ]);

  return ok({
    users,
    content: {
      reading,
      repeat,
      short_answer: shortAnswer,
      sentence_build: sentenceBuild,
      story,
      open_question: openQuestion,
      vocabulary: vocab,
    },
    totalContent: reading + repeat + shortAnswer + sentenceBuild + story + openQuestion + vocab,
    mocks,
    attempts,
    jobs: jobs.map((j) => ({
      id: j.id,
      type: j.type,
      requested: j.requested,
      generated: j.generated,
      status: j.status,
      model: j.model,
      createdAt: j.createdAt,
    })),
  });
}
