import { test } from "node:test";
import assert from "node:assert/strict";
import { compareTexts, detectRepeatedWords, lexicalDiversity } from "@/lib/scoring/text";
import { detectFillers, analyzePronunciation } from "@/lib/scoring/pronunciation";
import { computeFluencyMetrics, scoreFluency } from "@/lib/scoring/fluency";
import { scoreSubmission } from "@/lib/scoring";
import { levelForXp, xpForLevel, xpForAttempt } from "@/lib/constants";

test("compareTexts: perfect match scores 100% accuracy", () => {
  const r = compareTexts("The quick brown fox", "the quick brown fox");
  assert.equal(r.accuracy, 100);
  assert.equal(r.missing.length, 0);
  assert.equal(r.extra.length, 0);
});

test("compareTexts: detects a missing word", () => {
  const r = compareTexts("I went to the store yesterday", "I went to store yesterday");
  assert.ok(r.missing.includes("the"));
  assert.ok(r.accuracy < 100 && r.accuracy > 60);
});

test("compareTexts: detects an extra word", () => {
  const r = compareTexts("I like coffee", "I really like coffee");
  assert.ok(r.extra.includes("really"));
});

test("detectFillers: counts um / uh / like", () => {
  const fillers = detectFillers("um I think uh it is like really good");
  const total = fillers.reduce((a, f) => a + f.count, 0);
  assert.ok(total >= 3);
});

test("detectRepeatedWords: flags immediate multi-char repeats", () => {
  // Single-char repeats (e.g. "I I") are intentionally ignored.
  const reps = detectRepeatedWords("the the report was was finished");
  assert.ok(reps.length >= 2);
});

test("lexicalDiversity: all-unique words is 100", () => {
  assert.equal(lexicalDiversity("alpha beta gamma delta"), 100);
});

test("fluency: natural pace (~135 wpm) scores well", () => {
  // 27 words in 12s ≈ 135 wpm
  const transcript = Array.from({ length: 27 }, (_, i) => `word${i}`).join(" ");
  const m = computeFluencyMetrics(transcript, 12);
  const { score } = scoreFluency(m);
  assert.ok(m.wpm > 120 && m.wpm < 160);
  assert.ok(score >= 70);
});

test("pronunciation: fillers and pauses reduce the score", () => {
  const clean = analyzePronunciation({ transcript: "the report was finished on time", durationSec: 3 });
  const messy = analyzePronunciation({ transcript: "um the uh report was like finished", durationSec: 3 });
  assert.ok(messy.overall < clean.overall);
  assert.ok(messy.fillerCount >= 3);
});

test("scoreSubmission: sentence_build correct order scores 100", () => {
  const r = scoreSubmission({
    module: "sentence_build",
    expectedText: "I went to the store yesterday.",
    submittedOrder: ["I", "went", "to", "the", "store", "yesterday"],
  });
  assert.equal(r.overall, 100);
});

test("scoreSubmission: sentence_build wrong order scores lower", () => {
  const r = scoreSubmission({
    module: "sentence_build",
    expectedText: "I went to the store yesterday.",
    submittedOrder: ["store", "the", "to", "went", "I", "yesterday"],
  });
  assert.ok(r.overall < 100);
});

test("scoreSubmission: short_answer matches an acceptable answer", () => {
  const r = scoreSubmission({
    module: "short_answer",
    acceptableAnswers: ["blue", "the sky is blue"],
    transcript: "it is blue",
    responseTimeSec: 2,
  });
  assert.ok(r.accuracy === 100);
});

test("leveling: xpForLevel is monotonic and levelForXp inverts it", () => {
  assert.ok(xpForLevel(2) > xpForLevel(1));
  assert.ok(xpForLevel(5) > xpForLevel(4));
  const { level } = levelForXp(xpForLevel(5));
  assert.equal(level, 5);
});

test("xpForAttempt scales with score", () => {
  assert.ok(xpForAttempt(100) > xpForAttempt(0));
});
