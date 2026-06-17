"use client";

import { cn } from "@/lib/utils";
import { DIFFICULTIES, DIFFICULTY_META, type Difficulty } from "@/lib/constants";

export function DifficultySelect({
  value,
  onChange,
  disabled,
}: {
  value: Difficulty | "all";
  onChange: (d: Difficulty | "all") => void;
  disabled?: boolean;
}) {
  const options: (Difficulty | "all")[] = ["all", ...DIFFICULTIES];
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((opt) => (
        <button
          key={opt}
          disabled={disabled}
          onClick={() => onChange(opt)}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors disabled:opacity-50",
            value === opt ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent",
          )}
        >
          {opt === "all" ? "All levels" : DIFFICULTY_META[opt].label}
        </button>
      ))}
    </div>
  );
}
