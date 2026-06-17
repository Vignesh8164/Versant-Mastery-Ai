import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { planGenerateSchema } from "@/lib/validators";
import { generateDailyPlan } from "@/lib/plan";
import { dateKey } from "@/lib/utils";
import { parseJson } from "@/lib/json";
import { ok, parseBody, serverError, unauthorized } from "@/lib/api";
import type { PlanItem } from "@/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET today's plans (all durations created today). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const today = dateKey();
  const plans = await prisma.dailyPlan.findMany({ where: { userId: user.id, date: today } });
  return ok({
    plans: plans.map((p) => ({
      id: p.id,
      durationMinutes: p.durationMinutes,
      items: parseJson<PlanItem[]>(p.itemsJson, []),
      focusAreas: parseJson<string[]>(p.focusAreasJson, []),
      completed: p.completed,
      progressPct: p.progressPct,
    })),
  });
}

/** Generate (or regenerate) a plan for the requested duration. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseBody(req, planGenerateSchema);
  if ("error" in parsed) return parsed.error;
  const { durationMinutes } = parsed.data;

  try {
    const stats = (await prisma.userStats.findUnique({ where: { userId: user.id } })) ?? {
      avgFluency: 0,
      avgPronunciation: 0,
      avgVocabulary: 0,
      avgSentenceMastery: 0,
      avgListening: 0,
      totalSessions: 0,
    };

    const { items, focusAreas } = generateDailyPlan(stats, durationMinutes);
    const today = dateKey();

    const plan = await prisma.dailyPlan.upsert({
      where: { userId_date_durationMinutes: { userId: user.id, date: today, durationMinutes } },
      update: { itemsJson: JSON.stringify(items), focusAreasJson: JSON.stringify(focusAreas), completed: false, progressPct: 0 },
      create: {
        userId: user.id,
        date: today,
        durationMinutes,
        itemsJson: JSON.stringify(items),
        focusAreasJson: JSON.stringify(focusAreas),
      },
    });

    return ok({ plan: { id: plan.id, durationMinutes, items, focusAreas } });
  } catch (err) {
    console.error("plan generate error", err);
    return serverError("Could not generate a plan.");
  }
}
