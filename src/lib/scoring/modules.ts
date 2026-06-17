import { clamp, round, normalizeText, tokenize, wordCount } from "@/lib/utils";
import type { ScoreBreakdown, SpeechSegment } from "@/types";
import { compareTexts, lexicalDiversity, sentenceCount, similarity } from "./text";
import { analyzePronunciation } from "./pronunciation";
import { computeFluencyMetrics, scoreFluency } from "./fluency";

// ───────────────────────────── Reading ────────────────────────────────────

export function scoreReading(args: {
  expected: string;
  transcript: string;
  durationSec: number;
  segments?: SpeechSegment[];
}): ScoreBreakdown {
  const { expected, transcript, durationSec, segments } = args;
  const cmp = compareTexts(expected, transcript);
  const pron = analyzePronunciation({ transcript, durationSec, segments, expected });
  const fl = computeFluencyMetrics(transcript, durationSec, segments);
  const flScore = scoreFluency(fl);

  const accuracy = cmp.accuracy;
  const overall = clamp(round(accuracy * 0.4 + pron.overall * 0.35 + flScore.score * 0.25), 0, 100);

  const feedback: string[] = [];
  feedback.push(`Reading accuracy: ${accuracy}% (${cmp.correctCount}/${cmp.expectedCount} words).`);
  feedback.push(`Reading speed: ${fl.wpm} WPM.`);
  if (cmp.missing.length) feedback.push(`Missed words: ${cmp.missing.slice(0, 8).join(", ")}.`);
  feedback.push(...pron.suggestions.slice(0, 2));

  return {
    overall,
    accuracy,
    pronunciation: pron.overall,
    fluency: flScore.score,
    feedback,
    words: cmp.words,
  };
}

// ─────────────────────────── Repeat sentence ──────────────────────────────

export function scoreRepeat(args: { expected: string; transcript: string; durationSec?: number }): ScoreBreakdown {
  const { expected, transcript, durationSec = 0 } = args;
  const cmp = compareTexts(expected, transcript);

  // Grammar preservation: did the word order of the matched words stay intact?
  const expTokens = tokenize(expected);
  const actTokens = tokenize(transcript);
  const orderScore = longestCommonSubsequenceRatio(expTokens, actTokens) * 100;

  const pron = durationSec > 0 ? analyzePronunciation({ transcript, durationSec, expected }) : null;

  const accuracy = cmp.accuracy;
  const grammar = clamp(round(orderScore), 0, 100);
  const pronunciation = pron ? pron.overall : clamp(round(accuracy * 0.9), 0, 100);
  const overall = clamp(round(accuracy * 0.55 + grammar * 0.25 + pronunciation * 0.2), 0, 100);

  const feedback: string[] = [];
  feedback.push(`You repeated ${cmp.correctCount} of ${cmp.expectedCount} words correctly.`);
  if (cmp.missing.length) feedback.push(`Missing: ${cmp.missing.slice(0, 6).join(", ")}.`);
  if (cmp.extra.length) feedback.push(`Extra words: ${cmp.extra.slice(0, 6).join(", ")}.`);
  if (grammar < 80) feedback.push("Try to preserve the exact word order of the original sentence.");
  if (accuracy === 100) feedback.push("Perfect repetition! 🎯");

  return { overall, accuracy, grammar, pronunciation, completeness: accuracy, feedback, words: cmp.words };
}

// ─────────────────────────── Short answer ─────────────────────────────────

export function scoreShortAnswer(args: {
  acceptableAnswers: string[];
  transcript: string;
  responseTimeSec: number;
}): ScoreBreakdown {
  const { acceptableAnswers, transcript, responseTimeSec } = args;
  const normResp = normalizeText(transcript);
  const respTokens = new Set(tokenize(transcript));

  let correctness = 0;
  for (const ans of acceptableAnswers) {
    const normAns = normalizeText(ans);
    if (!normAns) continue;
    if (normResp.includes(normAns)) {
      correctness = 100;
      break;
    }
    // token overlap fallback
    const ansTokens = tokenize(ans);
    const overlap = ansTokens.filter((t) => respTokens.has(t)).length;
    if (ansTokens.length > 0) {
      correctness = Math.max(correctness, round((overlap / ansTokens.length) * 100));
    }
  }

  // Response speed: ideal ≤ 4s, degrade after.
  let speed = 100;
  if (responseTimeSec > 4) speed = clamp(round(100 - (responseTimeSec - 4) * 8), 20, 100);

  const overall = clamp(round(correctness * 0.75 + speed * 0.25), 0, 100);
  const feedback: string[] = [];
  feedback.push(correctness >= 80 ? "Correct answer ✓" : correctness > 0 ? "Partially correct." : "That doesn't match the expected answer.");
  feedback.push(`Response time: ${round(responseTimeSec, 1)}s.`);
  if (responseTimeSec > 6) feedback.push("Try to answer more quickly — short answers reward fast recall.");

  return { overall, accuracy: correctness, completeness: correctness, feedback };
}

