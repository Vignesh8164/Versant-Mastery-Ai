"use client";

/**
 * Offline practice synchronization.
 * Attempts made while offline are queued in localStorage and replayed to the
 * scoring API automatically when connectivity returns, so XP / history / streaks
 * catch up. (Live per-attempt feedback still requires a connection.)
 */

const KEY = "versant-offline-queue";

export interface QueuedAttempt {
  id: string;
  body: unknown;
  ts: number;
}

function read(): QueuedAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(q: QueuedAttempt[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(q));
  } catch {
    /* storage full / unavailable */
  }
}

function uid(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  }
}

export function enqueueAttempt(body: unknown): void {
  const q = read();
  q.push({ id: uid(), body, ts: Date.now() });
  write(q);
}

export function pendingCount(): number {
  return read().length;
}

export function clearQueue(): void {
  write([]);
}

/** Replay queued attempts to the server; returns the number successfully synced. */
export async function flushQueue(): Promise<number> {
  const q = read();
  if (q.length === 0) return 0;
  const remaining: QueuedAttempt[] = [];
  let synced = 0;
  for (const item of q) {
    try {
      const res = await fetch("/api/practice/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.body),
      });
      if (res.ok) synced++;
      else if (res.status >= 400 && res.status < 500) synced++; // drop permanently-bad items
      else remaining.push(item);
    } catch {
      remaining.push(item); // still offline — keep for next time
    }
  }
  write(remaining);
  return synced;
}
