"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Settings as SettingsIcon, Cpu, Mic, Volume2, Target, Save, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { useAppStore } from "@/stores/app-store";
import { useSettingsStore, type SttEngine } from "@/stores/settings-store";
import { useTextToSpeech } from "@/hooks/use-text-to-speech";
import { MobileSettings } from "@/components/settings/mobile-settings";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { ollama, ollamaLoading, fetchOllama } = useAppStore();
  const settings = useSettingsStore();
  const tts = useTextToSpeech();
  const { toast } = useToast();

  const [targetScore, setTargetScore] = useState(70);
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchOllama();
    (async () => {
      const res = await fetch("/api/settings", { cache: "no-store" });
      if (res.ok) {
        const { settings: s } = await res.json();
        settings.setMany({
          ollamaModel: s.ollamaModel,
          sttEngine: s.sttEngine,
          ttsVoiceURI: s.ttsVoice,
          ttsRate: s.ttsRate,
          autoPlayPrompts: s.autoPlayPrompts,
        });
        if (typeof s.targetScore === "number") setTargetScore(s.targetScore);
        if (s.theme) setTheme(s.theme);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ollamaModel: settings.ollamaModel,
          sttEngine: settings.sttEngine,
          ttsVoice: settings.ttsVoiceURI,
          ttsRate: settings.ttsRate,
          autoPlayPrompts: settings.autoPlayPrompts,
          theme: theme as "light" | "dark" | "system",
          targetScore,
        }),
      });
      if (res.ok) toast({ title: "Settings saved", description: "Your preferences have been updated." });
      else toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <SettingsIcon className="h-6 w-6" /> Settings
        </h1>
        <p className="text-muted-foreground">Configure your local AI model, speech engines and preferences.</p>
      </div>

      {/* AI model */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Cpu className="h-4 w-4 text-primary" /> AI Model (Ollama)
          </CardTitle>
          <CardDescription>Used for content generation and AI feedback. Detected automatically.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2 text-sm">
            <span>Status:</span>
            {ollamaLoading ? (
              <Badge variant="secondary">
                <Loader2 className="mr-1 h-3 w-3 animate-spin" /> Checking…
              </Badge>
            ) : ollama?.available ? (
              <Badge variant="success">
                <CheckCircle2 className="mr-1 h-3 w-3" /> Connected · {ollama.models.length} model(s)
              </Badge>
            ) : (
              <Badge variant="warning">
                <XCircle className="mr-1 h-3 w-3" /> Offline — local fallback active
              </Badge>
            )}
          </div>

          {!ollama?.available && !ollamaLoading && (
            <Alert variant="info">
              <AlertDescription>
                Ollama isn't running. Install it from{" "}
                <a className="font-medium underline" href="https://ollama.com" target="_blank" rel="noreferrer">
                  ollama.com
                </a>{" "}
                and run <code className="rounded bg-muted px-1">ollama pull llama3</code>. The app still works fully without it.
              </AlertDescription>
            </Alert>
          )}

          <div className="space-y-2">
            <Label>Preferred model</Label>
            <Select
              value={settings.ollamaModel ?? "__default__"}
              onValueChange={(v) => settings.setOllamaModel(v === "__default__" ? null : v)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Server default" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__default__">Server default (auto)</SelectItem>
                {ollama?.models.map((m) => (
                  <SelectItem key={m.name} value={m.name}>
                    {m.name} {m.parameterSize ? `· ${m.parameterSize}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Speech recognition */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Mic className="h-4 w-4 text-primary" /> Speech Recognition
          </CardTitle>
          <CardDescription>How your spoken responses are transcribed.</CardDescription>
        </CardHeader>
        <CardContent>
          <RadioGroup value={settings.sttEngine} onValueChange={(v) => settings.setSttEngine(v as SttEngine)} className="gap-3">
            {[
              { v: "auto", label: "Automatic", desc: "Use the best available engine (recommended)." },
              { v: "browser", label: "Browser (Web Speech API)", desc: "Zero-install, works in Chrome & Edge." },
              { v: "whisper", label: "Local Whisper", desc: "Higher accuracy if a Whisper server is running." },
            ].map((o) => (
              <label key={o.v} className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 hover:bg-accent">
                <RadioGroupItem value={o.v} className="mt-1" />
                <div>
                  <div className="text-sm font-medium">{o.label}</div>
                  <div className="text-xs text-muted-foreground">{o.desc}</div>
                </div>
              </label>
            ))}
          </RadioGroup>

          <div className="mt-4 space-y-2">
            <Label>Recording quality</Label>
            <div className="flex gap-2">
              {(["standard", "high"] as const).map((q) => (
                <Button
                  key={q}
                  type="button"
                  variant={settings.audioQuality === q ? "default" : "outline"}
                  size="sm"
                  onClick={() => settings.setAudioQuality(q)}
                  className="capitalize"
                >
                  {q === "standard" ? "Standard (saves data)" : "High (clearer)"}
                </Button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">
              High quality uses 48&nbsp;kHz / 128&nbsp;kbps audio. Noise suppression, echo cancellation and automatic
              gain are always on for mobile mics.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Text to speech */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Volume2 className="h-4 w-4 text-primary" /> Text-to-Speech (prompts)
          </CardTitle>
          <CardDescription>Voice used to read sentences and questions aloud.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Voice</Label>
            <div className="flex gap-2">
              <Select value={settings.ttsVoiceURI ?? "__default__"} onValueChange={(v) => settings.setTtsVoice(v === "__default__" ? null : v)}>
                <SelectTrigger>
                  <SelectValue placeholder="Default English voice" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__default__">Default English voice</SelectItem>
                  {tts.voices.map((v) => (
                    <SelectItem key={v.voiceURI} value={v.voiceURI}>
                      {v.name} ({v.lang})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={() => tts.speak("This is how prompts will sound.", { rate: settings.ttsRate, voiceURI: settings.ttsVoiceURI })}>
                Test
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label>Speech rate</Label>
              <span className="text-sm text-muted-foreground">{settings.ttsRate.toFixed(1)}×</span>
            </div>
            <Slider min={0.5} max={1.5} step={0.1} value={[settings.ttsRate]} onValueChange={([v]) => settings.setTtsRate(v)} />
          </div>
          <div className="flex items-center justify-between rounded-lg border p-3">
            <div>
              <div className="text-sm font-medium">Auto-play prompts</div>
              <div className="text-xs text-muted-foreground">Speak the sentence/question automatically.</div>
            </div>
            <Switch checked={settings.autoPlayPrompts} onCheckedChange={settings.setAutoPlayPrompts} />
          </div>
        </CardContent>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Target className="h-4 w-4 text-primary" /> Goals & Appearance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="target">Target Versant score</Label>
            <Input id="target" type="number" min={10} max={90} value={targetScore} onChange={(e) => setTargetScore(Number(e.target.value))} className="max-w-[120px]" />
          </div>
          {mounted && (
            <div className="space-y-2">
              <Label>Theme</Label>
              <div className="flex gap-2">
                {(["light", "dark", "system"] as const).map((t) => (
                  <Button key={t} variant={theme === t ? "default" : "outline"} size="sm" onClick={() => setTheme(t)} className="capitalize">
                    {t}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mobile: reminders, backup & cache */}
      <MobileSettings />

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} size="lg">
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
        </Button>
      </div>
    </div>
  );
}
