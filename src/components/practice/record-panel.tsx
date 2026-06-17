"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, RotateCcw, AlertTriangle, Loader2, Volume2, Info } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useRecorder } from "@/hooks/use-recorder";
import { useSettingsStore } from "@/stores/settings-store";
import type { SpeechSegment } from "@/types";

// Developer-only audio diagnostics. Hidden from end users; shown in development
// or when NEXT_PUBLIC_DEBUG_AUDIO=true (e.g. for on-device debugging).
const DEBUG_AUDIO =
  process.env.NODE_ENV === "development" || process.env.NEXT_PUBLIC_DEBUG_AUDIO === "true";

export interface RecordResult {
  transcript: string;
  segments: SpeechSegment[];
  durationSec: number;
  audioUrl: string | null;
}

interface RecordPanelProps {
  onComplete: (res: RecordResult) => void;
  disabled?: boolean;
  /** Auto-stop after this many seconds (e.g. story = 60). */
  maxSeconds?: number;
  /** Allow editing/confirming the transcript before submitting. */
  allowEdit?: boolean;
  submitting?: boolean;
  ctaLabel?: string;
}

export function RecordPanel({ onComplete, disabled, maxSeconds, allowEdit = true, submitting, ctaLabel = "Submit" }: RecordPanelProps) {
  const audioQuality = useSettingsStore((s) => s.audioQuality);
  const recorder = useRecorder({ quality: audioQuality });
  const [elapsed, setElapsed] = useState(0);
  const [phase, setPhase] = useState<"idle" | "recording" | "review">("idle");
  const [editedTranscript, setEditedTranscript] = useState("");
  const [userEdited, setUserEdited] = useState(false);
  const captured = useRef<RecordResult | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleStop = useCallback(() => {
    stopTimer();
    const res = recorder.stop();
    captured.current = { ...res, audioUrl: recorder.audioUrl };
    setUserEdited(false);
    setEditedTranscript(res.transcript);
    setPhase("review");
  }, [recorder, stopTimer]);

  const handleStart = useCallback(async () => {
    setElapsed(0);
    captured.current = null;
    const started = await recorder.start();
    if (!started) {
      stopTimer();
      setPhase("idle");
      return;
    }
    setPhase("recording");
    timerRef.current = setInterval(() => {
      setElapsed((e) => {
        const next = e + 1;
        if (maxSeconds && next >= maxSeconds) {
          // schedule stop on next tick to avoid setState-in-render
          setTimeout(() => handleStop(), 0);
        }
        return next;
      });
    }, 1000);
  }, [recorder, maxSeconds, handleStop, stopTimer]);

  const handleSubmit = useCallback(() => {
    const base = captured.current;
    if (!base) return;
    // Web Speech finalizes the last utterance just AFTER stop() returns, so the
    // synchronous snapshot can miss the final sentence. Prefer the live transcript
    // and segments (which include the late result) so nothing is dropped from scoring.
    const live = recorder.transcript.trim();
    const finalTranscript = (allowEdit ? editedTranscript : live || base.transcript).trim();
    onComplete({
      transcript: finalTranscript,
      segments: recorder.segments.length ? recorder.segments : base.segments,
      durationSec: base.durationSec,
      audioUrl: recorder.audioUrl,
    });
  }, [onComplete, editedTranscript, allowEdit, recorder.transcript, recorder.segments, recorder.audioUrl]);

  const handleRetry = useCallback(() => {
    recorder.reset();
    captured.current = null;
    setElapsed(0);
    setEditedTranscript("");
    setUserEdited(false);
    setPhase("idle");
  }, [recorder]);

  useEffect(() => () => stopTimer(), [stopTimer]);

  useEffect(() => {
    if (phase === "recording" && recorder.error && !recorder.recording) {
      stopTimer();
      setPhase("idle");
    }
  }, [phase, recorder.error, recorder.recording, stopTimer]);

  // Fold the late-finalized Web Speech result into the review text until the user
  // edits it, so the last sentence isn't lost (recognition flushes after stop()).
  useEffect(() => {
    if (phase !== "review" || userEdited) return;
    const live = recorder.transcript.trim();
    if (live && live !== editedTranscript) setEditedTranscript(live);
  }, [phase, userEdited, recorder.transcript, editedTranscript]);

  const diagnostics = recorder.diagnostics;
  const diagnosticRows = [
    ["navigator.userAgent", diagnostics.userAgent],
    ["window.isSecureContext", diagnostics.isSecureContext ? "true" : "false"],
    ["navigator.mediaDevices exists?", diagnostics.hasMediaDevices ? "true" : "false"],
    ["getUserMedia exists?", diagnostics.hasGetUserMedia ? "true" : "false"],
    ["window.MediaRecorder exists?", diagnostics.hasMediaRecorder ? "true" : "false"],
    ["speechRecognition exists?", diagnostics.hasSpeechRecognition ? "true" : "false"],
    ["speechSynthesis exists?", diagnostics.hasSpeechSynthesis ? "true" : "false"],
    ["Permissions API microphone state", diagnostics.microphonePermission],
    ["Current recording strategy", diagnostics.recordingStrategy],
    ["Detected platform", diagnostics.platform],
    ["Detected browser", diagnostics.browser],
  ];

  // No speech captured for a finished attempt → warn instead of silently scoring ~0.
  const reviewTranscript = (allowEdit ? editedTranscript : recorder.transcript).trim();
  const noSpeechDetected = phase === "review" && reviewTranscript.length === 0;

  return (
    <div className="space-y-4">
      {DEBUG_AUDIO && (
        <>
          <Alert variant={recorder.capabilityLevel === "A" ? "info" : recorder.capabilityLevel === "D" ? "destructive" : "warning"}>
            <Info className="h-4 w-4" />
            <AlertTitle>{recorder.capabilityLabel}</AlertTitle>
            <AlertDescription>
              <p>{recorder.recordingStrategy}</p>
              {recorder.limitation && <p className="mt-1">{recorder.limitation}</p>}
            </AlertDescription>
          </Alert>

          <div className="rounded-lg border bg-card p-3 text-xs">
            <div className="mb-2 font-medium text-foreground">Audio diagnostics (debug)</div>
            <div className="grid gap-2 sm:grid-cols-2">
              {diagnosticRows.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-md bg-muted/50 p-2">
                  <div className="text-muted-foreground">{label}</div>
                  <div className="break-words font-mono text-[11px] text-foreground">{value}</div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {recorder.error && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{recorder.error}</AlertDescription>
        </Alert>
      )}

      {!recorder.recognitionSupported && phase === "idle" && (
        <Alert variant="warning">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            Live transcription isn't supported in this browser (try Chrome or Edge). You can still record and type what
            you said.
          </AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col items-center gap-4 rounded-xl border bg-card p-6">
        {phase === "recording" ? (
          <>
            <div className="relative">
              <span className="absolute inset-0 animate-pulse-ring rounded-full bg-destructive/40" />
              <button
                onClick={handleStop}
                className="relative flex h-20 w-20 items-center justify-center rounded-full bg-destructive text-destructive-foreground shadow-lg"
                aria-label="Stop recording"
              >
                <Square className="h-7 w-7 fill-current" />
              </button>
            </div>
            <div className="text-center">
              <div className="font-mono text-2xl font-bold tabular-nums">{formatDuration(elapsed)}</div>
              <p className="text-sm text-muted-foreground">
                {maxSeconds ? `Recording — up to ${formatDuration(maxSeconds)}` : "Recording… tap to stop"}
              </p>
            </div>
            {/* Live mic input-level meter */}
            <div className="flex w-full max-w-xs items-center gap-2" aria-hidden>
              <Volume2 className="h-4 w-4 text-muted-foreground" />
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-100", recorder.inputLevel > 0.05 ? "bg-success" : "bg-muted-foreground/40")}
                  style={{ width: `${Math.min(100, Math.round(recorder.inputLevel * 100))}%` }}
                />
              </div>
            </div>
            {recorder.noiseWarning && (
              <p className="text-center text-xs text-warning-foreground">
                ⚠ High background noise detected — try a quieter spot for a better score.
              </p>
            )}
            {(recorder.interim || recorder.transcript) && (
              <p className="max-h-32 w-full overflow-y-auto rounded-lg bg-muted p-3 text-center text-sm">
                {recorder.transcript} <span className="text-muted-foreground">{recorder.interim}</span>
              </p>
            )}
          </>
        ) : phase === "review" ? (
          <div className="w-full space-y-3">
            <p className="text-center text-sm font-medium text-muted-foreground">Review your response</p>
            {noSpeechDetected && (
              <Alert variant="warning">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>No speech recognized</AlertTitle>
                <AlertDescription>
                  {recorder.audioUrl
                    ? "Your audio recorded, but it couldn't be converted to text for scoring. "
                    : "We didn't catch any speech. "}
                  {allowEdit
                    ? "Re-record in a quieter spot, or type what you said below before submitting."
                    : "Re-record before saving, or skip this question — submitting now will score zero."}
                </AlertDescription>
              </Alert>
            )}
            {allowEdit ? (
              <Textarea
                value={editedTranscript}
                onChange={(e) => {
                  setUserEdited(true);
                  setEditedTranscript(e.target.value);
                }}
                rows={3}
                placeholder="What you said will appear here. Edit if the transcription missed anything."
              />
            ) : (
              <p className="rounded-lg bg-muted p-3 text-sm">{editedTranscript || "(no speech detected)"}</p>
            )}
            {recorder.audioUrl && <audio controls src={recorder.audioUrl} className="w-full" />}
            <div className="flex gap-2">
              <Button variant="outline" onClick={handleRetry} disabled={submitting} className="flex-1">
                <RotateCcw className="h-4 w-4" /> Re-record
              </Button>
              <Button onClick={handleSubmit} disabled={submitting} className="flex-1">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {ctaLabel}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <button
              onClick={handleStart}
              disabled={disabled || !recorder.supported}
              className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform hover:scale-105 disabled:opacity-50"
              aria-label="Start recording"
            >
              <Mic className="h-8 w-8" />
            </button>
            <p className="text-sm text-muted-foreground">
              {recorder.supported
                ? recorder.capabilityLevel === "C"
                  ? "Tap the mic for speech recognition only"
                  : "Tap the mic to start speaking"
                : "Microphone not available in this browser"}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
