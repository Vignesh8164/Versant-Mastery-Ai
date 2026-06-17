/**
 * Procedural content generators. Each function returns plain objects ready to
 * insert into the corresponding Prisma model (without ids). They synthesize
 * grammatically-valid, Versant-style items offline using template + word-bank
 * combinations, de-duplicating output. Counts are capped at the number of
 * unique combinations available.
 */
import { capitalize, sample, shuffle, wordCount } from "../utils";
import {
  ADJECTIVES,
  COLOR_FACTS,
  COUNT_FACTS,
  NOUNS,
  OBJECTS,
  OPEN_QUESTION_TOPICS,
  PLACES,
  SIMPLE_FACTS,
  STORY_CHARACTERS,
  STORY_EVENTS,
  STORY_SETTINGS,
  SUBJECTS,
  TIME_PHRASES,
  VERBS_PAST,
} from "./word-banks";
import type { Difficulty } from "../constants";

type Maybe<T> = T | undefined;

export interface GenRepeat {
  text: string;
  difficulty: Difficulty;
  wordCount: number;
  category: string;
  source: string;
}
export interface GenSentenceBuild {
  correctSentence: string;
  scrambledJson: string;
  difficulty: Difficulty;
  category: string;
  source: string;
}
export interface GenShortAnswer {
  question: string;
  acceptableAnswersJson: string;
  category: string;
  difficulty: Difficulty;
  source: string;
}
export interface GenReading {
  title: string;
  text: string;
  difficulty: Difficulty;
  wordCount: number;
  category: string;
  source: string;
}
export interface GenStory {
  title: string;
  imageUrl: string | null;
  imagePrompt: string;
  keyPointsJson: string;
  difficulty: Difficulty;
  category: string;
  source: string;
}
export interface GenOpenQuestion {
  question: string;
  idealAnswer: string;
  tipsJson: string;
  category: string;
  difficulty: Difficulty;
  source: string;
}

const SOURCE = "generated";

/** Build a sentence string from parts, capitalize, and add a period. */
function buildSentence(parts: string[]): string {
  const joined = parts.filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  return capitalize(joined) + ".";
}

function difficultyForLength(words: number): Difficulty {
  if (words <= 6) return "beginner";
  if (words <= 10) return "intermediate";
  if (words <= 15) return "advanced";
  return "native";
}

// ─────────────────────────── Repeat sentences ─────────────────────────────

export function generateRepeatSentences(count: number, only?: Difficulty): GenRepeat[] {
  const out: GenRepeat[] = [];
  const seen = new Set<string>();
  let guard = 0;
  const maxGuard = count * 40 + 500;

  while (out.length < count && guard < maxGuard) {
    guard++;
    const tier = only ?? sample(["beginner", "intermediate", "advanced", "native"] as Difficulty[]);
    let text = "";

    if (tier === "beginner") {
      text = buildSentence([sample(SUBJECTS), sample(VERBS_PAST), sample(OBJECTS)]);
    } else if (tier === "intermediate") {
      text = buildSentence([sample(SUBJECTS), sample(VERBS_PAST), sample(OBJECTS), sample(TIME_PHRASES)]);
    } else if (tier === "advanced") {
      text = buildSentence([
        sample(SUBJECTS),
        sample(VERBS_PAST),
        sample(OBJECTS),
        sample(PLACES),
        sample(TIME_PHRASES),
      ]);
    } else {
      text = buildSentence([
        sample(SUBJECTS),
        sample(VERBS_PAST),
        sample(OBJECTS),
        sample(PLACES),
        "because the",
        sample(NOUNS),
        "was particularly",
        sample(ADJECTIVES),
      ]);
    }

    const key = text.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ text, difficulty: tier, wordCount: wordCount(text), category: "general", source: SOURCE });
  }
  return out;
}

// ─────────────────────────── Sentence builds ──────────────────────────────

