import type { ModuleId, Skill } from "@/lib/constants";
import type { PlanItem } from "@/types";

interface SkillSnapshot {
  avgFluency: number;
  avgPronunciation: number;
  avgVocabulary: number;
  avgSentenceMastery: number;
  avgListening: number;
  totalSessions: number;
}

/** Which modules best train each skill (primary module listed first). */
const SKILL_MODULES: Record<Skill, ModuleId[]> = {
  pronunciation: ["reading", "repeat"],
  fluency: ["story", "open_question"],
  vocabulary: ["vocabulary", "open_question"],
  sentenceMastery: ["sentence_build", "repeat"],
  listening: ["repeat", "short_answer"],
};

const SKILL_LABEL: Record<Skill, string> = {
  pronunciation: "pronunciation",
  fluency: "fluency",
  vocabulary: "vocabulary",
  sentenceMastery: "sentence mastery",
  listening: "listening",
};

/**
 * Build a weakness-weighted daily plan: weaker skills get more time. New users
 * (no data) get a balanced introductory plan covering all six modules.
 */
export function generateDailyPlan(
  stats: SkillSnapshot,
  durationMinutes: number,
): { items: PlanItem[]; focusAreas: string[] } {
  const skills: { skill: Skill; avg: number }[] = [
    { skill: "pronunciation", avg: stats.avgPronunciation },
    { skill: "fluency", avg: stats.avgFluency },
    { skill: "vocabulary", avg: stats.avgVocabulary },
    { skill: "sentenceMastery", avg: stats.avgSentenceMastery },
    { skill: "listening", avg: stats.avgListening },
  ];

  const isNew = stats.totalSessions < 3 || skills.every((s) => s.avg === 0);

  if (isNew) {
    return balancedPlan(durationMinutes);
  }

  // Weight = how much room to improve (weaker → larger weight), with a floor.
  const weighted = skills.map((s) => ({ ...s, weight: 100 - s.avg + 15 }));
  const totalWeight = weighted.reduce((a, s) => a + s.weight, 0);

  // Allocate minutes per skill, rounded to multiples of 5.
  let allocations = weighted.map((s) => ({
    skill: s.skill,
    avg: s.avg,
    minutes: Math.max(5, Math.round(((s.weight / totalWeight) * durationMinutes) / 5) * 5),
  }));

  allocations = balanceToTarget(allocations, durationMinutes);
  allocations.sort((a, b) => a.avg - b.avg); // weakest first

  const items: PlanItem[] = allocations
    .filter((a) => a.minutes > 0)
    .map((a) => ({
      module: SKILL_MODULES[a.skill][0],
      minutes: a.minutes,
      reason:
        a.avg < 50
          ? `Your ${SKILL_LABEL[a.skill]} needs the most work (avg ${a.avg}).`
          : `Keep strengthening your ${SKILL_LABEL[a.skill]} (avg ${a.avg}).`,
    }));

  const focusAreas = allocations
    .slice(0, 2)
    .map((a) => SKILL_LABEL[a.skill]);

  return { items, focusAreas };
}

function balancedPlan(durationMinutes: number): { items: PlanItem[]; focusAreas: string[] } {
  const modules: ModuleId[] = ["reading", "repeat", "short_answer", "sentence_build", "story", "open_question"];
  const per = Math.max(5, Math.round(durationMinutes / modules.length / 5) * 5);
  let items: PlanItem[] = modules.map((m) => ({ module: m, minutes: per, reason: "Balanced warm-up across all skills." }));
  // Trim/extend to match the target.
  let total = items.reduce((a, i) => a + i.minutes, 0);
  let idx = 0;
  while (total !== durationMinutes && items.length) {
    if (total > durationMinutes) {
      items[idx % items.length].minutes = Math.max(5, items[idx % items.length].minutes - 5);
    } else {
      items[idx % items.length].minutes += 5;
    }
    total = items.reduce((a, i) => a + i.minutes, 0);
    idx++;
    if (idx > 50) break;
  }
  return { items, focusAreas: ["a balanced foundation"] };
}

function balanceToTarget<T extends { minutes: number }>(allocations: T[], target: number): T[] {
  let total = allocations.reduce((a, s) => a + s.minutes, 0);
  let guard = 0;
  while (total !== target && guard < 100) {
    guard++;
    const diff = target - total;
    if (diff > 0) {
      // add to the largest allocation
      const max = allocations.reduce((m, s) => (s.minutes > m.minutes ? s : m), allocations[0]);
      max.minutes += 5;
    } else {
      const max = allocations.reduce((m, s) => (s.minutes > m.minutes ? s : m), allocations[0]);
      if (max.minutes > 5) max.minutes -= 5;
      else break;
    }
    total = allocations.reduce((a, s) => a + s.minutes, 0);
  }
  return allocations;
}
