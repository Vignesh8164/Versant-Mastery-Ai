"use client";

import { cn } from "@/lib/utils";
import type { WordFeedback } from "@/types";

const STATUS_STYLES: Record<WordFeedback["status"], string> = {
  correct: "text-foreground",
  missing: "text-destructive line-through decoration-2",
  extra: "text-amber-600 dark:text-amber-400 italic",
  mispronounced: "text-orange-600 dark:text-orange-400 underline decoration-wavy",
  substituted: "text-destructive underline decoration-dotted",
};

const LEGEND: { status: WordFeedback["status"]; label: string }[] = [
  { status: "correct", label: "Correct" },
  { status: "mispronounced", label: "Mispronounced" },
  { status: "substituted", label: "Wrong word" },
  { status: "missing", label: "Missed" },
  { status: "extra", label: "Extra" },
];

export function WordHighlights({ words }: { words: WordFeedback[] }) {
  if (!words.length) return null;
  return (
    <div className="space-y-3">
      <p className="flex flex-wrap gap-x-1.5 gap-y-1 text-lg leading-relaxed">
        {words.map((w, i) => (
          <span
            key={i}
            className={cn("rounded px-0.5", STATUS_STYLES[w.status])}
            title={w.note ? `${w.note}${w.expected ? ` (expected: ${w.expected})` : ""}` : undefined}
          >
            {w.word}
          </span>
        ))}
      </p>
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {LEGEND.map((l) => (
          <span key={l.status} className="inline-flex items-center gap-1">
            <span className={cn("font-medium", STATUS_STYLES[l.status])}>Aa</span> {l.label}
          </span>
        ))}
      </div>
    </div>
  );
}
