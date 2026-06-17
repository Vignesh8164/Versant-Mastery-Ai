import type { ModuleId, Difficulty, Skill } from "@/lib/constants";

export type { ModuleId, Difficulty, Skill };

/** Authenticated user shape exposed to the client (no password hash). */
export interface SafeUser {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  targetScore: number | null;
  nativeLanguage: string | null;
}

/** Generic scoring breakdown returned by the scoring engine. */
export interface ScoreBreakdown {
  overall: number;
  fluency?: number;
  pronunciation?: number;
  vocabulary?: number;
  grammar?: number;
  accuracy?: number;
  completeness?: number;
  /** Human-readable feedback lines shown to the user. */
  feedback: string[];
  /** Optional per-word annotations for highlighting. */
  words?: WordFeedback[];
}

export interface WordFeedback {
  word: string;
  status: "correct" | "missing" | "extra" | "mispronounced" | "substituted";
  expected?: string;
  note?: string;
}

/** Pronunciation analysis result. */
export interface PronunciationAnalysis {
  speechRate: number; // words per minute
  pauseCount: number;
  longPauses: number;
  avgPauseMs: number;
  fillerCount: number;
  fillers: { word: string; count: number }[];
  problemWords: { word: string; issue: string; suggestion: string }[];
  problemSounds: string[];
  suggestions: string[];
  overall: number;
}

/** Fluency metrics for the fluency coach. */
export interface FluencyMetrics {
  wpm: number;
  avgPauseLengthMs: number;
  longPauses: number;
  fillerRate: number; // fillers per 100 words
  consistency: number; // 0–100, how even the pacing is
  durationSec: number;
}

/** A single segment of recognized speech with timing (from the recorder). */
export interface SpeechSegment {
  text: string;
  startMs: number;
  endMs: number;
}

/** Result returned by speech recognition hooks. */
export interface RecognitionResult {
  transcript: string;
  segments: SpeechSegment[];
  durationMs: number;
  engine: "whisper" | "browser";
}

export interface OllamaModel {
  name: string;
  size?: number;
  family?: string;
  parameterSize?: string;
  modifiedAt?: string;
}

export interface OllamaStatus {
  available: boolean;
  baseUrl: string;
  models: OllamaModel[];
  error?: string;
}

/** A scheduled item inside a daily practice plan. */
export interface PlanItem {
  module: ModuleId;
  minutes: number;
  reason: string;
}

export interface DashboardSummary {
  xp: number;
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  currentStreak: number;
  longestStreak: number;
  totalSessions: number;
  totalPracticeMinutes: number;
  skills: Record<Skill, number>;
  avgOverall: number;
  recentScores: { date: string; overall: number; module: string }[];
}
