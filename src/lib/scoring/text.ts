import { normalizeText, tokenize, clamp, round } from "@/lib/utils";
import type { WordFeedback } from "@/types";

/** Classic character-level Levenshtein distance. */
export function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/** Similarity ratio in [0,1] between two strings. */
export function similarity(a: string, b: string): number {
  const la = a.length;
  const lb = b.length;
  if (la === 0 && lb === 0) return 1;
  const dist = levenshtein(a, b);
  return 1 - dist / Math.max(la, lb);
}

type Op = { type: "match" | "sub" | "del" | "ins"; expected?: string; actual?: string };

/** Token-level alignment using edit distance with backtrace. */
export function alignTokens(expected: string[], actual: string[]): Op[] {
  const m = expected.length;
  const n = actual.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = expected[i - 1] === actual[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  // Backtrace
  const ops: Op[] = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && expected[i - 1] === actual[j - 1]) {
      ops.push({ type: "match", expected: expected[i - 1], actual: actual[j - 1] });
      i--;
      j--;
    } else if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + 1) {
      ops.push({ type: "sub", expected: expected[i - 1], actual: actual[j - 1] });
      i--;
      j--;
    } else if (i > 0 && dp[i][j] === dp[i - 1][j] + 1) {
      ops.push({ type: "del", expected: expected[i - 1] }); // expected word missing from actual
      i--;
    } else {
      ops.push({ type: "ins", actual: actual[j - 1] }); // extra word in actual
      j--;
    }
  }
  return ops.reverse();
}

export interface TextComparison {
  accuracy: number; // 0–100 word-level accuracy
  correctCount: number;
  expectedCount: number;
  missing: string[];
  extra: string[];
  substituted: { expected: string; actual: string }[];
  words: WordFeedback[];
}

/**
 * Compare an expected sentence/passage against a recognized transcript and
 * produce a word-level breakdown used for highlighting & scoring.
 */
export function compareTexts(expected: string, actual: string): TextComparison {
  const exp = tokenize(expected);
  const act = tokenize(actual);
  const ops = alignTokens(exp, act);

  const missing: string[] = [];
  const extra: string[] = [];
  const substituted: { expected: string; actual: string }[] = [];
  const words: WordFeedback[] = [];
  let correct = 0;

  for (const op of ops) {
    if (op.type === "match") {
      correct++;
      words.push({ word: op.expected!, status: "correct" });
    } else if (op.type === "del") {
      missing.push(op.expected!);
      words.push({ word: op.expected!, status: "missing" });
    } else if (op.type === "ins") {
      extra.push(op.actual!);
      words.push({ word: op.actual!, status: "extra" });
    } else {
      // substitution: decide mispronounced (close) vs substituted (different word)
      const close = similarity(op.expected!, op.actual!) >= 0.6;
      substituted.push({ expected: op.expected!, actual: op.actual! });
      words.push({
        word: op.actual!,
        status: close ? "mispronounced" : "substituted",
        expected: op.expected,
        note: close ? "Pronunciation/ending differs" : "Different word",
      });
    }
  }

  const expectedCount = exp.length || 1;
  const accuracy = clamp(round((correct / expectedCount) * 100), 0, 100);
  return { accuracy, correctCount: correct, expectedCount: exp.length, missing, extra, substituted, words };
}

/** Detect repeated words (immediate duplicates) — a hesitation signal. */
export function detectRepeatedWords(text: string): { word: string; index: number }[] {
  const toks = tokenize(text);
  const out: { word: string; index: number }[] = [];
  for (let i = 1; i < toks.length; i++) {
    if (toks[i] === toks[i - 1] && toks[i].length > 1) {
      out.push({ word: toks[i], index: i });
    }
  }
  return out;
}

/** Lexical richness: unique words / total words (type-token ratio), 0–100. */
export function lexicalDiversity(text: string): number {
  const toks = tokenize(text);
  if (toks.length === 0) return 0;
  const unique = new Set(toks).size;
  return clamp(round((unique / toks.length) * 100), 0, 100);
}

/** Approximate sentence count for complexity heuristics. */
export function sentenceCount(text: string): number {
  const parts = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  return Math.max(parts.length, normalizeText(text).length > 0 ? 1 : 0);
}
