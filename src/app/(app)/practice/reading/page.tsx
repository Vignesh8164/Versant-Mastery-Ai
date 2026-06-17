"use client";

import { SpeakingModule } from "@/components/practice/speaking-module";
import { wordCount } from "@/lib/utils";

export default function ReadingPage() {
  return (
    <SpeakingModule
      module="reading"
      title="Reading Practice"
      description="Read the passage aloud clearly. You'll get pronunciation, reading speed (WPM) and fluency feedback."
      maxSeconds={120}
      tip="Read at a natural, steady pace — don't rush."
      renderPrompt={(p) => (
        <div className="space-y-3">
          {p.title && <h3 className="text-lg font-semibold">{p.title}</h3>}
          <p className="text-xl leading-relaxed">{p.text}</p>
          <p className="text-xs text-muted-foreground">{wordCount(p.text ?? "")} words</p>
        </div>
      )}
    />
  );
}
