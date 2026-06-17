/** Shared, app-wide constants and enum-like unions. */

export const MODULES = [
  "reading",
  "repeat",
  "short_answer",
  "sentence_build",
  "story",
  "open_question",
  "vocabulary",
] as const;
export type ModuleId = (typeof MODULES)[number];

export const MODULE_META: Record<
  ModuleId,
  { label: string; short: string; description: string; icon: string; href: string; color: string }
> = {
  reading: {
    label: "Reading Practice",
    short: "Reading",
    description: "Read passages aloud and get pronunciation, speed & fluency feedback.",
    icon: "BookOpen",
    href: "/practice/reading",
    color: "text-sky-500",
  },
  repeat: {
    label: "Repeat Sentence",
    short: "Repeat",
    description: "Listen to a sentence and repeat it. Measures listening & accuracy.",
    icon: "Repeat2",
    href: "/practice/repeat",
    color: "text-violet-500",
  },
  short_answer: {
    label: "Short Answer",
    short: "Short Answer",
    description: "Answer quick factual questions for correctness and response speed.",
    icon: "MessageCircleQuestion",
    href: "/practice/short-answer",
    color: "text-emerald-500",
  },
  sentence_build: {
    label: "Sentence Builds",
    short: "Sentence Build",
    description: "Reorder scrambled words into a correct sentence. Grammar & word order.",
    icon: "Blocks",
    href: "/practice/sentence-build",
    color: "text-amber-500",
  },
  story: {
    label: "Story Retelling",
    short: "Story",
    description: "Study an image, then retell the story. Structure, vocabulary & fluency.",
    icon: "Image",
    href: "/practice/story",
    color: "text-rose-500",
  },
  open_question: {
    label: "Open Questions",
    short: "Open Q",
    description: "Answer open-ended prompts. Complexity, richness & fluency.",
    icon: "MessageSquareText",
    href: "/practice/open-question",
    color: "text-fuchsia-500",
  },
  vocabulary: {
    label: "Vocabulary Trainer",
    short: "Vocabulary",
    description: "Daily words, flashcards, synonyms & usage. Build your lexicon.",
    icon: "GraduationCap",
    href: "/vocabulary",
    color: "text-cyan-500",
  },
};

export const DIFFICULTIES = ["beginner", "intermediate", "advanced", "native"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DIFFICULTY_META: Record<Difficulty, { label: string; color: string }> = {
  beginner: { label: "Beginner", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
  intermediate: { label: "Intermediate", color: "bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300" },
  advanced: { label: "Advanced", color: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
  native: { label: "Native", color: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300" },
};

/** Skills tracked across the app (used in analytics & stats). */
export const SKILLS = [
  "fluency",
  "pronunciation",
  "vocabulary",
  "sentenceMastery",
  "listening",
] as const;
export type Skill = (typeof SKILLS)[number];

export const SKILL_LABELS: Record<Skill, string> = {
  fluency: "Fluency",
  pronunciation: "Pronunciation",
  vocabulary: "Vocabulary",
  sentenceMastery: "Sentence Mastery",
  listening: "Listening",
};

/** Common English filler words/phrases used by the pronunciation engine. */
export const FILLER_WORDS = [
  "um",
  "uh",
  "uhm",
  "erm",
  "er",
  "ah",
  "like",
  "you know",
  "i mean",
  "sort of",
  "kind of",
  "basically",
  "actually",
  "literally",
  "so yeah",
  "hmm",
] as const;

/** Sounds non-native speakers commonly struggle with (used in reports). */
export const PROBLEM_SOUNDS = ["th", "v", "w", "r", "l", "z", "sh", "ch", "ng"] as const;

/** XP needed to reach each level uses a smooth curve. Level 1 starts at 0 XP. */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  // Quadratic-ish growth: level 2 = 100xp, 3 = 250, 4 = 450, ...
  return Math.round(50 * (level - 1) * level);
}

export function levelForXp(xp: number): { level: number; xpIntoLevel: number; xpForNext: number } {
  let level = 1;
  while (xpForLevel(level + 1) <= xp) level++;
  const base = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, xpIntoLevel: xp - base, xpForNext: next - base };
}

/** XP awarded per completed practice attempt, scaled by score. */
export function xpForAttempt(score: number): number {
  return Math.round(10 + (clampScore(score) / 100) * 20);
}

function clampScore(s: number): number {
  return Math.min(100, Math.max(0, s));
}

/** Mock test blueprint matching real Versant section structure. */
export const MOCK_TEST_BLUEPRINT = [
  { part: "A", module: "reading", label: "Reading", count: 8, perItemSeconds: 30 },
  { part: "B", module: "repeat", label: "Repeat Sentence", count: 16, perItemSeconds: 20 },
  { part: "C", module: "short_answer", label: "Short Answer", count: 24, perItemSeconds: 15 },
  { part: "D", module: "sentence_build", label: "Sentence Build", count: 10, perItemSeconds: 30 },
  { part: "E", module: "story", label: "Story Retelling", count: 3, perItemSeconds: 90 },
  { part: "F", module: "open_question", label: "Open Questions", count: 2, perItemSeconds: 60 },
] as const;

export const PLAN_DURATIONS = [15, 30, 60] as const;
export type PlanDuration = (typeof PLAN_DURATIONS)[number];
