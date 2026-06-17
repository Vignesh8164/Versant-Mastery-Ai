import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { practiceSubmitSchema } from "@/lib/validators";
import { scoreSubmission } from "@/lib/scoring";
import { analyzePronunciation } from "@/lib/scoring/pronunciation";
import { awardForAttempt } from "@/lib/gamification";
import { aiQualitativeFeedback } from "@/lib/ai/evaluate";
import { getScoringData } from "@/lib/content/repository";
import { stringifyJson } from "@/lib/json";
import { wordCount } from "@/lib/utils";
import { ok, parseBody, serverError, unauthorized } from "@/lib/api";
import type { ModuleId } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SPEAKING_MODULES = new Set(["reading", "repeat", "story", "open_question"]);

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseBody(req, practiceSubmitSchema);
  if ("error" in parsed) return parsed.error;
  const input = parsed.data;
  const moduleId = input.module as ModuleId;

  try {
    // Resolve authoritative scoring data from the DB when a prompt id is given.
    let expectedText = input.expectedText;
    let acceptableAnswers = input.acceptableAnswers;
    let keyPoints = input.keyPoints;
    let correctSentence: string | undefined;
    let idealAnswer: string | undefined;
    let promptText = input.promptText;

    if (input.promptId) {
      const data = await getScoringData(moduleId, input.promptId);
      if (data) {
        expectedText = data.expectedText ?? expectedText;
        acceptableAnswers = data.acceptableAnswers ?? acceptableAnswers;
        keyPoints = data.keyPoints ?? keyPoints;
        correctSentence = data.correctSentence;
        idealAnswer = data.idealAnswer;
        promptText = data.promptText ?? promptText;
      }
    }

    const breakdown = scoreSubmission({
      module: moduleId,
      expectedText: moduleId === "sentence_build" ? correctSentence ?? expectedText : expectedText,
      transcript: input.transcript,
      durationSec: input.durationSec,
      responseTimeSec: input.responseTimeSec,
      acceptableAnswers,
      submittedOrder: input.submittedOrder,
      keyPoints,
      segments: input.segments,
    });

    const wpm = input.durationSec > 0 ? Math.round((wordCount(input.transcript) / input.durationSec) * 60) : 0;

    // Persist practice history.
    const practice = await prisma.practiceHistory.create({
      data: {
        userId: user.id,
        module: moduleId,
        difficulty: input.difficulty ?? null,
        promptId: input.promptId ?? null,
        promptText: promptText ?? null,
        expectedText: expectedText ?? correctSentence ?? null,
        transcript: input.transcript || null,
        durationSec: input.durationSec,
        wpm,
        overallScore: breakdown.overall,
        detailJson: stringifyJson(breakdown),
      },
    });

    // Score row.
    await prisma.score.create({
      data: {
        userId: user.id,
        practiceId: practice.id,
        module: moduleId,
        overall: breakdown.overall,
        fluency: breakdown.fluency ?? null,
        pronunciation: breakdown.pronunciation ?? null,
        vocabulary: breakdown.vocabulary ?? null,
        grammar: breakdown.grammar ?? null,
        accuracy: breakdown.accuracy ?? null,
        completeness: breakdown.completeness ?? null,
      },
    });

    // Pronunciation report for speaking modules.
    if (SPEAKING_MODULES.has(moduleId) && input.transcript.trim()) {
      const pron = analyzePronunciation({
        transcript: input.transcript,
        durationSec: input.durationSec,
        segments: input.segments,
        expected: expectedText,
      });
      await prisma.pronunciationReport.create({
        data: {
          userId: user.id,
          practiceId: practice.id,
          speechRate: pron.speechRate,
          pauseCount: pron.pauseCount,
          longPauses: pron.longPauses,
          avgPauseMs: pron.avgPauseMs,
          fillerCount: pron.fillerCount,
          fillersJson: stringifyJson(pron.fillers),
          problemWordsJson: stringifyJson(pron.problemWords),
          problemSoundsJson: stringifyJson(pron.problemSounds),
          suggestionsJson: stringifyJson(pron.suggestions),
          overall: pron.overall,
        },
      });
    }

    // Gamification (after Score exists so averages recompute correctly).
    const rewards = await awardForAttempt({
      userId: user.id,
      module: moduleId,
      score: breakdown.overall,
      durationSec: input.durationSec,
    });

    // Optional AI qualitative feedback for open-ended modules.
    let ai = null;
    if (input.useAi && (moduleId === "story" || moduleId === "open_question") && input.transcript.trim()) {
      ai = await aiQualitativeFeedback({
        module: moduleId,
        question: promptText ?? "",
        transcript: input.transcript,
        model: input.model,
        wantIdeal: moduleId === "open_question" && !idealAnswer,
      });
      if (ai?.idealAnswer && !idealAnswer) idealAnswer = ai.idealAnswer;
    }

    return ok({
      practiceId: practice.id,
      breakdown,
      rewards,
      wpm,
      idealAnswer: idealAnswer ?? null,
      correctSentence: correctSentence ?? null,
      ai,
    });
  } catch (err) {
    console.error("practice submit error", err);
    return serverError("Could not score your attempt.");
  }
}
