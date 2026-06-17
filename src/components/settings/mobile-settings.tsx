"use client";

import { useRef, useState } from "react";
import { BellRing, DatabaseBackup, Download, Upload, Trash2, Loader2, Smartphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useSettingsStore } from "@/stores/settings-store";
import { scheduleReminders, cancelReminders, isNativePlatform } from "@/lib/notifications";

export function MobileSettings() {
  const s = useSettingsStore();
  const { toast } = useToast();
  const [applying, setApplying] = useState(false);
  const [clearing, setClearing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const applyReminders = async () => {
    setApplying(true);
    try {
      const [h, m] = s.reminderTime.split(":").map((n) => parseInt(n, 10));
      if (!s.remindersEnabled && !s.streakReminder) {
        await cancelReminders();
        toast({ title: "Reminders off", description: "All practice reminders cancelled." });
        return;
      }
      const { scheduled, native } = await scheduleReminders({
        daily: s.remindersEnabled,
        streak: s.streakReminder,
        hour: isNaN(h) ? 18 : h,
        minute: isNaN(m) ? 0 : m,
      });
      if (scheduled) toast({ title: "Reminders scheduled", description: "You'll get practice nudges on this device." });
      else if (!native)
        toast({
          title: "Heads up",
          description: "Scheduled reminders need the installed Android app. We enabled web notifications instead.",
        });
      else toast({ title: "Permission needed", description: "Allow notifications to receive reminders.", variant: "destructive" });
    } finally {
      setApplying(false);
    }
  };

  const exportBackup = () => {
    const data: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith("versant-")) data[key] = localStorage.getItem(key) ?? "";
    }
    const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `versant-local-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Backup downloaded", description: "Your local settings & queued attempts were saved." });
  };

  const importBackup = async (file: File) => {
    try {
      const parsed = JSON.parse(await file.text());
      if (!parsed?.data || typeof parsed.data !== "object") throw new Error("bad file");
      Object.entries(parsed.data).forEach(([k, v]) => localStorage.setItem(k, String(v)));
      toast({ title: "Backup restored", description: "Reloading to apply…" });
      setTimeout(() => location.reload(), 800);
    } catch {
      toast({ title: "Invalid backup file", variant: "destructive" });
    }
  };

  const clearCache = async () => {
    setClearing(true);
    try {
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
      if (typeof caches !== "undefined") {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      toast({ title: "Cache cleared", description: "Reloading the latest version…" });
      setTimeout(() => location.reload(), 800);
    } finally {
      setClearing(false);
    }
  };

  return (
    <>
      {/* Reminders */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BellRing className="h-4 w-4 text-primary" /> Practice Reminders
          </CardTitle>
          <CardDescription>Daily nudges and streak reminders to keep you practicing.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isNativePlatform() && (
            <Alert variant="info">
              <Smartphone className="h-4 w-4" />
              <AlertDescription>
                Scheduled reminders work best in the installed Android app. In the browser they rely on web
                notifications, which the OS may limit.
              </AlertDescription>
            </Alert>
          )}
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <div className="text-sm font-medium">Daily practice reminder</div>
              <div className="text-xs text-muted-foreground">A nudge at your chosen time each day.</div>
            </div>
            <Switch checked={s.remindersEnabled} onCheckedChange={(v) => s.setReminders({ remindersEnabled: v })} />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <div className="text-sm font-medium">Streak reminder</div>
              <div className="text-xs text-muted-foreground">Evening reminder so you don't lose your streak.</div>
            </div>
            <Switch checked={s.streakReminder} onCheckedChange={(v) => s.setReminders({ streakReminder: v })} />
          </div>
          <div className="flex items-end gap-3">
            <div className="space-y-2">
              <Label htmlFor="reminderTime">Daily reminder time</Label>
              <Input
                id="reminderTime"
                type="time"
                value={s.reminderTime}
                onChange={(e) => s.setReminders({ reminderTime: e.target.value })}
                className="max-w-[140px]"
              />
            </div>
            <Button onClick={applyReminders} disabled={applying}>
              {applying ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />} Apply
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Backup & cache */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <DatabaseBackup className="h-4 w-4 text-primary" /> Backup & Storage
          </CardTitle>
          <CardDescription>Back up your local preferences & offline queue, or clear cached data.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={exportBackup}>
            <Download className="h-4 w-4" /> Export backup
          </Button>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4" /> Restore backup
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && importBackup(e.target.files[0])}
          />
          <Button variant="outline" asChild>
            <a href="/api/export/csv" download>
              <Download className="h-4 w-4" /> Progress CSV
            </a>
          </Button>
          <Button variant="outline" onClick={clearCache} disabled={clearing}>
            {clearing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Clear app cache
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