// ────────────────────────── Sentence build ────────────────────────────────

export function scoreSentenceBuild(args: { correct: string; submitted: string | string[] }): ScoreBreakdown {
  const { correct } = args;
  const submittedText = Array.isArray(args.submitted) ? args.submitted.join(" ") : args.submitted;
  const correctTokens = tokenize(correct);
  const submittedTokens = tokenize(submittedText);

  const exact = correctTokens.join(" ") === submittedTokens.join(" ");
  // Word order accuracy: position-by-position match over the longer length.
  const maxLen = Math.max(correctTokens.length, submittedTokens.length, 1);
  let positional = 0;
  for (let i = 0; i < Math.min(correctTokens.length, submittedTokens.length); i++) {
    if (correctTokens[i] === submittedTokens[i]) positional++;
  }
  const wordOrder = clamp(round((positional / maxLen) * 100), 0, 100);
  const lcs = longestCommonSubsequenceRatio(correctTokens, submittedTokens) * 100;

  // Did they use exactly the right words (multiset), ignoring order?
  const sameWords = sameMultiset(correctTokens, submittedTokens);
  const grammar = exact ? 100 : clamp(round(lcs), 0, 100);
  const accuracy = exact ? 100 : clamp(round(wordOrder * 0.6 + lcs * 0.4), 0, 100);
  const overall = clamp(round(accuracy * 0.6 + grammar * 0.4), 0, 100);

  const feedback: string[] = [];
  if (exact) feedback.push("Perfect — correct sentence! ✅");
  else {
    feedback.push(`Correct sentence: "${correct}"`);
    if (!sameWords) feedback.push("Use every word provided exactly once.");
    else feedback.push("Right words — focus on the correct order.");
  }

  return { overall, accuracy, grammar, completeness: sameWords ? 100 : 60, feedback };
}

// ───────────────────────── Story retelling ────────────────────────────────

export function scoreStory(args: {
  transcript: string;
  durationSec: number;
  keyPoints?: string[];
  segments?: SpeechSegment[];
}): ScoreBreakdown {
  const { transcript, durationSec, keyPoints = [], segments } = args;
  const words = wordCount(transcript);
  const sents = sentenceCount(transcript);
  const diversity = lexicalDiversity(transcript);
  const fl = computeFluencyMetrics(transcript, durationSec, segments);
  const flScore = scoreFluency(fl);
  const pron = analyzePronunciation({ transcript, durationSec, segments });

  // Structure: did they cover key narrative beats + speak in multiple sentences?
  let coverage = 0;
  if (keyPoints.length) {
    const normResp = normalizeText(transcript);
    let hit = 0;
    for (const kp of keyPoints) {
      const keyTerms = tokenize(kp).filter((t) => t.length > 3);
      const matched = keyTerms.filter((t) => normResp.includes(t)).length;
      if (keyTerms.length && matched / keyTerms.length >= 0.4) hit++;
    }
    coverage = round((hit / keyPoints.length) * 100);
  } else {
    coverage = clamp(round((sents / 4) * 100), 0, 100);
  }
  const structure = clamp(round(coverage * 0.6 + clamp((sents / 5) * 100, 0, 100) * 0.4), 0, 100);

  // Vocabulary richness.
  const vocabulary = clamp(round(diversity * 0.7 + clamp((words / 80) * 100, 0, 100) * 0.3), 0, 100);

  // Grammar proxy: reasonable avg sentence length + low repetition.
  const avgLen = sents ? words / sents : words;
  const grammar = clamp(round(100 - Math.abs(13 - avgLen) * 4), 30, 100);

  // Confidence: spoke for enough time, decent pace, few fillers.
  const durationScore = clamp(round((Math.min(durationSec, 60) / 45) * 100), 0, 100);
  const confidence = clamp(round(durationScore * 0.5 + flScore.score * 0.3 + (100 - Math.min(pron.fillerCount, 10) * 8) * 0.2), 0, 100);

  const overall = clamp(
    round(structure * 0.25 + vocabulary * 0.2 + grammar * 0.2 + flScore.score * 0.2 + confidence * 0.15),
    0,
    100,
  );

  const feedback: string[] = [];
  feedback.push(`You spoke for ${round(durationSec)}s using ${words} words across ~${sents} sentences.`);
  if (keyPoints.length) feedback.push(`Story coverage: ${coverage}% of the key points.`);
  if (vocabulary < 60) feedback.push("Use more varied vocabulary and descriptive words.");
  if (structure < 60) feedback.push("Give your retelling a clear beginning, middle, and end.");
  if (durationSec < 25) feedback.push("Try to use more of the available time to develop the story.");
  feedback.push(...flScore.feedback.slice(0, 1));

  return {
    overall,
    fluency: flScore.score,
    vocabulary,
    grammar,
    pronunciation: pron.overall,
    completeness: structure,
    feedback,
  };
}

