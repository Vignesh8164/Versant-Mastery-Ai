import type { ScoreBreakdown, SpeechSegment } from "@/types";
import {
  scoreOpenQuestion,
  scoreReading,
  scoreRepeat,
  scoreSentenceBuild,
  scoreShortAnswer,
  scoreStory,
} from "./modules";

export * from "./text";
export * from "./fluency";
export * from "./pronunciation";
export * from "./modules";

export interface SubmissionInput {
  module: string;
  expectedText?: string;
  transcript?: string;
  durationSec?: number;
  responseTimeSec?: number;
  acceptableAnswers?: string[];
  submittedOrder?: string[];
  keyPoints?: string[];
  segments?: SpeechSegment[];
}

/** Dispatch a submission to the correct module scorer. Always synchronous & offline. */
export function scoreSubmission(input: SubmissionInput): ScoreBreakdown {
  const transcript = input.transcript ?? "";
  const durationSec = input.durationSec ?? 0;

  switch (input.module) {
    case "reading":
      return scoreReading({ expected: input.expectedText ?? "", transcript, durationSec, segments: input.segments });
    case "repeat":
      return scoreRepeat({ expected: input.expectedText ?? "", transcript, durationSec });
    case "short_answer":
      return scoreShortAnswer({
        acceptableAnswers: input.acceptableAnswers ?? [],
        transcript,
        responseTimeSec: input.responseTimeSec ?? durationSec,
      });
    case "sentence_build":
      return scoreSentenceBuild({
        correct: input.expectedText ?? "",
        submitted: input.submittedOrder ?? transcript,
      });
    case "story":
      return scoreStory({ transcript, durationSec, keyPoints: input.keyPoints, segments: input.segments });
    case "open_question":
      return scoreOpenQuestion({ transcript, durationSec, segments: input.segments });
    default:
      return { overall: 0, feedback: ["Unsupported module."] };
  }
}
