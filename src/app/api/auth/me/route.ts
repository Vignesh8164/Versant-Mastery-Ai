import { getCurrentUser } from "@/lib/auth/session";
import { ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  return ok({ user });
}