/** Turn a correct sentence into scrambled tokens (Versant style). */
export function scrambleSentence(sentence: string): { tokens: string[] } {
  // Drop trailing punctuation, split into words.
  const clean = sentence.replace(/[.?!]+$/g, "");
  const raw = clean.split(/\s+/).filter(Boolean);
  // Lowercase the first word (was only capitalized for sentence position),
  // but preserve the pronoun "I".
  const normalized = raw.map((w, i) => {
    if (w === "I") return w;
    if (i === 0) return w.charAt(0).toLowerCase() + w.slice(1);
    return w;
  });
  // Shuffle until order differs (short sentences may collide).
  let tokens = shuffle(normalized);
  let tries = 0;
  while (tokens.join(" ") === normalized.join(" ") && tries < 10 && normalized.length > 1) {
    tokens = shuffle(normalized);
    tries++;
  }
  return { tokens };
}

export function generateSentenceBuilds(count: number, only?: Difficulty): GenSentenceBuild[] {
  // Source sentences from the repeat generator (intermediate+ read best here).
  const tiers: Difficulty[] = only ? [only] : ["intermediate", "advanced", "native"];
  const out: GenSentenceBuild[] = [];
  const seen = new Set<string>();
  let guard = 0;

  while (out.length < count && guard < count * 40 + 500) {
    guard++;
    const tier = sample(tiers);
    const [src] = generateRepeatSentences(1, tier);
    if (!src) continue;
    const key = src.text.toLowerCase();
    if (seen.has(key)) continue;
    // Require at least 4 words so reordering is meaningful.
    if (src.wordCount < 4) continue;
    seen.add(key);
    const { tokens } = scrambleSentence(src.text);
    out.push({
      correctSentence: src.text,
      scrambledJson: JSON.stringify(tokens),
      difficulty: tier,
      category: "general",
      source: SOURCE,
    });
  }
  return out;
}

// ─────────────────────────── Short answers ────────────────────────────────

export function generateShortAnswers(count: number): GenShortAnswer[] {
  const pool: GenShortAnswer[] = [];

  for (const f of COLOR_FACTS) {
    pool.push({
      question: `What color is ${f.thing}?`,
      acceptableAnswersJson: JSON.stringify([f.color, `it is ${f.color}`, `it's ${f.color}`]),
      category: "colors",
      difficulty: "beginner",
      source: SOURCE,
    });
  }
  for (const f of COUNT_FACTS) {
    pool.push({
      question: f.question,
      acceptableAnswersJson: JSON.stringify([f.answer, f.answer.replace(/-/g, " ")]),
      category: "numbers",
      difficulty: "beginner",
      source: SOURCE,
    });
  }
  for (const f of SIMPLE_FACTS) {
    pool.push({
      question: f.question,
      acceptableAnswersJson: JSON.stringify(f.answers),
      category: "everyday",
      difficulty: "beginner",
      source: SOURCE,
    });
  }

  // Opposite / antonym questions add scale.
  const opposites: [string, string][] = [
    ["hot", "cold"], ["big", "small"], ["fast", "slow"], ["happy", "sad"],
    ["up", "down"], ["open", "closed"], ["light", "dark"], ["full", "empty"],
    ["near", "far"], ["young", "old"], ["high", "low"], ["clean", "dirty"],
  ];
  for (const [a, b] of opposites) {
    pool.push({
      question: `What is the opposite of "${a}"?`,
      acceptableAnswersJson: JSON.stringify([b, `the opposite is ${b}`]),
      category: "opposites",
      difficulty: "beginner",
      source: SOURCE,
    });
  }

  const shuffled = shuffle(pool);
  if (count >= shuffled.length) return shuffled;
  return shuffled.slice(0, count);
}

// ─────────────────────────── Reading passages ─────────────────────────────

