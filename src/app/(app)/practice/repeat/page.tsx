"use client";

import { Headphones } from "lucide-react";
import { SpeakingModule } from "@/components/practice/speaking-module";

export default function RepeatPage() {
  return (
    <SpeakingModule
      module="repeat"
      title="Repeat Sentence"
      description="Listen carefully to the sentence, then repeat it exactly. Measures listening and accuracy."
      speakPrompt
      getSpeakText={(p) => p.text}
      tip="Tap Play to hear it again, then record yourself repeating it."
      renderPrompt={() => (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Headphones className="h-8 w-8 text-primary" />
          </div>
          <p className="font-medium">Listen and repeat</p>
          <p className="text-sm text-muted-foreground">The sentence is hidden on purpose — rely on your listening.</p>
        </div>
      )}
    />
  );
}
