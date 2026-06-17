"use client";

import { useCallback, useEffect, useState } from "react";
import { Shield, Database, Wand2, Loader2, RefreshCw, Download, FileBox } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAppStore } from "@/stores/app-store";

interface AdminStats {
  users: number;
  content: Record<string, number>;
  totalContent: number;
  mocks: number;
  attempts: number;
  jobs: { id: string; type: string; requested: number; generated: number; status: string; model: string | null }[];
}

const CONTENT_TYPES = [
  { value: "reading", label: "Reading passages" },
  { value: "repeat", label: "Repeat sentences" },
  { value: "short_answer", label: "Short-answer questions" },
  { value: "sentence_build", label: "Sentence builds" },
  { value: "story", label: "Story prompts" },
  { value: "open_question", label: "Open questions" },
];

export function AdminPanel() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [type, setType] = useState("repeat");
  const [count, setCount] = useState(100);
  const [difficulty, setDifficulty] = useState("all");
  const { ollama, fetchOllama } = useAppStore();
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/stats", { cache: "no-store" });
      if (res.ok) setStats(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    fetchOllama();
  }, [load, fetchOllama]);

  const generate = async () => {
    setGenerating(true);
    try {
      const res = await fetch("/api/content/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          count,
          difficulty: difficulty === "all" ? undefined : difficulty,
          model: ollama?.models[0]?.name,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: "Content generated", description: `Added ${data.generated} new ${type.replace("_", " ")} items.` });
        load();
      } else {
        toast({ title: "Generation failed", description: data.error, variant: "destructive" });
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <Shield className="h-6 w-6 text-primary" /> Admin Panel
          </h1>
          <p className="text-muted-foreground">Manage content, generate items and back up the database.</p>
        </div>
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          <RefreshCw className="h-4 w-4" /> Refresh
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Users", value: stats?.users ?? "—" },
          { label: "Total content", value: stats?.totalContent ?? "—" },
          { label: "Practice attempts", value: stats?.attempts ?? "—" },
          { label: "Mock tests", value: stats?.mocks ?? "—" },
        ].map((c) => (
          <Card key={c.label}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{loading ? <Loader2 className="h-5 w-5 animate-spin" /> : c.value}</div>
              <div className="text-xs text-muted-foreground">{c.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Content counts */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Content library</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {stats &&
            Object.entries(stats.content).map(([k, v]) => (
              <div key={k} className="rounded-lg border p-3 text-center">
                <div className="text-xl font-bold">{v}</div>
                <div className="text-xs capitalize text-muted-foreground">{k.replace("_", " ")}</div>
              </div>
            ))}
        </CardContent>
      </Card>

      {/* Generate */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Wand2 className="h-4 w-4 text-primary" /> Generate content
          </CardTitle>
          <CardDescription>
            Uses Ollama when available ({ollama?.available ? `${ollama.models.length} model(s)` : "offline → procedural fallback"}). Large batches always use the offline generator.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CONTENT_TYPES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Count</Label>
              <Input type="number" min={1} max={2000} value={count} onChange={(e) => setCount(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["all", "beginner", "intermediate", "advanced", "native"].map((d) => (
                    <SelectItem key={d} value={d} className="capitalize">
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={generate} disabled={generating}>
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />} Generate {count} items
          </Button>
        </CardContent>
      </Card>

      {/* Backup */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Database className="h-4 w-4 text-primary" /> Backup & export
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <a href="/api/admin/backup" download>
              <FileBox className="h-4 w-4" /> Download database backup
            </a>
          </Button>
          <Button variant="outline" asChild>
            <a href="/api/export/csv" download>
              <Download className="h-4 w-4" /> Export attempts (CSV)
            </a>
          </Button>
        </CardContent>
      </Card>

      {/* Jobs */}
      {stats && stats.jobs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent generation jobs</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.jobs.map((j) => (
              <div key={j.id} className="flex items-center justify-between rounded-lg border p-3 text-sm">
                <span className="capitalize">{j.type.replace("_", " ")}</span>
                <span className="text-muted-foreground">
                  {j.generated}/{j.requested}
                </span>
                <Badge variant={j.status === "completed" ? "success" : j.status === "failed" ? "destructive" : "secondary"}>
                  {j.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
