"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { collectAudioDiagnostics, EMPTY_AUDIO_DIAGNOSTICS, type AudioDiagnostics } from "@/lib/audio/capabilities";

export type AudioQuality = "standard" | "high";

interface UseMediaRecorderOptions {
  quality?: AudioQuality;
}

interface UseMediaRecorderResult {
  supported: boolean;
  recording: boolean;
  audioUrl: string | null;
  audioBlob: Blob | null;
  durationMs: number;
  error: string | null;
  /** Live mic input level, 0–1 (for the recording meter). */
  inputLevel: number;
  /** True when sustained background noise is detected. */
  noiseWarning: boolean;
  /** 'granted' | 'denied' | 'prompt' | 'unknown' */
  permission: PermissionState | "unknown";
  diagnostics: AudioDiagnostics;
  start: () => Promise<boolean>;
  stop: () => void;
  reset: () => void;
}

/**
 * Capture microphone audio to a Blob with mobile-friendly processing:
 * noise suppression, echo cancellation and automatic gain control, plus a
 * live input-level meter and basic background-noise detection.
 */
export function useMediaRecorder(opts: UseMediaRecorderOptions = {}): UseMediaRecorderResult {
  const quality = opts.quality ?? "standard";
  const [supported, setSupported] = useState(false);
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [durationMs, setDurationMs] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [inputLevel, setInputLevel] = useState(0);
  const [noiseWarning, setNoiseWarning] = useState(false);
  const [permission, setPermission] = useState<PermissionState | "unknown">("unknown");
  const [diagnostics, setDiagnostics] = useState<AudioDiagnostics>(EMPTY_AUDIO_DIAGNOSTICS);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const streamRef = useRef<MediaStream | null>(null);
  const startTimeRef = useRef<number>(0);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const minLevelRef = useRef<number>(1);

  useEffect(() => {
    const next = collectAudioDiagnostics(permission);
    setDiagnostics(next);
    setSupported(next.hasGetUserMedia && next.hasMediaRecorder);
    // Best-effort permission probe (not supported everywhere — Samsung Internet may not expose 'microphone').
    if (typeof navigator !== "undefined" && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "microphone" as PermissionName })
        .then((status) => {
          setPermission(status.state);
          setDiagnostics(collectAudioDiagnostics(status.state));
          status.onchange = () => setPermission(status.state);
        })
        .catch(() => setPermission("unknown"));
    }
  }, [permission]);

  const teardownMeter = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
    audioCtxRef.current?.close().catch(() => undefined);
    audioCtxRef.current = null;
  }, []);

  const cleanupStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startMeter = useCallback((stream: MediaStream) => {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      minLevelRef.current = 1;

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        // RMS around the 128 midpoint → 0..1
        let sum = 0;
        for (let i = 0; i < data.length; i++) {
          const v = (data[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / data.length);
        const level = Math.min(1, rms * 2.2);
        setInputLevel(level);
        // Track the quietest moment; a high floor implies ambient noise.
        minLevelRef.current = Math.min(minLevelRef.current, level);
        if (minLevelRef.current > 0.12) setNoiseWarning(true);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      /* metering is best-effort */
    }
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setNoiseWarning(false);
    setInputLevel(0);
    const nextDiagnostics = collectAudioDiagnostics(permission);
    setDiagnostics(nextDiagnostics);
    if (!nextDiagnostics.hasGetUserMedia) {
      setError(
        nextDiagnostics.isSecureContext
          ? "Audio recording is not supported in this browser."
          : "Microphone recording requires HTTPS or localhost. Open this app over HTTPS for Android LAN testing.",
      );
      return false;
    }
    if (!nextDiagnostics.hasMediaRecorder) {
      setError("This browser can access the microphone, but MediaRecorder audio recording is not supported.");
      return false;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: 1,
          ...(quality === "high" ? { sampleRate: 48000 } : {}),
        },
      });
      streamRef.current = stream;
      chunksRef.current = [];
      setPermission("granted");
      setDiagnostics(collectAudioDiagnostics("granted"));

      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : MediaRecorder.isTypeSupported("audio/webm")
          ? "audio/webm"
          : MediaRecorder.isTypeSupported("audio/mp4")
            ? "audio/mp4"
            : "";
      const recorderOpts: MediaRecorderOptions = {
        audioBitsPerSecond: quality === "high" ? 128000 : 64000,
      };
      if (mimeType) recorderOpts.mimeType = mimeType;
      const recorder = new MediaRecorder(stream, recorderOpts);
      recorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        setAudioBlob(blob);
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        setDurationMs(performance.now() - startTimeRef.current);
        teardownMeter();
        setInputLevel(0);
        cleanupStream();
      };

      startTimeRef.current = performance.now();
      recorder.start();
      startMeter(stream);
      setRecording(true);
      return true;
    } catch (err) {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setPermission("denied");
        setDiagnostics(collectAudioDiagnostics("denied"));
        setError("Microphone permission denied. Enable it in your browser/site settings and try again.");
      } else if (err instanceof DOMException && err.name === "NotFoundError") {
        setError("No microphone was found on this device.");
      } else {
        setError("Could not access the microphone.");
      }
      cleanupStream();
      return false;
    }
  }, [cleanupStream, permission, quality, startMeter, teardownMeter]);

  const stop = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    setRecording(false);
  }, []);

  const reset = useCallback(() => {
    setAudioBlob(null);
    setDurationMs(0);
    setError(null);
    setNoiseWarning(false);
    setInputLevel(0);
    setAudioUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      teardownMeter();
      cleanupStream();
      setAudioUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    };
  }, [cleanupStream, teardownMeter]);

  return { supported, recording, audioUrl, audioBlob, durationMs, error, inputLevel, noiseWarning, permission, diagnostics, start, stop, reset };
}
