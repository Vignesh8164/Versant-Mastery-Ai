import { getOllamaStatus } from "@/lib/ollama";
import { ok } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const status = await getOllamaStatus();
  return ok(status);
}
