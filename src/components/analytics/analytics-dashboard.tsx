"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Line,
  LineChart,
  Bar,
  BarChart,
  Pie,
  PieChart,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Download, FileText, Loader2, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

const COLORS = ["#6366f1", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981", "#06b6d4", "#ef4444"];

interface Summary {
  avgOverall: number;
  level: number;
  currentStreak: number;
  totalSessions: number;
  totalPracticeMinutes: number;
  lastMockScore: number | null;
  skills: Record<string, number>;
}
interface Trends {
  daily: { date: string; sessions: number; minutes: number; xp: number; avgScore: number }[];
  skillTrends: { date: string; fluency: number; pronunciation: number; vocabulary: number; sentenceMastery: number }[];
  moduleDistribution: { module: string; label: string; count: number }[];
  mockHistory: { date: string; overall: number }[];
}

const tooltipStyle = {
  borderRadius: 8,
  border: "1px solid hsl(var(--border))",
  background: "hsl(var(--popover))",
  fontSize: 12,
};

export function AnalyticsDashboard() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [trends, setTrends] = useState<Trends | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, t] = await Promise.all([
        fetch("/api/analytics/summary", { cache: "no-store" }).then((r) => r.json()),
        fetch("/api/analytics/trends?days=30", { cache: "no-store" }).then((r) => r.json()),
      ]);
      setSummary(s);
      setTrends(t);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const exportPdf = async () => {
    if (!summary) return;
    setExporting(true);
    try {
      const { jsPDF } = await import("jspdf");
      const autoTable = (await import("jspdf-autotable")).default;
      const doc = new jsPDF();
      doc.setFontSize(18);
      doc.text("Versant Mastery AI — Progress Report", 14, 20);
      doc.setFontSize(10);
      doc.setTextColor(120);
      doc.text(`Generated ${new Date().toLocaleString()}`, 14, 27);

      autoTable(doc, {
        startY: 34,
        head: [["Metric", "Value"]],
        body: [
          ["Level", String(summary.level)],
          ["Overall average", String(summary.avgOverall)],
          ["Current streak", `${summary.currentStreak} days`],
          ["Total sessions", String(summary.totalSessions)],
          ["Practice minutes", String(summary.totalPracticeMinutes)],
          ["Last mock score", summary.lastMockScore != null ? String(summary.lastMockScore) : "—"],
        ],
      });

      autoTable(doc, {
        head: [["Skill", "Average score"]],
        body: Object.entries(summary.skills).map(([k, v]) => [k, String(Math.round(v))]),
      });

      doc.save("versant-progress-report.pdf");
      toast({ title: "PDF exported", description: "Your progress report has been downloaded." });
    } catch {
      toast({ title: "Export failed", description: "Could not generate the PDF.", variant: "destructive" });
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const cards = summary
    ? [
        { label: "Overall avg", value: summary.avgOverall },
        { label: "Level", value: summary.level },
        { label: "Streak", value: `${summary.currentStreak}d` },
        { label: "Sessions", value: summary.totalSessions },
        { label: "Minutes", value: summary.totalPracticeMinutes },
        { label: "Best mock", value: summary.lastMockScore ?? "—" },
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <TrendingUp className="h-6 w-6 text-primary" /> Analytics
          </h1>
          <p className="text-muted-foreground">Track your progress across every skill over time.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <a href="/api/export/csv" download>
              <Download className="h-4 w-4" /> CSV
            </a>
          </Button>
          <Button onClick={exportPdf} disabled={exporting}>
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />} PDF report
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{c.value}</div>
              <div className="text-xs text-muted-foreground">{c.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Skill trends */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Skill trends</CardTitle>
            <CardDescription>Average scores per skill over time.</CardDescription>
          </CardHeader>
          <CardContent>
            {trends?.skillTrends.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trends.skillTrends} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="fluency" stroke={COLORS[0]} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="pronunciation" stroke={COLORS[1]} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="vocabulary" stroke={COLORS[2]} strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="sentenceMastery" stroke={COLORS[4]} strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart />
            )}
          </CardContent>
        </Card>

        {/* Daily activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Daily activity</CardTitle>
            <CardDescription>Minutes practiced per day.</CardDescription>
          </CardHeader>
          <CardContent>
            {trends?.daily.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={trends.daily} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="minutes" fill={COLORS[0]} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart />
            )}
          </CardContent>
        </Card>

        {/* Module distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Practice distribution</CardTitle>
            <CardDescription>Where you've spent your reps.</CardDescription>
          </CardHeader>
          <CardContent>
            {trends?.moduleDistribution.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={trends.moduleDistribution} dataKey="count" nameKey="label" cx="50%" cy="50%" outerRadius={90} label={(e) => e.label}>
                    {trends.moduleDistribution.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart />
            )}
          </CardContent>
        </Card>

        {/* Mock history */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Mock test scores</CardTitle>
            <CardDescription>Your overall score on full mock tests.</CardDescription>
          </CardHeader>
          <CardContent>
            {trends?.mockHistory.length ? (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={trends.mockHistory} margin={{ left: -20, right: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line type="monotone" dataKey="overall" stroke={COLORS[2]} strokeWidth={2.5} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <EmptyChart note="Take a mock test to see your scores here." />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function EmptyChart({ note = "Not enough data yet — keep practicing!" }: { note?: string }) {
  return <div className="flex h-[260px] items-center justify-center text-sm text-muted-foreground">{note}</div>;
}
