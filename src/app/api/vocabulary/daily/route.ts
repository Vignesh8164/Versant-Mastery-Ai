import { getCurrentUser } from "@/lib/auth/session";
import { getDailyVocabulary } from "@/lib/content/repository";
import { ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(req.url);
  const limit = Math.min(Math.max(Number(searchParams.get("limit") ?? 10), 1), 30);

  const words = await getDailyVocabulary(user.id, limit);
  return ok({ words });
}
