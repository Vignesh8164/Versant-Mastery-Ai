import { clamp, round, wordCount } from "@/lib/utils";
import type { FluencyMetrics, SpeechSegment } from "@/types";

const LONG_PAUSE_MS = 1000;

/**
 * Compute fluency metrics from a transcript, total duration, and (optionally)
 * timed speech segments. When segments are unavailable (e.g. the browser engine
 * didn't expose timing), pause stats are estimated conservatively.
 */
export function computeFluencyMetrics(
  transcript: string,
  durationSec: number,
  segments?: SpeechSegment[],
): FluencyMetrics {
  const words = wordCount(transcript);
  const safeDuration = Math.max(durationSec, 0.1);
  const wpm = round((words / safeDuration) * 60);

  let pauses: number[] = [];
  if (segments && segments.length > 1) {
    for (let i = 1; i < segments.length; i++) {
      const gap = segments[i].startMs - segments[i - 1].endMs;
      if (gap > 150) pauses.push(gap);
    }
  }

  const longPauses = pauses.filter((p) => p >= LONG_PAUSE_MS).length;
  const avgPauseLengthMs = pauses.length ? round(pauses.reduce((a, b) => a + b, 0) / pauses.length) : 0;

  // Consistency: lower variance in pause length → more consistent pacing.
  let consistency: number;
  if (pauses.length > 1) {
    const mean = avgPauseLengthMs;
    const variance = pauses.reduce((a, b) => a + (b - mean) ** 2, 0) / pauses.length;
    const stdev = Math.sqrt(variance);
    consistency = clamp(round(100 - (stdev / 1000) * 50), 0, 100);
  } else {
    // No timing data: infer from how close WPM is to a natural 110–160 band.
    consistency = clamp(round(100 - Math.abs(135 - wpm) * 0.6), 30, 100);
  }

  const fillerRate = 0; // filled in by the pronunciation analyzer; kept for completeness

  return {
    wpm,
    avgPauseLengthMs,
    longPauses,
    fillerRate,
    consistency,
    durationSec: round(safeDuration, 1),
  };
}

/**
 * Convert fluency metrics into a 0–100 score with feedback.
 * Natural conversational speech sits around 120–160 WPM; both rushing and
 * dragging are penalized.
 */
export function scoreFluency(metrics: FluencyMetrics): { score: number; feedback: string[] } {
  const feedback: string[] = [];

  // WPM component (0–100): peak band 120–160.
  let wpmScore: number;
  const { wpm } = metrics;
  if (wpm >= 120 && wpm <= 160) {
    wpmScore = 100;
  } else if (wpm < 120) {
    wpmScore = clamp(round(100 - (120 - wpm) * 1.1), 20, 100);
    if (wpm < 90) feedback.push("Try to speak a little faster and more continuously.");
  } else {
    wpmScore = clamp(round(100 - (wpm - 160) * 1.0), 20, 100);
    if (wpm > 190) feedback.push("You're speaking quite fast — slow down slightly for clarity.");
  }

  // Pause component.
  let pauseScore = 100;
  if (metrics.longPauses > 0) {
    pauseScore = clamp(100 - metrics.longPauses * 12, 30, 100);
    feedback.push(`Detected ${metrics.longPauses} long pause${metrics.longPauses > 1 ? "s" : ""} — aim for smoother delivery.`);
  }

  const score = clamp(round(wpmScore * 0.55 + pauseScore * 0.2 + metrics.consistency * 0.25), 0, 100);

  if (feedback.length === 0) feedback.push("Great, even pacing — your delivery sounds fluent.");
  return { score, feedback };
}

/** Weekly aggregation helper used by the fluency coach. */
export function summarizeFluencyTrend(
  points: { date: string; wpm: number; score: number }[],
): { avgWpm: number; avgScore: number; trend: "up" | "down" | "flat" } {
  if (points.length === 0) return { avgWpm: 0, avgScore: 0, trend: "flat" };
  const avgWpm = round(points.reduce((a, p) => a + p.wpm, 0) / points.length);
  const avgScore = round(points.reduce((a, p) => a + p.score, 0) / points.length);
  const firstHalf = points.slice(0, Math.ceil(points.length / 2));
  const secondHalf = points.slice(Math.ceil(points.length / 2));
  const avg = (arr: typeof points) => (arr.length ? arr.reduce((a, p) => a + p.score, 0) / arr.length : 0);
  const diff = avg(secondHalf) - avg(firstHalf);
  const trend = diff > 3 ? "up" : diff < -3 ? "down" : "flat";
  return { avgWpm, avgScore, trend };
}
