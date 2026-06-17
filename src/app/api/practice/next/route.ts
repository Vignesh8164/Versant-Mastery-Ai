import { getCurrentUser } from "@/lib/auth/session";
import { getRandomPrompt } from "@/lib/content/repository";
import { MODULES, DIFFICULTIES, type ModuleId, type Difficulty } from "@/lib/constants";
import { bad, ok, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const { searchParams } = new URL(req.url);
  const moduleId = searchParams.get("module") as ModuleId | null;
  const difficultyParam = searchParams.get("difficulty");

  if (!moduleId || !MODULES.includes(moduleId)) return bad("Invalid or missing module.");
  const difficulty =
    difficultyParam && DIFFICULTIES.includes(difficultyParam as Difficulty)
      ? (difficultyParam as Difficulty)
      : undefined;

  const prompt = await getRandomPrompt(moduleId, difficulty);
  if (!prompt) return bad("No content available for this module yet. Try generating content in the admin panel.", 404);

  return ok({ prompt });
}
