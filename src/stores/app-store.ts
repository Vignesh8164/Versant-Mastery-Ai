"use client";

import { create } from "zustand";
import type { OllamaStatus } from "@/types";

interface AppState {
  ollama: OllamaStatus | null;
  ollamaLoading: boolean;
  fetchOllama: () => Promise<void>;
}

export const useAppStore = create<AppState>((set) => ({
  ollama: null,
  ollamaLoading: false,
  fetchOllama: async () => {
    set({ ollamaLoading: true });
    try {
      const res = await fetch("/api/ollama/models", { cache: "no-store" });
      const data = (await res.json()) as OllamaStatus;
      set({ ollama: data });
    } catch {
      set({ ollama: { available: false, baseUrl: "", models: [], error: "Could not reach the server." } });
    } finally {
      set({ ollamaLoading: false });
    }
  },
}));
