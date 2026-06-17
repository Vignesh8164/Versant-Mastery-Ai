"use client";

import { useCallback, useState } from "react";
import { useMediaRecorder, type AudioQuality } from "./use-media-recorder";
import { useSpeechRecognition } from "./use-speech-recognition";
import type { AudioDiagnostics, RecordingCapabilityLevel } from "@/lib/audio/capabilities";
import type { SpeechSegment } from "@/types";

export interface RecorderState {
  recording: boolean;
  transcript: string;
  interim: string;
  segments: SpeechSegment[];
  durationSec: number;
  audioUrl: string | null;
  audioBlob: Blob | null;
  /** True if at least one engine (mic or recognition) is usable. */
  supported: boolean;
  recognitionSupported: boolean;
  error: string | null;
  capabilityLevel: RecordingCapabilityLevel;
  capabilityLabel: string;
  recordingStrategy: string;
  limitation: string | null;
  diagnostics: AudioDiagnostics;
  /** Live mic input level 0–1 + ambient-noise warning + permission state. */
  inputLevel: number;
  noiseWarning: boolean;
  permission: PermissionState | "unknown";
  start: () => Promise<boolean>;
  stop: () => { transcript: string; segments: SpeechSegment[]; durationSec: number };
  reset: () => void;
}

interface UseRecorderOptions {
  lang?: string;
  quality?: AudioQuality;
}

/**
 * Unified capture for practice modules: records audio AND transcribes live.
 * Falls back gracefully when one engine is unavailable (e.g. recognition works
 * even if MediaRecorder doesn't, and vice-versa).
 */
export function useRecorder(options: UseRecorderOptions = {}): RecorderState {
  const { lang = "en-US", quality } = options;
  const media = useMediaRecorder({ quality });
  const recognition = useSpeechRecognition(lang);
  const [startedAt, setStartedAt] = useState(0);
  const [startError, setStartError] = useState<string | null>(null);

  const start = useCallback(async () => {
    setStartError(null);
    setStartedAt(performance.now());
    media.reset();
    recognition.reset();

    if (media.diagnostics.microphonePermission === "denied") {
      setStartError("Microphone permission denied. Enable it in your browser/site settings and try again.");
      setStartedAt(0);
      return false;
    }

    if (media.diagnostics.level === "D") {
      setStartError(media.diagnostics.limitation ?? "Audio capture is not supported in this browser.");
      setStartedAt(0);
      return false;
    }

    if (media.diagnostics.level === "C") {
      const recognitionStarted = recognition.start();
      if (!recognitionStarted) {
        setStartedAt(0);
        return false;
      }
      return true;
    }

    if (media.diagnostics.level === "B") {
      if (!recognition.supported) {
        setStartError("This browser can access the microphone, but it cannot record audio or provide speech recognition.");
        setStartedAt(0);
        return false;
      }
      return recognition.start();
    }

    // Level A: choose engines to avoid the Android microphone-contention bug.
    // On mobile, MediaRecorder (getUserMedia) and SpeechRecognition both try to
    // own the mic, so recognition yields no transcript even though audio records
    // fine. There, run SpeechRecognition ALONE (the transcript drives scoring);
    // desktop keeps both (audio recording + live transcript).
    if (media.diagnostics.isMobile && recognition.supported) {
      if (recognition.start()) return true;
      // Recognition couldn't start — fall through to audio-only capture.
    }

    const mediaStarted = await media.start();
    if (!mediaStarted) {
      setStartedAt(0);
      return false;
    }
    // Desktop: add live transcription alongside the recording. (On mobile we
    // already tried recognition above and must not run it concurrently.)
    if (!media.diagnostics.isMobile && recognition.supported) recognition.start();
    return true;
  }, [media, recognition]);

  const stop = useCallback(() => {
    recognition.stop();
    media.stop();
    const durationSec = (performance.now() - startedAt) / 1000;
    return {
      transcript: recognition.transcript.trim(),
      segments: recognition.segments,
      durationSec: Math.max(durationSec, 0.1),
    };
  }, [media, recognition, startedAt]);

  const reset = useCallback(() => {
    media.reset();
    recognition.reset();
    setStartError(null);
    setStartedAt(0);
  }, [media, recognition]);

  const durationSec = media.durationMs > 0 ? media.durationMs / 1000 : startedAt ? (performance.now() - startedAt) / 1000 : 0;

  return {
    recording: media.recording || recognition.listening,
    transcript: recognition.transcript,
    interim: recognition.interim,
    segments: recognition.segments,
    durationSec,
    audioUrl: media.audioUrl,
    audioBlob: media.audioBlob,
    supported: media.supported || recognition.supported,
    recognitionSupported: recognition.supported,
    error: startError || media.error || recognition.error,
    capabilityLevel: media.diagnostics.level,
    capabilityLabel: media.diagnostics.levelLabel,
    recordingStrategy: media.diagnostics.recordingStrategy,
    limitation: media.diagnostics.limitation,
    diagnostics: media.diagnostics,
    inputLevel: media.inputLevel,
    noiseWarning: media.noiseWarning,
    permission: media.permission,
    start,
    stop,
    reset,
  };
}
