"use client";

import { Lightbulb } from "lucide-react";
import { SpeakingModule } from "@/components/practice/speaking-module";

export default function OpenQuestionPage() {
  return (
    <SpeakingModule
      module="open_question"
      title="Open Questions"
      description="Give a detailed, well-structured spoken answer. Aim for 30–60 seconds with varied vocabulary."
      maxSeconds={90}
      useAi
      speakPrompt
      getSpeakText={(p) => p.question}
      tip="Use linking words (because, for example, however) to build complex sentences."
      renderPrompt={(p) => (
        <div className="space-y-4">
          <p className="text-xl font-semibold">{p.question}</p>
          {p.tips && p.tips.length > 0 && (
            <div className="rounded-lg border bg-muted/40 p-4">
              <p className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Lightbulb className="h-4 w-4 text-amber-500" /> Tips for a strong answer
              </p>
              <ul className="space-y-1 text-sm text-muted-foreground">
                {p.tips.map((t, i) => (
                  <li key={i}>• {t}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    />
  );
}
