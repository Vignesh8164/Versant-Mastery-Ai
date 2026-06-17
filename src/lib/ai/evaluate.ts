import "server-only";
import { generateJson, isOllamaAvailable } from "@/lib/ollama";

export interface AiFeedback {
  strengths: string[];
  improvements: string[];
  idealAnswer?: string;
}

/**
 * Use a local Ollama model to add qualitative feedback to a spoken response.
 * Heuristic scoring remains authoritative for the numbers; this only enriches
 * the written feedback. Returns null when Ollama is unavailable so callers can
 * fall back gracefully.
 */
export async function aiQualitativeFeedback(args: {
  module: string;
  question: string;
  transcript: string;
  model?: string;
  wantIdeal?: boolean;
}): Promise<AiFeedback | null> {
  if (!args.transcript.trim()) return null;
  if (!(await isOllamaAvailable())) return null;

  const system =
    "You are an expert English-speaking examiner for the Pearson Versant test. " +
    "Give brief, specific, encouraging feedback. Respond ONLY with valid JSON.";

  const prompt = `A learner answered a spoken English task.
Task type: ${args.module}
Prompt/Question: ${args.question}
Learner's spoken response (transcribed): "${args.transcript}"

Return JSON with this exact shape:
{
  "strengths": ["..."],            // 1-3 short points
  "improvements": ["..."],         // 1-3 short, actionable points
  ${args.wantIdeal ? `"idealAnswer": "A concise model answer (3-5 sentences) the learner could aim for."` : `"idealAnswer": ""`}
}`;

  const result = await generateJson<AiFeedback>(prompt, {
    model: args.model,
    system,
    temperature: 0.4,
    timeoutMs: 45_000,
  });

  if (!result) return null;
  return {
    strengths: Array.isArray(result.strengths) ? result.strengths.slice(0, 3) : [],
    improvements: Array.isArray(result.improvements) ? result.improvements.slice(0, 3) : [],
    idealAnswer: typeof result.idealAnswer === "string" && result.idealAnswer.trim() ? result.idealAnswer.trim() : undefined,
  };
}

/** Generate a fresh short-answer question on demand (used by the module). */
export async function aiGenerateShortAnswer(model?: string): Promise<{ question: string; answers: string[] } | null> {
  if (!(await isOllamaAvailable())) return null;
  const result = await generateJson<{ question: string; answers: string[] }>(
    `Generate one simple factual question suitable for a beginner English speaking test (like "What color is the sky?").
Return JSON: { "question": "...", "answers": ["primary answer", "acceptable variant"] }`,
    { model, temperature: 0.9, timeoutMs: 30_000 },
  );
  if (!result?.question || !Array.isArray(result.answers)) return null;
  return result;
}
