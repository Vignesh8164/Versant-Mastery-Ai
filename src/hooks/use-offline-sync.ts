"use client";

import { useEffect, useState } from "react";
import { flushQueue, pendingCount } from "@/lib/offline-queue";
import { useToast } from "@/hooks/use-toast";

/**
 * Watches the offline attempt queue and flushes it whenever connectivity
 * returns. Returns the current pending count for display.
 */
export function useOfflineSync(): number {
  const [pending, setPending] = useState(0);
  const { toast } = useToast();

  useEffect(() => {
    let cancelled = false;
    const refresh = () => !cancelled && setPending(pendingCount());

    const sync = async () => {
      if (!navigator.onLine || pendingCount() === 0) return;
      const n = await flushQueue();
      refresh();
      if (n > 0) toast({ title: "Synced", description: `${n} offline ${n === 1 ? "attempt" : "attempts"} uploaded.` });
    };

    refresh();
    void sync(); // attempt on mount
    window.addEventListener("online", sync);
    const interval = setInterval(refresh, 5000);
    return () => {
      cancelled = true;
      window.removeEventListener("online", sync);
      clearInterval(interval);
    };
  }, [toast]);

  return pending;
}
