"use client";

import { SpeakingModule } from "@/components/practice/speaking-module";

export default function ShortAnswerPage() {
  return (
    <SpeakingModule
      module="short_answer"
      title="Short Answer Questions"
      description="Answer each simple question with a word or short phrase, as quickly and clearly as you can."
      showDifficulty={false}
      speakPrompt
      getSpeakText={(p) => p.question}
      maxSeconds={20}
      tip="Speed counts — answer as soon as you know it."
      renderPrompt={(p) => <p className="py-2 text-center text-2xl font-semibold">{p.question}</p>}
      buildPayload={(_p, res) => ({
        transcript: res.transcript,
        segments: res.segments,
        durationSec: res.durationSec,
        responseTimeSec: res.durationSec,
      })}
    />
  );
}
