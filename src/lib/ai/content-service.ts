import "server-only";
import { generateJson, isOllamaAvailable } from "@/lib/ollama";
import {
  generateOpenQuestions,
  generateReadingPassages,
  generateRepeatSentences,
  generateSentenceBuilds,
  generateShortAnswers,
  generateStoryPrompts,
} from "@/lib/content/generators";
import type { Difficulty } from "@/lib/constants";

export type ContentType =
  | "reading"
  | "repeat"
  | "short_answer"
  | "sentence_build"
  | "story"
  | "open_question";

/**
 * Generate a batch of content. Tries Ollama first for variety; on any failure
 * (offline, parse error) it falls back to the deterministic procedural
 * generators so content creation NEVER fails, even with no models installed.
 */
export async function generateContent(
  type: ContentType,
  count: number,
  difficulty?: Difficulty,
  model?: string,
): Promise<any[]> {
  const useAi = count <= 50 && (await isOllamaAvailable());
  if (useAi) {
    const aiItems = await tryOllamaBatch(type, count, difficulty, model);
    if (aiItems && aiItems.length > 0) return aiItems;
  }
  // Deterministic offline fallback (and the path for large batches).
  return proceduralBatch(type, count, difficulty);
}

function proceduralBatch(type: ContentType, count: number, difficulty?: Difficulty): any[] {
  switch (type) {
    case "reading":
      return generateReadingPassages(count, difficulty);
    case "repeat":
      return generateRepeatSentences(count, difficulty);
    case "short_answer":
      return generateShortAnswers(count);
    case "sentence_build":
      return generateSentenceBuilds(count, difficulty);
    case "story":
      return generateStoryPrompts(count);
    case "open_question":
      return generateOpenQuestions(count);
    default:
      return [];
  }
}

async function tryOllamaBatch(
  type: ContentType,
  count: number,
  difficulty: Difficulty | undefined,
  model?: string,
): Promise<any[] | null> {
  const n = Math.min(count, 20);
  const diff = difficulty ?? "intermediate";

  const specs: Record<ContentType, string> = {
    repeat: `Generate ${n} ${diff}-level English sentences for a "repeat the sentence" speaking test.
Return JSON: { "items": [ { "text": "..." } ] }`,
    reading: `Generate ${n} short ${diff}-level English reading passages (2-4 sentences each) with a title.
Return JSON: { "items": [ { "title": "...", "text": "..." } ] }`,
    short_answer: `Generate ${n} simple factual questions with acceptable answers for a beginner speaking test.
Return JSON: { "items": [ { "question": "...", "answers": ["...", "..."] } ] }`,
    sentence_build: `Generate ${n} ${diff}-level English sentences (5-10 words) to be used as scrambled sentence-building exercises.
Return JSON: { "items": [ { "sentence": "..." } ] }`,
    story: `Generate ${n} vivid scene descriptions for a story-retelling speaking task, each with 3-4 key narrative points.
Return JSON: { "items": [ { "title": "...", "scene": "...", "keyPoints": ["...","..."] } ] }`,
    open_question: `Generate ${n} open-ended interview questions with a concise ideal answer (3-4 sentences).
Return JSON: { "items": [ { "question": "...", "idealAnswer": "..." } ] }`,
  };

  const parsed = await generateJson<{ items: any[] }>(specs[type], {
    model,
    temperature: 0.9,
    timeoutMs: 90_000,
  });
  if (!parsed?.items || !Array.isArray(parsed.items)) return null;

  // Normalize AI output into the shape the DB expects.
  return parsed.items
    .map((it) => normalizeAiItem(type, it, diff))
    .filter(Boolean) as any[];
}

function normalizeAiItem(type: ContentType, it: any, diff: Difficulty): any | null {
  try {
    switch (type) {
      case "repeat": {
        if (!it.text) return null;
        const text = String(it.text).trim();
        return { text, difficulty: diff, wordCount: text.split(/\s+/).length, category: "general", source: "generated" };
      }
      case "reading": {
        if (!it.text) return null;
        const text = String(it.text).trim();
        return { title: String(it.title || "Passage").trim(), text, difficulty: diff, wordCount: text.split(/\s+/).length, category: "general", source: "generated" };
      }
      case "short_answer": {
        if (!it.question) return null;
        const answers = Array.isArray(it.answers) ? it.answers.map(String) : [String(it.answer || "")];
        return { question: String(it.question).trim(), acceptableAnswersJson: JSON.stringify(answers), category: "general", difficulty: "beginner", source: "generated" };
      }
      case "sentence_build": {
        const sentence = String(it.sentence || it.text || "").trim();
        if (!sentence || sentence.split(/\s+/).length < 4) return null;
        const clean = sentence.replace(/[.?!]+$/g, "");
        const tokens = clean.split(/\s+/).map((w: string, i: number) => (w === "I" ? w : i === 0 ? w.toLowerCase() : w));
        // Shuffle deterministically-ish.
        const scrambled = [...tokens].sort(() => Math.random() - 0.5);
        return { correctSentence: sentence.endsWith(".") ? sentence : sentence + ".", scrambledJson: JSON.stringify(scrambled), difficulty: diff, category: "general", source: "generated" };
      }
      case "story": {
        const scene = String(it.scene || it.imagePrompt || "").trim();
        if (!scene) return null;
        const kp = Array.isArray(it.keyPoints) ? it.keyPoints.map(String) : [];
        return { title: String(it.title || "Story scene").trim(), imageUrl: null, imagePrompt: scene, keyPointsJson: JSON.stringify(kp), difficulty: diff, category: "general", source: "generated" };
      }
      case "open_question": {
        if (!it.question) return null;
        return { question: String(it.question).trim(), idealAnswer: String(it.idealAnswer || "").trim(), tipsJson: "[]", category: "general", difficulty: diff, source: "generated" };
      }
      default:
        return null;
    }
  } catch {
    return null;
  }
}
