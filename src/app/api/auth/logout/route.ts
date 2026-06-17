import { destroySession } from "@/lib/auth/session";
import { ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  await destroySession();
  return ok({ success: true });
}
