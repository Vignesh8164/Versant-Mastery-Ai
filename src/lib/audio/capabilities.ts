"use client";

export type RecordingCapabilityLevel = "A" | "B" | "C" | "D";

export interface AudioDiagnostics {
  userAgent: string;
  isSecureContext: boolean;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  hasMediaRecorder: boolean;
  hasSpeechRecognition: boolean;
  hasSpeechSynthesis: boolean;
  microphonePermission: PermissionState | "unknown";
  recordingStrategy: string;
  platform: string;
  browser: string;
  isMobile: boolean;
  level: RecordingCapabilityLevel;
  levelLabel: string;
  limitation: string | null;
}

export const EMPTY_AUDIO_DIAGNOSTICS: AudioDiagnostics = {
  userAgent: "server",
  isSecureContext: false,
  hasMediaDevices: false,
  hasGetUserMedia: false,
  hasMediaRecorder: false,
  hasSpeechRecognition: false,
  hasSpeechSynthesis: false,
  microphonePermission: "unknown",
  recordingStrategy: "Detecting browser audio support",
  platform: "Unknown",
  browser: "Unknown",
  isMobile: false,
  level: "D",
  levelLabel: "Unsupported",
  limitation: null,
};

/** True for phones/tablets, where MediaRecorder + SpeechRecognition can't share the mic. */
export function isMobileUserAgent(userAgent: string): boolean {
  return /android|iphone|ipad|ipod/i.test(userAgent);
}

function detectPlatform(userAgent: string): string {
  if (/android/i.test(userAgent)) return "Android";
  if (/iphone|ipad|ipod/i.test(userAgent)) return "iOS";
  if (/windows/i.test(userAgent)) return "Windows";
  if (/mac os x|macintosh/i.test(userAgent)) return "macOS";
  if (/linux/i.test(userAgent)) return "Linux";
  return "Unknown";
}

function detectBrowser(userAgent: string): string {
  if (/edg\//i.test(userAgent)) return "Edge";
  if (/opr\//i.test(userAgent)) return "Opera";
  if (/samsungbrowser/i.test(userAgent)) return "Samsung Internet";
  if (/firefox\//i.test(userAgent)) return "Firefox";
  if (/crios\//i.test(userAgent)) return "Chrome iOS";
  if (/chrome\//i.test(userAgent) && /android/i.test(userAgent)) return "Chrome Android";
  if (/chrome\//i.test(userAgent)) return "Chrome";
  if (/safari\//i.test(userAgent)) return "Safari";
  return "Unknown";
}

function describeLevel(args: {
  isSecureContext: boolean;
  hasGetUserMedia: boolean;
  hasMediaRecorder: boolean;
  hasSpeechRecognition: boolean;
}): Pick<AudioDiagnostics, "level" | "levelLabel" | "recordingStrategy" | "limitation"> {
  const { isSecureContext, hasGetUserMedia, hasMediaRecorder, hasSpeechRecognition } = args;

  if (hasGetUserMedia && hasMediaRecorder) {
    return {
      level: "A",
      levelLabel: "Level A - full audio recording",
      recordingStrategy: hasSpeechRecognition ? "MediaRecorder with live speech recognition" : "MediaRecorder with manual transcript entry",
      limitation: hasSpeechRecognition ? null : "Live transcription is unavailable, but microphone audio recording is available.",
    };
  }

  if (hasGetUserMedia) {
    return {
      level: "B",
      levelLabel: "Level B - microphone access only",
      recordingStrategy: hasSpeechRecognition ? "Speech recognition with microphone permission" : "Microphone permission check only",
      limitation: "This browser can access the microphone but cannot create browser audio recordings with MediaRecorder.",
    };
  }

  if (hasSpeechRecognition) {
    return {
      level: "C",
      levelLabel: "Level C - speech recognition only",
      recordingStrategy: "SpeechRecognition transcript only",
      limitation: isSecureContext
        ? "Audio recording is unavailable, but the browser exposes speech recognition."
        : "This page is not a secure context. Chrome hides microphone recording APIs on HTTP LAN addresses.",
    };
  }

  return {
    level: "D",
    levelLabel: "Level D - unsupported",
    recordingStrategy: "No browser recording strategy available",
    limitation: isSecureContext
      ? "This browser does not expose the required microphone APIs."
      : "Microphone capture requires HTTPS or localhost. HTTP LAN addresses such as 192.168.x.x are not enough.",
  };
}

export function collectAudioDiagnostics(permission: PermissionState | "unknown" = "unknown"): AudioDiagnostics {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return { ...EMPTY_AUDIO_DIAGNOSTICS, microphonePermission: permission };
  }

  const userAgent = navigator.userAgent || "Unknown";
  const hasMediaDevices = !!navigator.mediaDevices;
  const hasGetUserMedia = typeof navigator.mediaDevices?.getUserMedia === "function";
  const hasMediaRecorder = typeof window.MediaRecorder !== "undefined";
  const hasSpeechRecognition = typeof window.SpeechRecognition !== "undefined" || typeof window.webkitSpeechRecognition !== "undefined";
  const hasSpeechSynthesis = "speechSynthesis" in window;
  const secure = window.isSecureContext;
  const level = describeLevel({ isSecureContext: secure, hasGetUserMedia, hasMediaRecorder, hasSpeechRecognition });

  return {
    userAgent,
    isSecureContext: secure,
    hasMediaDevices,
    hasGetUserMedia,
    hasMediaRecorder,
    hasSpeechRecognition,
    hasSpeechSynthesis,
    microphonePermission: permission,
    platform: detectPlatform(userAgent),
    browser: detectBrowser(userAgent),
    isMobile: isMobileUserAgent(userAgent),
    ...level,
  };
}
