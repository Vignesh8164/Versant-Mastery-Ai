import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSessionTranscript, mergeTranscript } from "@/lib/audio/transcript";

// Helpers that mimic Web Speech results (each result is array-like with [0].transcript).
const F = (t: string) => ({ isFinal: true, 0: { transcript: t } });
const I = (t: string) => ({ isFinal: false, 0: { transcript: t } });

test("a single final result appears exactly once", () => {
  const r = buildSessionTranscript([F("The teacher organized the project before lunch.")]);
  assert.equal(r.finalText, "The teacher organized the project before lunch.");
  assert.equal(r.interimText, "");
});

test("interim text is kept separate and never folded into the final transcript", () => {
  const r = buildSessionTranscript([F("The teacher"), I("organized the")]);
  assert.equal(r.finalText, "The teacher");
  assert.equal(r.interimText, "organized the");
});

test("REPORTED BUG: a re-emitted growing prefix must NOT duplicate", () => {
  // The engine re-emits index 0 as final with progressively more text each event.
  // (This is what produced "The teacher / The teacher organized / ...".)
  const eventStream = [
    [F("The teacher")],
    [F("The teacher organized")],
    [F("The teacher organized the project")],
    [F("The teacher organized the project before lunch")],
  ];
  // The hook calls setTranscript(rebuild) every event → the last value is shown.
  let transcript = "";
  for (const results of eventStream) transcript = buildSessionTranscript(results).finalText;

  assert.equal(transcript, "The teacher organized the project before lunch");
  assert.ok(!/\bthe teacher\b.*\bthe teacher\b/i.test(transcript), "phrase must not repeat");
});

test("REPORTED BUG 2: the pilot example does not accumulate prefixes", () => {
  const eventStream = [[F("The pilot")], [F("The pilot presented")], [F("The pilot presented the package")]];
  let transcript = "";
  for (const results of eventStream) transcript = buildSessionTranscript(results).finalText;
  assert.equal(transcript, "The pilot presented the package");
});

test("rebuild is idempotent — same results in repeatedly yields the same text", () => {
  const results = [F("Hello world")];
  const a = buildSessionTranscript(results).finalText;
  const b = buildSessionTranscript(results).finalText;
  assert.equal(a, b);
  assert.equal(a, "Hello world");
});

test("distinct finalized results (segmented utterances) are joined once each", () => {
  const r = buildSessionTranscript([F("The pilot presented"), F("the package")]);
  assert.equal(r.finalText, "The pilot presented the package");
});

test("auto-restart sessions accumulate across restarts without duplication", () => {
  // Session 1 finalizes then ends; session 2 starts with a fresh result list.
  const committed = mergeTranscript("", buildSessionTranscript([F("The pilot presented")]).finalText);
  const full = mergeTranscript(committed, buildSessionTranscript([F("the package")]).finalText);
  assert.equal(full, "The pilot presented the package");
});

test("mergeTranscript collapses whitespace and ignores empty parts", () => {
  assert.equal(mergeTranscript("", ""), "");
  assert.equal(mergeTranscript("hello", ""), "hello");
  assert.equal(mergeTranscript("hello ", " world"), "hello world");
});
