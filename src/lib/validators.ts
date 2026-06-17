import { z } from "zod";
import { MODULES, DIFFICULTIES, PLAN_DURATIONS } from "@/lib/constants";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(60),
  email: z.string().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  nativeLanguage: z.string().max(40).optional(),
  targetScore: z.number().int().min(10).max(90).optional(),
});

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

export const segmentSchema = z.object({
  text: z.string(),
  startMs: z.number(),
  endMs: z.number(),
});

export const practiceSubmitSchema = z.object({
  module: z.enum(MODULES),
  difficulty: z.enum(DIFFICULTIES).optional(),
  promptId: z.string().optional(),
  promptText: z.string().optional(),
  expectedText: z.string().optional(),
  transcript: z.string().default(""),
  durationSec: z.number().nonnegative().default(0),
  responseTimeSec: z.number().nonnegative().optional(),
  acceptableAnswers: z.array(z.string()).optional(),
  submittedOrder: z.array(z.string()).optional(),
  keyPoints: z.array(z.string()).optional(),
  segments: z.array(segmentSchema).optional(),
  useAi: z.boolean().optional(),
  model: z.string().optional(),
});
export type PracticeSubmit = z.infer<typeof practiceSubmitSchema>;

export const planGenerateSchema = z.object({
  durationMinutes: z.union([z.literal(15), z.literal(30), z.literal(60)]).default(30),
});

export const vocabReviewSchema = z.object({
  wordId: z.string(),
  correct: z.boolean(),
});

export const settingsSchema = z.object({
  ollamaModel: z.string().nullable().optional(),
  sttEngine: z.enum(["auto", "whisper", "browser"]).optional(),
  ttsVoice: z.string().nullable().optional(),
  ttsRate: z.number().min(0.5).max(2).optional(),
  theme: z.enum(["light", "dark", "system"]).optional(),
  autoPlayPrompts: z.boolean().optional(),
  targetScore: z.number().int().min(10).max(90).optional(),
});

export const contentGenerateSchema = z.object({
  type: z.enum(["reading", "repeat", "short_answer", "sentence_build", "story", "open_question"]),
  count: z.number().int().min(1).max(2000),
  difficulty: z.enum(DIFFICULTIES).optional(),
  model: z.string().optional(),
});

export const mockSubmitSchema = z.object({
  mockTestId: z.string(),
  responses: z.array(
    z.object({
      part: z.string(),
      module: z.enum(MODULES),
      promptId: z.string().optional(),
      promptText: z.string().optional(),
      expectedText: z.string().optional(),
      transcript: z.string().default(""),
      durationSec: z.number().default(0),
      responseTimeSec: z.number().optional(),
      acceptableAnswers: z.array(z.string()).optional(),
      submittedOrder: z.array(z.string()).optional(),
      keyPoints: z.array(z.string()).optional(),
    }),
  ),
});

export const PLAN_DURATION_VALUES = PLAN_DURATIONS;
