import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function csvEscape(value: unknown): string {
  const s = String(value ?? "");
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const history = await prisma.practiceHistory.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 2000,
    select: { createdAt: true, module: true, difficulty: true, overallScore: true, wpm: true, durationSec: true, promptText: true },
  });

  const header = ["Date", "Module", "Difficulty", "Overall Score", "WPM", "Duration (s)", "Prompt"];
  const rows = history.map((h) =>
    [
      h.createdAt.toISOString(),
      h.module,
      h.difficulty ?? "",
      h.overallScore ?? "",
      h.wpm ?? "",
      h.durationSec ?? "",
      h.promptText ?? "",
    ]
      .map(csvEscape)
      .join(","),
  );
  const csv = [header.join(","), ...rows].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="versant-progress-${user.id.slice(0, 6)}.csv"`,
    },
  });
}
