import { readFile } from "node:fs/promises";
import path from "node:path";
import { getCurrentUser } from "@/lib/auth/session";
import { forbidden, serverError, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Stream a copy of the SQLite database file for backup (admin only). */
export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();
  if (user.role !== "admin") return forbidden("Admin access required.");

  // DATABASE_URL is "file:./dev.db" relative to the /prisma directory.
  const url = process.env.DATABASE_URL ?? "file:./dev.db";
  const rel = url.replace(/^file:/, "");
  const dbPath = path.resolve(process.cwd(), "prisma", rel);

  try {
    const buf = await readFile(dbPath);
    const stamp = new Date().toISOString().slice(0, 10);
    return new Response(buf, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="versant-backup-${stamp}.db"`,
      },
    });
  } catch (err) {
    console.error("backup error", err);
    return serverError("Could not read the database file.");
  }
}
