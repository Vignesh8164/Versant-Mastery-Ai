import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { contentGenerateSchema } from "@/lib/validators";
import { generateContent, type ContentType } from "@/lib/ai/content-service";
import { forbidden, ok, parseBody, serverError, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

async function insertBatch(type: ContentType, items: any[]): Promise<number> {
  if (items.length === 0) return 0;
  switch (type) {
    case "reading":
      return (await prisma.readingPassage.createMany({ data: items })).count;
    case "repeat":
      return (await prisma.repeatSentence.createMany({ data: items })).count;
    case "short_answer":
      return (await prisma.shortAnswerQuestion.createMany({ data: items })).count;
    case "sentence_build":
      return (await prisma.sentenceBuild.createMany({ data: items })).count;
    case "story":
      return (await prisma.storyPrompt.createMany({ data: items })).count;
    case "open_question":
      return (await prisma.openQuestion.createMany({ data: items })).count;
    default:
      return 0;
  }
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (user.role !== "admin") return forbidden("Admin access required.");

  const parsed = await parseBody(req, contentGenerateSchema);
  if ("error" in parsed) return parsed.error;
  const { type, count, difficulty, model } = parsed.data;

  const job = await prisma.contentGenerationJob.create({
    data: { type, requested: count, status: "running", model: model ?? null },
  });

  try {
    const items = await generateContent(type, count, difficulty, model);
    const inserted = await insertBatch(type, items);
    await prisma.contentGenerationJob.update({
      where: { id: job.id },
      data: { status: "completed", generated: inserted, completedAt: new Date() },
    });
    return ok({ generated: inserted, requested: count, jobId: job.id, usedFallback: items.length === 0 });
  } catch (err) {
    console.error("content generate error", err);
    await prisma.contentGenerationJob.update({
      where: { id: job.id },
      data: { status: "failed", errorMessage: err instanceof Error ? err.message : "unknown" },
    });
    return serverError("Content generation failed.");
  }
}
