import { z } from "zod";
import { getCurrentUser } from "@/lib/auth/session";
import { computeFluencyMetrics, scoreFluency } from "@/lib/scoring/fluency";
import { analyzePronunciation } from "@/lib/scoring/pronunciation";
import { segmentSchema } from "@/lib/validators";
import { ok, parseBody, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const schema = z.object({
  transcript: z.string().default(""),
  durationSec: z.number().nonnegative().default(0),
  segments: z.array(segmentSchema).optional(),
});

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseBody(req, schema);
  if ("error" in parsed) return parsed.error;
  const { transcript, durationSec, segments } = parsed.data;

  const metrics = computeFluencyMetrics(transcript, durationSec, segments);
  const fl = scoreFluency(metrics);
  const pron = analyzePronunciation({ transcript, durationSec, segments });
  metrics.fillerRate = transcript ? Math.round((pron.fillerCount / Math.max(1, transcript.split(/\s+/).length)) * 100) : 0;

  return ok({
    metrics,
    fluencyScore: fl.score,
    feedback: fl.feedback,
    fillers: pron.fillers,
    fillerCount: pron.fillerCount,
    suggestions: pron.suggestions,
  });
}
