"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CalendarCheck, Sparkles, Clock, ArrowRight, Loader2, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { MODULE_META, PLAN_DURATIONS, type ModuleId, type PlanDuration } from "@/lib/constants";
import { ModuleIcon } from "@/components/module-icon";
import type { PlanItem } from "@/types";

interface Plan {
  id: string;
  durationMinutes: number;
  items: PlanItem[];
  focusAreas: string[];
}

export default function PlanPage() {
  const [duration, setDuration] = useState<PlanDuration>(30);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const loadToday = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/plan", { cache: "no-store" });
      const data = await res.json();
      const plans: Plan[] = data.plans ?? [];
      const match = plans.find((p) => p.durationMinutes === duration) ?? plans[0] ?? null;
      if (match) {
        setPlan(match);
        setDuration(match.durationMinutes as PlanDuration);
      }
    } finally {
      setLoading(false);
    }
  }, [duration]);

  useEffect(() => {
    loadToday();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const generate = async (mins: PlanDuration) => {
    setGenerating(true);
    setDuration(mins);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ durationMinutes: mins }),
      });
      const data = await res.json();
      setPlan(data.plan);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <CalendarCheck className="h-6 w-6 text-primary" /> Daily Practice Plan
        </h1>
        <p className="text-muted-foreground">A personalized plan that targets your weakest skills first.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">How long do you have today?</CardTitle>
          <CardDescription>We'll allocate time across modules based on your performance.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {PLAN_DURATIONS.map((d) => (
              <button
                key={d}
                onClick={() => setDuration(d)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors",
                  duration === d ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
              >
                <Clock className="h-4 w-4" /> {d} min
              </button>
            ))}
          </div>
          <Button onClick={() => generate(duration)} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {plan ? "Regenerate plan" : "Generate my plan"}
          </Button>
        </CardContent>
      </Card>

      {loading ? (
        <Card>
          <CardContent className="flex h-40 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </CardContent>
        </Card>
      ) : plan ? (
        <div className="space-y-4">
          {plan.focusAreas.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1 text-sm font-medium">
                <Target className="h-4 w-4 text-primary" /> Focus:
              </span>
              {plan.focusAreas.map((f) => (
                <Badge key={f} variant="secondary" className="capitalize">
                  {f}
                </Badge>
              ))}
            </div>
          )}

          <div className="space-y-3">
            {plan.items.map((item, i) => {
              const meta = MODULE_META[item.module as ModuleId];
              if (!meta) return null;
              return (
                <Card key={i} className="transition-shadow hover:shadow-md">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                      <ModuleIcon name={meta.icon} className={cn("h-6 w-6", meta.color)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{meta.label}</h3>
                        <Badge variant="outline" className="shrink-0">
                          {item.minutes} min
                        </Badge>
                      </div>
                      <p className="truncate text-sm text-muted-foreground">{item.reason}</p>
                    </div>
                    <Button size="sm" asChild>
                      <Link href={meta.href}>
                        Start <ArrowRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : (
        <Card>
          <CardContent className="py-10 text-center text-muted-foreground">
            No plan yet — choose a duration and generate your first plan.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
