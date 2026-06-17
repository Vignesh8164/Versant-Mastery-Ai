"use client";

import { useEffect, useState } from "react";
import { Download, WifiOff, X, CloudUpload } from "lucide-react";
import { cn } from "@/lib/utils";
import { useOfflineSync } from "@/hooks/use-offline-sync";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

const DISMISS_KEY = "versant-install-dismissed";

/**
 * App-wide PWA helpers, mounted once in the root layout:
 *  - Android/Chrome "Add to home screen" install prompt (dismissible)
 *  - Offline status indicator
 */
export function PwaManager() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstall, setShowInstall] = useState(false);
  const [online, setOnline] = useState(true);
  const pendingSync = useOfflineSync();

  useEffect(() => {
    setOnline(navigator.onLine);
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      const standalone = window.matchMedia("(display-mode: standalone)").matches;
      const dismissed = localStorage.getItem(DISMISS_KEY) === "1";
      if (!standalone && !dismissed) {
        setDeferred(e as BeforeInstallPromptEvent);
        setShowInstall(true);
      }
    };
    const onInstalled = () => setShowInstall(false);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice.catch(() => undefined);
    setShowInstall(false);
    setDeferred(null);
  };

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, "1");
    setShowInstall(false);
  };

  return (
    <>
      {/* Offline indicator */}
      <div
        className={cn(
          "fixed inset-x-0 top-0 z-[60] flex items-center justify-center gap-2 bg-warning px-3 py-1.5 text-center text-xs font-medium text-warning-foreground transition-transform duration-300",
          online ? "-translate-y-full" : "translate-y-0",
        )}
        role="status"
        aria-hidden={online}
      >
        <WifiOff className="h-3.5 w-3.5" /> You're offline — using cached content & local AI.
      </div>

      {/* Pending offline-sync pill (shown when online with queued attempts) */}
      {online && pendingSync > 0 && (
        <div className="fixed left-1/2 top-2 z-[58] flex -translate-x-1/2 items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-xs font-medium shadow-sm">
          <CloudUpload className="h-3.5 w-3.5 animate-pulse text-primary" />
          Syncing {pendingSync} {pendingSync === 1 ? "attempt" : "attempts"}…
        </div>
      )}

      {/* Install prompt */}
      {showInstall && (
        <div className="fixed inset-x-3 bottom-[88px] z-[55] mx-auto max-w-sm rounded-xl border bg-card p-4 shadow-lg md:inset-x-auto md:bottom-4 md:right-4 md:left-auto">
          <button onClick={dismiss} className="absolute right-2 top-2 rounded p-1 text-muted-foreground hover:bg-accent" aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <Download className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-semibold">Install Versant Mastery</p>
              <p className="text-xs text-muted-foreground">Add to your home screen for a full-screen, offline-ready app.</p>
              <div className="mt-2 flex gap-2">
                <button onClick={install} className="rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground">
                  Install
                </button>
                <button onClick={dismiss} className="rounded-lg border px-3 py-1.5 text-xs font-medium">
                  Not now
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
