import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Mic,
  BookOpen,
  Repeat2,
  Blocks,
  Image as ImageIcon,
  MessageSquareText,
  BarChart3,
  Trophy,
  WifiOff,
  Cpu,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth/session";
import { Button } from "@/components/ui/button";

const FEATURES = [
  { icon: BookOpen, title: "Reading", desc: "Read aloud with pronunciation, WPM & fluency scoring." },
  { icon: Repeat2, title: "Repeat Sentence", desc: "Listen and repeat — measures listening & accuracy." },
  { icon: MessageSquareText, title: "Short Answer", desc: "Quick factual questions for recall & speed." },
  { icon: Blocks, title: "Sentence Build", desc: "Reorder words with drag-drop, voice or typing." },
  { icon: ImageIcon, title: "Story Retelling", desc: "30s prep, 60s speak — structure & vocabulary." },
  { icon: MessageSquareText, title: "Open Questions", desc: "Complex, rich answers with ideal examples." },
];

const HIGHLIGHTS = [
  { icon: Cpu, title: "Local AI (Ollama)", desc: "Auto-detects llama3, qwen, mistral & gemma. No paid APIs." },
  { icon: Mic, title: "Free Speech Engine", desc: "Browser Web Speech + optional local Whisper. No cloud STT." },
  { icon: WifiOff, title: "Works Offline", desc: "Local SQLite, local AI, local speech — runs with no internet." },
  { icon: BarChart3, title: "Deep Analytics", desc: "Fluency, pronunciation & mock-test trends over time." },
];

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect("/dashboard");

  return (
    <div className="min-h-screen bg-gradient-to-b from-background via-background to-accent/30">
      {/* Nav */}
      <header className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-2 font-bold text-lg">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Mic className="h-5 w-5" />
          </span>
          <span>
            Versant <span className="text-gradient">Mastery AI</span>
          </span>
        </div>
        <nav className="flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/register">Get started</Link>
          </Button>
        </nav>
      </header>

      {/* Hero */}
      <section className="container flex flex-col items-center py-20 text-center">
        <span className="mb-4 inline-flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-sm text-muted-foreground">
          <span className="h-2 w-2 animate-pulse rounded-full bg-success" /> 100% local & free — no OpenAI key required
        </span>
        <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-6xl">
          Master the <span className="text-gradient">Pearson Versant</span> test, one sentence at a time.
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
          An AI-powered speaking coach that simulates the full Versant assessment and gives detailed feedback on your
          fluency, pronunciation, vocabulary and confidence — powered entirely by local models.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button size="xl" asChild>
            <Link href="/register">
              Start practicing free <ArrowRight className="h-5 w-5" />
            </Link>
          </Button>
          <Button size="xl" variant="outline" asChild>
            <Link href="/login">I already have an account</Link>
          </Button>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Try the demo account — <code className="rounded bg-muted px-1.5 py-0.5">demo@versant.local</code> /{" "}
          <code className="rounded bg-muted px-1.5 py-0.5">demo1234</code>
        </p>
      </section>

      {/* Highlights */}
      <section className="container grid grid-cols-1 gap-4 py-8 sm:grid-cols-2 lg:grid-cols-4">
        {HIGHLIGHTS.map((h) => (
          <div key={h.title} className="rounded-xl border bg-card p-5 shadow-sm">
            <h.icon className="mb-3 h-7 w-7 text-primary" />
            <h3 className="font-semibold">{h.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{h.desc}</p>
          </div>
        ))}
      </section>

      {/* Modules */}
      <section className="container py-16">
        <h2 className="text-center text-3xl font-bold">Six Versant-style practice modules</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          Every part of the real test, plus a vocabulary trainer, fluency coach, daily plans and a full mock exam.
        </p>
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="group rounded-xl border bg-card p-6 shadow-sm transition-shadow hover:shadow-md">
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold">{f.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Closing CTA */}
      <section className="container py-16">
        <div className="rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 p-10 text-center text-white shadow-lg">
          <Trophy className="mx-auto h-10 w-10" />
          <h2 className="mt-4 text-3xl font-bold">Build real speaking confidence</h2>
          <p className="mx-auto mt-2 max-w-xl text-white/90">
            Earn XP, keep daily streaks, unlock achievements, and watch your scores climb toward your target.
          </p>
          <ul className="mx-auto mt-6 flex max-w-md flex-col gap-2 text-left text-sm">
            {["Detailed pronunciation reports", "Weakness-based daily practice plans", "Full timed mock Versant exam"].map(
              (t) => (
                <li key={t} className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 shrink-0" /> {t}
                </li>
              ),
            )}
          </ul>
          <Button size="lg" variant="secondary" className="mt-8" asChild>
            <Link href="/register">Create your free account</Link>
          </Button>
        </div>
      </section>

      <footer className="container py-8 text-center text-sm text-muted-foreground">
        Versant Mastery AI · Local · Private · Free. Not affiliated with Pearson.
      </footer>
    </div>
  );
}
