import { clamp, round, tokenize, wordCount } from "@/lib/utils";
import { FILLER_WORDS, PROBLEM_SOUNDS } from "@/lib/constants";
import { compareTexts, detectRepeatedWords } from "./text";
import type { PronunciationAnalysis, SpeechSegment } from "@/types";

const LONG_PAUSE_MS = 1000;

/** Count filler words/phrases in a transcript. */
export function detectFillers(transcript: string): { word: string; count: number }[] {
  const lower = ` ${transcript.toLowerCase().replace(/[^\p{L}\s']/gu, " ").replace(/\s+/g, " ")} `;
  const found: { word: string; count: number }[] = [];
  for (const filler of FILLER_WORDS) {
    // Word-boundary-ish match using padded spaces.
    const needle = ` ${filler} `;
    let count = 0;
    let idx = lower.indexOf(needle);
    while (idx !== -1) {
      count++;
      idx = lower.indexOf(needle, idx + 1);
    }
    if (count > 0) found.push({ word: filler, count });
  }
  return found.sort((a, b) => b.count - a.count);
}

interface AnalyzeInput {
  transcript: string;
  durationSec: number;
  segments?: SpeechSegment[];
  /** Optional reference text (reading/repeat) for word-level pronunciation. */
  expected?: string;
}

/** Full pronunciation analysis → report + 0–100 score. */
export function analyzePronunciation(input: AnalyzeInput): PronunciationAnalysis {
  const { transcript, durationSec, segments, expected } = input;
  const words = wordCount(transcript);
  const safeDuration = Math.max(durationSec, 0.1);
  const speechRate = round((words / safeDuration) * 60);

  // Pauses from segment timing.
  const pauses: number[] = [];
  if (segments && segments.length > 1) {
    for (let i = 1; i < segments.length; i++) {
      const gap = segments[i].startMs - segments[i - 1].endMs;
      if (gap > 150) pauses.push(gap);
    }
  }
  const pauseCount = pauses.length;
  const longPauses = pauses.filter((p) => p >= LONG_PAUSE_MS).length;
  const avgPauseMs = pauses.length ? round(pauses.reduce((a, b) => a + b, 0) / pauses.length) : 0;

  // Fillers.
  const fillers = detectFillers(transcript);
  const fillerCount = fillers.reduce((a, f) => a + f.count, 0);

  // Word-level problems (only meaningful when a reference exists).
  const problemWords: { word: string; issue: string; suggestion: string }[] = [];
  const problemSoundSet = new Set<string>();

  if (expected) {
    const cmp = compareTexts(expected, transcript);
    for (const w of cmp.words) {
      if (w.status === "mispronounced" || w.status === "substituted") {
        const target = w.expected || w.word;
        problemWords.push({
          word: target,
          issue: w.status === "mispronounced" ? "Likely mispronounced" : "Said a different word",
          suggestion: `Practice "${target}" slowly, syllable by syllable.`,
        });
        for (const sound of PROBLEM_SOUNDS) {
          if (target.toLowerCase().includes(sound)) problemSoundSet.add(sound);
        }
      } else if (w.status === "missing") {
        problemWords.push({
          word: w.word,
          issue: "Omitted",
          suggestion: `Don't skip "${w.word}" — include every word.`,
        });
      }
    }
  }

  // Repeated words → hesitation.
  const repeats = detectRepeatedWords(transcript);

  // Suggestions.
  const suggestions: string[] = [];
  if (fillerCount > 0) {
    const top = fillers.slice(0, 3).map((f) => `"${f.word}"`).join(", ");
    suggestions.push(`Reduce filler words (${top}). Pause silently instead of using fillers.`);
  }
  if (longPauses > 1) suggestions.push("Work on reducing long hesitation pauses between words.");
  if (repeats.length > 0) suggestions.push("Avoid repeating words — it signals hesitation.");
  if (problemSoundSet.size > 0) {
    suggestions.push(`Focus on these sounds: ${Array.from(problemSoundSet).join(", ")}.`);
  }
  if (speechRate < 90) suggestions.push("Increase your speaking pace slightly for better flow.");
  if (speechRate > 190) suggestions.push("Slow down a little to keep each word clear.");
  if (suggestions.length === 0) suggestions.push("Clear pronunciation — keep practicing to stay sharp!");

  // Score: start at 100, subtract penalties.
  let score = 100;
  score -= Math.min(fillerCount, 10) * 3; // up to -30
  score -= Math.min(longPauses, 8) * 4; // up to -32
  score -= Math.min(repeats.length, 6) * 3;
  score -= Math.min(problemWords.length, 12) * 3;
  if (speechRate < 80 || speechRate > 200) score -= 8;
  score = clamp(round(score), 0, 100);

  return {
    speechRate,
    pauseCount,
    longPauses,
    avgPauseMs,
    fillerCount,
    fillers,
    problemWords: problemWords.slice(0, 12),
    problemSounds: Array.from(problemSoundSet),
    suggestions,
    overall: score,
  };
}
