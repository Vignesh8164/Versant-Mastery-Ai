import "server-only";
import { prisma } from "@/lib/db";
import { parseStringArray } from "@/lib/json";
import type { Difficulty, ModuleId } from "@/lib/constants";

/** Pick a random row's index for a delegate + where clause (SQLite has no RANDOM() via Prisma). */
async function randomSkip(count: number): Promise<number> {
  if (count <= 1) return 0;
  return Math.floor(Math.random() * count);
}

export interface ClientPrompt {
  id: string;
  module: ModuleId;
  difficulty?: string;
  // module-specific (only the fields the client needs)
  title?: string;
  text?: string;
  question?: string;
  tips?: string[];
  scrambled?: string[];
  imagePrompt?: string;
  keyPoints?: string[];
}

/** Fetch a random, client-safe prompt for a module (answers withheld). */
export async function getRandomPrompt(module: ModuleId, difficulty?: Difficulty): Promise<ClientPrompt | null> {
  const where = difficulty ? { difficulty } : {};

  switch (module) {
    case "reading": {
      const count = await prisma.readingPassage.count({ where });
      if (!count) return null;
      const [row] = await prisma.readingPassage.findMany({ where, skip: await randomSkip(count), take: 1 });
      return row ? { id: row.id, module, difficulty: row.difficulty, title: row.title, text: row.text } : null;
    }
    case "repeat": {
      const count = await prisma.repeatSentence.count({ where });
      if (!count) return null;
      const [row] = await prisma.repeatSentence.findMany({ where, skip: await randomSkip(count), take: 1 });
      return row ? { id: row.id, module, difficulty: row.difficulty, text: row.text } : null;
    }
    case "short_answer": {
      const count = await prisma.shortAnswerQuestion.count();
      if (!count) return null;
      const [row] = await prisma.shortAnswerQuestion.findMany({ skip: await randomSkip(count), take: 1 });
      return row ? { id: row.id, module, difficulty: row.difficulty, question: row.question } : null;
    }
    case "sentence_build": {
      const count = await prisma.sentenceBuild.count({ where });
      if (!count) return null;
      const [row] = await prisma.sentenceBuild.findMany({ where, skip: await randomSkip(count), take: 1 });
      return row ? { id: row.id, module, difficulty: row.difficulty, scrambled: parseStringArray(row.scrambledJson) } : null;
    }
    case "story": {
      const count = await prisma.storyPrompt.count({ where });
      if (!count) return null;
      const [row] = await prisma.storyPrompt.findMany({ where, skip: await randomSkip(count), take: 1 });
      return row
        ? {
            id: row.id,
            module,
            difficulty: row.difficulty,
            title: row.title,
            imagePrompt: row.imagePrompt,
            keyPoints: parseStringArray(row.keyPointsJson),
          }
        : null;
    }
    case "open_question": {
      const count = await prisma.openQuestion.count({ where });
      if (!count) return null;
      const [row] = await prisma.openQuestion.findMany({ where, skip: await randomSkip(count), take: 1 });
      return row ? { id: row.id, module, difficulty: row.difficulty, question: row.question, tips: parseStringArray(row.tipsJson) } : null;
    }
    default:
      return null;
  }
}

export interface ScoringData {
  expectedText?: string;
  acceptableAnswers?: string[];
  keyPoints?: string[];
  correctSentence?: string;
  idealAnswer?: string;
  promptText?: string;
}

/** Look up the answer/reference data for scoring a submission server-side. */
export async function getScoringData(module: ModuleId, promptId: string): Promise<ScoringData | null> {
  switch (module) {
    case "reading": {
      const row = await prisma.readingPassage.findUnique({ where: { id: promptId } });
      return row ? { expectedText: row.text, promptText: row.title } : null;
    }
    case "repeat": {
      const row = await prisma.repeatSentence.findUnique({ where: { id: promptId } });
      return row ? { expectedText: row.text, promptText: row.text } : null;
    }
    case "short_answer": {
      const row = await prisma.shortAnswerQuestion.findUnique({ where: { id: promptId } });
      return row ? { acceptableAnswers: parseStringArray(row.acceptableAnswersJson), promptText: row.question } : null;
    }
    case "sentence_build": {
      const row = await prisma.sentenceBuild.findUnique({ where: { id: promptId } });
      return row ? { correctSentence: row.correctSentence, expectedText: row.correctSentence, promptText: row.correctSentence } : null;
    }
    case "story": {
      const row = await prisma.storyPrompt.findUnique({ where: { id: promptId } });
      return row ? { keyPoints: parseStringArray(row.keyPointsJson), promptText: row.imagePrompt } : null;
    }
    case "open_question": {
      const row = await prisma.openQuestion.findUnique({ where: { id: promptId } });
      return row ? { idealAnswer: row.idealAnswer, promptText: row.question } : null;
    }
    default:
      return null;
  }
}

/** Build a balanced set of prompts for a full mock test section. */
export async function getPromptsForModule(module: ModuleId, n: number): Promise<ClientPrompt[]> {
  const out: ClientPrompt[] = [];
  const seen = new Set<string>();
  let attempts = 0;
  while (out.length < n && attempts < n * 6) {
    attempts++;
    const p = await getRandomPrompt(module);
    if (p && !seen.has(p.id)) {
      seen.add(p.id);
      out.push(p);
    }
    if (!p) break;
  }
  return out;
}

/** Daily vocabulary: due reviews first, then new words, capped at `limit`. */
export async function getDailyVocabulary(userId: string, limit = 10) {
  const now = new Date();
  const due = await prisma.vocabularyProgress.findMany({
    where: { userId, OR: [{ nextReview: { lte: now } }, { status: "learning" }] },
    include: { word: true },
    orderBy: { nextReview: "asc" },
    take: limit,
  });

  const remaining = limit - due.length;
  let newWords: { id: string; word: string; meaning: string; partOfSpeech: string; synonymsJson: string; antonymsJson: string; exampleSentence: string; difficulty: string; category: string }[] = [];
  if (remaining > 0) {
    const seenWordIds = await prisma.vocabularyProgress.findMany({ where: { userId }, select: { wordId: true } });
    const excludeIds = seenWordIds.map((s) => s.wordId);
    newWords = await prisma.vocabularyWord.findMany({
      where: { id: { notIn: excludeIds.length ? excludeIds : ["__none__"] } },
      take: remaining,
    });
  }

  const fromDue = due.map((d) => ({
    id: d.word.id,
    word: d.word.word,
    meaning: d.word.meaning,
    partOfSpeech: d.word.partOfSpeech,
    synonyms: parseStringArray(d.word.synonymsJson),
    antonyms: parseStringArray(d.word.antonymsJson),
    exampleSentence: d.word.exampleSentence,
    difficulty: d.word.difficulty,
    category: d.word.category,
    status: d.status,
  }));

  const fromNew = newWords.map((w) => ({
    id: w.id,
    word: w.word,
    meaning: w.meaning,
    partOfSpeech: w.partOfSpeech,
    synonyms: parseStringArray(w.synonymsJson),
    antonyms: parseStringArray(w.antonymsJson),
    exampleSentence: w.exampleSentence,
    difficulty: w.difficulty,
    category: w.category,
    status: "new" as const,
  }));

  return [...fromDue, ...fromNew];
}