export function generateReadingPassages(count: number, only?: Difficulty): GenReading[] {
  const out: GenReading[] = [];
  const topics = ["work", "travel", "science", "daily life", "nature", "technology"];

  for (let i = 0; i < count; i++) {
    const tier = only ?? sample(["beginner", "intermediate", "advanced", "native"] as Difficulty[]);
    const sentenceCount = tier === "beginner" ? 3 : tier === "intermediate" ? 4 : 5;
    const sents = generateRepeatSentences(sentenceCount, tier).map((s) => s.text);
    if (sents.length === 0) continue;
    const text = sents.join(" ");
    const topic = sample(topics);
    out.push({
      title: `${capitalize(topic)} — Passage ${i + 1}`,
      text,
      difficulty: tier,
      wordCount: wordCount(text),
      category: topic,
      source: SOURCE,
    });
  }
  return out;
}

// ─────────────────────────── Story prompts ────────────────────────────────

const STORY_COMPLICATIONS = [
  "but something unexpected happens along the way",
  "and learns an important lesson",
  "while trying to stay calm under pressure",
  "and meets someone who changes their plans",
];

export function generateStoryPrompts(count: number): GenStory[] {
  const out: GenStory[] = [];
  const seen = new Set<string>();
  let guard = 0;

  while (out.length < count && guard < count * 30 + 500) {
    guard++;
    const character = sample(STORY_CHARACTERS);
    const event = sample(STORY_EVENTS);
    const setting = sample(STORY_SETTINGS);
    const complication = sample(STORY_COMPLICATIONS);
    const imagePrompt = `At ${setting}, ${character} ${event}, ${complication}.`;
    const key = imagePrompt.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      title: `${capitalize(setting)}`,
      imageUrl: null,
      imagePrompt,
      keyPointsJson: JSON.stringify([
        `Who: ${character}`,
        `Where: ${setting}`,
        `What happens: ${event}`,
        `How it ends: ${complication}`,
      ]),
      difficulty: "intermediate",
      category: "everyday",
      source: SOURCE,
    });
  }
  return out;
}

// ─────────────────────────── Open questions ───────────────────────────────

const OPEN_FRAMINGS = ["Describe", "Tell me about", "Talk about", "Explain"];

export function generateOpenQuestions(count: number): GenOpenQuestion[] {
  const out: GenOpenQuestion[] = [];
  const seen = new Set<string>();
  for (const t of OPEN_QUESTION_TOPICS) {
    for (const framing of OPEN_FRAMINGS) {
      const question = framing === "Explain" ? `Explain why ${t.topic} matters to you.` : `${framing} ${t.topic}.`;
      const key = question.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        question,
        idealAnswer: buildIdealOpenAnswer(t.topic),
        tipsJson: JSON.stringify([
          "Open with a clear topic sentence.",
          "Give two or three specific details or examples.",
          "Use connective words (because, however, for example).",
          "Finish with a short concluding thought.",
        ]),
        category: "personal",
        difficulty: "intermediate",
        source: SOURCE,
      });
      if (out.length >= count) return out;
    }
  }
  return out;
}

function buildIdealOpenAnswer(topic: string): string {
  return (
    `When I think about ${topic}, a few things stand out to me. ` +
    `First, it is meaningful because it connects to my everyday experience and my goals. ` +
    `For example, I can describe specific details that make it memorable and explain how they affect me. ` +
    `Overall, ${topic} is something I value, and I would happily talk about it for several minutes with concrete examples.`
  );
}

/** Helper to fan out an exact count across difficulties for batch jobs. */
export function generateBatch(type: string, count: number, difficulty?: Difficulty) {
  const d = difficulty as Maybe<Difficulty>;
  switch (type) {
    case "repeat":
      return generateRepeatSentences(count, d);
    case "sentence_build":
      return generateSentenceBuilds(count, d);
    case "short_answer":
      return generateShortAnswers(count);
    case "reading":
      return generateReadingPassages(count, d);
    case "story":
      return generateStoryPrompts(count);
    case "open_question":
      return generateOpenQuestions(count);
    default:
      return [];
  }
}
