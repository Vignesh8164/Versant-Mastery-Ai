"use client";

import { Capacitor } from "@capacitor/core";

const DAILY_ID = 1001;
const STREAK_ID = 1002;

export function isNativePlatform(): boolean {
  try {
    return typeof window !== "undefined" && Capacitor?.isNativePlatform?.() === true;
  } catch {
    return false;
  }
}

/** Request notification permission (native LocalNotifications, else web Notification API). */
export async function requestNotificationPermission(): Promise<boolean> {
  if (isNativePlatform()) {
    const { LocalNotifications } = await import("@capacitor/local-notifications");
    const res = await LocalNotifications.requestPermissions();
    return res.display === "granted";
  }
  if (typeof window !== "undefined" && "Notification" in window) {
    const p = await Notification.requestPermission();
    return p === "granted";
  }
  return false;
}

export interface ReminderConfig {
  daily: boolean;
  streak: boolean;
  hour: number;
  minute: number;
}

/**
 * Schedule daily practice + streak reminders.
 * On native Android these are OS-scheduled (persist across reboots). On the
 * web/PWA, background scheduling isn't available without push, so this only
 * ensures permission — returns native:false so the UI can explain.
 */
export async function scheduleReminders(cfg: ReminderConfig): Promise<{ scheduled: boolean; native: boolean }> {
  if (!isNativePlatform()) {
    if (cfg.daily || cfg.streak) await requestNotificationPermission();
    return { scheduled: false, native: false };
  }
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  const granted = await requestNotificationPermission();
  if (!granted) return { scheduled: false, native: true };

  await LocalNotifications.cancel({ notifications: [{ id: DAILY_ID }, { id: STREAK_ID }] });

  const notifications: any[] = [];
  if (cfg.daily) {
    notifications.push({
      id: DAILY_ID,
      title: "Time to practice English 🎤",
      body: "A few minutes of speaking keeps your Versant skills sharp.",
      schedule: { on: { hour: cfg.hour, minute: cfg.minute }, repeats: true, allowWhileIdle: true },
    });
  }
  if (cfg.streak) {
    notifications.push({
      id: STREAK_ID,
      title: "Don't break your streak! 🔥",
      body: "Practice today to keep your daily streak alive.",
      schedule: { on: { hour: 20, minute: 0 }, repeats: true, allowWhileIdle: true },
    });
  }
  if (notifications.length) await LocalNotifications.schedule({ notifications });
  return { scheduled: true, native: true };
}

export async function cancelReminders(): Promise<void> {
  if (!isNativePlatform()) return;
  const { LocalNotifications } = await import("@capacitor/local-notifications");
  await LocalNotifications.cancel({ notifications: [{ id: DAILY_ID }, { id: STREAK_ID }] });
}
