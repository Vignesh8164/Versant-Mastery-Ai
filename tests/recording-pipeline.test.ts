import { test } from "node:test";
import assert from "node:assert/strict";
import { scoreSubmission } from "@/lib/scoring";
import { isMobileUserAgent } from "@/lib/audio/capabilities";

test("isMobileUserAgent: Android/iOS are mobile, desktop is not (drives the SR-only capture path)", () => {
  assert.equal(isMobileUserAgent("Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/149.0 Mobile Safari/537.36"), true);
  assert.equal(isMobileUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605 Safari/604"), true);
  assert.equal(isMobileUserAgent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/149.0 Safari/537.36"), false);
});

/**
 * Recording-pipeline evidence.
 *
 * The recorded audio blob is used only for local playback — scoring is driven
 * entirely by the (Web Speech) transcript. These tests prove that:
 *   1. a real transcript produces a meaningful score for every speaking module, and
 *   2. an EMPTY transcript silently produces a low/meaningless score (the Android
 *      "silent zero" path). RecordPanel now warns before such a submission, but the
 *      scorer behaviour itself is locked here so the hazard can't regress unnoticed.
 */

const READING_EXPECTED = "The morning train was crowded so I waited for the next one.";

test("reading: an accurate transcript scores well", () => {
  const r = scoreSubmission({
    module: "reading",
    expectedText: READING_EXPECTED,
    transcript: READING_EXPECTED,
    durationSec: 4,
  });
  assert.equal(r.accuracy, 100);
  assert.ok(r.overall >= 60, `expected overall >= 60, got ${r.overall}`);
});

test("reading: an empty transcript scores far lower than a real one", () => {
  const good = scoreSubmission({ module: "reading", expectedText: READING_EXPECTED, transcript: READING_EXPECTED, durationSec: 4 });
  const empty = scoreSubmission({ module: "reading", expectedText: READING_EXPECTED, transcript: "", durationSec: 4 });
  assert.equal(empty.accuracy, 0);
  assert.ok(good.overall - empty.overall >= 25, `good ${good.overall} vs empty ${empty.overall} — separation too small`);
});

test("repeat: exact repetition scores high; empty does not", () => {
  const sentence = "She quietly closed the heavy wooden door.";
  const good = scoreSubmission({ module: "repeat", expectedText: sentence, transcript: sentence, durationSec: 3 });
  const empty = scoreSubmission({ module: "repeat", expectedText: sentence, transcript: "", durationSec: 3 });
  assert.ok(good.overall >= 80, `expected overall >= 80, got ${good.overall}`);
  assert.ok(good.overall - empty.overall >= 25, `good ${good.overall} vs empty ${empty.overall}`);
});

test("story: a developed retelling scores higher than empty", () => {
  const transcript =
    "A young boy arrived at the busy station early in the morning. He looked for his friend among the crowd, found her near the ticket office, and together they boarded the train just before it left.";
  const keyPoints = ["boy station morning", "friend crowd office", "boarded train"];
  const good = scoreSubmission({ module: "story", transcript, durationSec: 35, keyPoints });
  const empty = scoreSubmission({ module: "story", transcript: "", durationSec: 35, keyPoints });
  assert.ok(good.overall - empty.overall >= 20, `good ${good.overall} vs empty ${empty.overall}`);
});

test("open_question: a substantive answer scores higher than empty", () => {
  const transcript =
    "I think remote work is beneficial because it saves commuting time, however it can be isolating, so a hybrid schedule works best for me.";
  const good = scoreSubmission({ module: "open_question", transcript, durationSec: 30 });
  const empty = scoreSubmission({ module: "open_question", transcript: "", durationSec: 30 });
  assert.ok(good.overall - empty.overall >= 20, `good ${good.overall} vs empty ${empty.overall}`);
});