// ───────────────────────── Open question ──────────────────────────────────

export function scoreOpenQuestion(args: {
  transcript: string;
  durationSec: number;
  segments?: SpeechSegment[];
}): ScoreBreakdown {
  const { transcript, durationSec, segments } = args;
  const words = wordCount(transcript);
  const sents = sentenceCount(transcript);
  const diversity = lexicalDiversity(transcript);
  const fl = computeFluencyMetrics(transcript, durationSec, segments);
  const flScore = scoreFluency(fl);
  const pron = analyzePronunciation({ transcript, durationSec, segments });

  const avgLen = sents ? words / sents : words;
  // Sentence complexity: longer, varied sentences + connectives.
  const connectives = ["because", "however", "although", "therefore", "for example", "such as", "in addition", "while", "since", "so that"];
  const lower = ` ${normalizeText(transcript)} `;
  const connectiveHits = connectives.filter((c) => lower.includes(` ${c} `)).length;
  const complexity = clamp(round(clamp((avgLen / 16) * 100, 0, 100) * 0.6 + Math.min(connectiveHits, 5) * 8), 0, 100);

  const vocabulary = clamp(round(diversity * 0.7 + clamp((words / 90) * 100, 0, 100) * 0.3), 0, 100);
  const grammar = clamp(round(100 - Math.abs(14 - avgLen) * 3.5), 30, 100);
  const durationScore = clamp(round((Math.min(durationSec, 60) / 40) * 100), 0, 100);

  const overall = clamp(
    round(complexity * 0.25 + vocabulary * 0.25 + grammar * 0.2 + flScore.score * 0.2 + durationScore * 0.1),
    0,
    100,
  );

  const feedback: string[] = [];
  feedback.push(`Spoke ${words} words in ${round(durationSec)}s (${fl.wpm} WPM).`);
  if (connectiveHits < 2) feedback.push("Use linking words (because, however, for example) to build complex sentences.");
  if (vocabulary < 60) feedback.push("Bring in richer, more precise vocabulary.");
  if (durationSec < 25) feedback.push("Develop your answer further — aim for at least 30–40 seconds.");
  feedback.push(...flScore.feedback.slice(0, 1));

  return { overall, fluency: flScore.score, vocabulary, grammar, pronunciation: pron.overall, completeness: durationScore, feedback };
}

// ───────────────────────────── helpers ────────────────────────────────────

function longestCommonSubsequenceRatio(a: string[], b: string[]): number {
  const m = a.length;
  const n = b.length;
  if (m === 0 || n === 0) return 0;
  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = a[i - 1] === b[j - 1] ? dp[i - 1][j - 1] + 1 : Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[m][n] / Math.max(m, n);
}

function sameMultiset(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const count = new Map<string, number>();
  for (const x of a) count.set(x, (count.get(x) ?? 0) + 1);
  for (const y of b) {
    const c = count.get(y);
    if (!c) return false;
    count.set(y, c - 1);
  }
  return true;
}

// Re-export for callers that want raw similarity.
export { similarity };
