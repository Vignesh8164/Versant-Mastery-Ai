"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type SttEngine = "auto" | "whisper" | "browser";
export type AudioQuality = "standard" | "high";

interface SettingsState {
  ollamaModel: string | null;
  sttEngine: SttEngine;
  audioQuality: AudioQuality;
  ttsVoiceURI: string | null;
  ttsRate: number;
  autoPlayPrompts: boolean;
  remindersEnabled: boolean;
  streakReminder: boolean;
  reminderTime: string; // "HH:MM"
  hydrated: boolean;
  setOllamaModel: (m: string | null) => void;
  setSttEngine: (e: SttEngine) => void;
  setAudioQuality: (q: AudioQuality) => void;
  setTtsVoice: (v: string | null) => void;
  setTtsRate: (r: number) => void;
  setAutoPlayPrompts: (b: boolean) => void;
  setReminders: (v: { remindersEnabled?: boolean; streakReminder?: boolean; reminderTime?: string }) => void;
  setMany: (partial: Partial<SettingsState>) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ollamaModel: null,
      sttEngine: "auto",
      audioQuality: "standard",
      ttsVoiceURI: null,
      ttsRate: 1,
      autoPlayPrompts: true,
      remindersEnabled: false,
      streakReminder: false,
      reminderTime: "18:00",
      hydrated: false,
      setOllamaModel: (ollamaModel) => set({ ollamaModel }),
      setSttEngine: (sttEngine) => set({ sttEngine }),
      setAudioQuality: (audioQuality) => set({ audioQuality }),
      setTtsVoice: (ttsVoiceURI) => set({ ttsVoiceURI }),
      setTtsRate: (ttsRate) => set({ ttsRate }),
      setAutoPlayPrompts: (autoPlayPrompts) => set({ autoPlayPrompts }),
      setReminders: (v) => set(v),
      setMany: (partial) => set(partial),
    }),
    {
      name: "versant-settings",
      onRehydrateStorage: () => (state) => {
        if (state) state.hydrated = true;
      },
    },
  ),
);
