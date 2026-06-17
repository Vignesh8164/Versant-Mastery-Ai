/**
 * Deterministic Web Speech transcript aggregation.
 *
 * The Web Speech API delivers, on every `onresult` event, the FULL list of
 * results for the current recognition session (`event.results`) — interim
 * results mutate in place and finalize over time, and some engines re-emit a
 * growing result for the same index. The only safe way to derive text is to
 * REBUILD it from that list each event. Appending per-event (the previous
 * approach) duplicates phrases, e.g.:
 *
 *   "The teacher" → "The teacher The teacher organized" → "… The teacher organized the project" …
 *
 * Rebuilding is idempotent: a phrase recognized once appears once, regardless of
 * how many times the engine re-emits it.
 */

export interface RecognitionResultLike {
  readonly isFinal: boolean;
  readonly [index: number]: { readonly transcript: string };
}

export interface SessionTranscript {
  /** All finalized text for the session, in order, de-duplicated by rebuild. */
  finalText: string;
  /** The current in-progress (interim) text — never persisted to final. */
  interimText: string;
  /** Each finalized result's trimmed text (used to build timed segments). */
  finals: string[];
}

const collapse = (s: string) => s.replace(/\s+/g, " ").trim();

/** Rebuild final + interim text from one recognition session's full result list. */
export function buildSessionTranscript(results: ArrayLike<RecognitionResultLike>): SessionTranscript {
  const finals: string[] = [];
  let interim = "";
  for (let i = 0; i < results.length; i++) {
    const res = results[i];
    const text = res?.[0]?.transcript ?? "";
    if (res?.isFinal) {
      const t = collapse(text);
      if (t) finals.push(t);
    } else {
      interim += text;
    }
  }
  return { finalText: collapse(finals.join(" ")), interimText: collapse(interim), finals };
}

/**
 * Combine text finalized in previous (auto-restarted) sessions with the current
 * session's final text. Continuous capture on Android works by restarting the
 * engine; each restart yields a fresh `event.results`, so prior finals are kept
 * in `committed` and joined here — once.
 */
export function mergeTranscript(committed: string, sessionFinal: string): string {
  return collapse([committed, sessionFinal].filter(Boolean).join(" "));
}
