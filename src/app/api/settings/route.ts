import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { settingsSchema } from "@/lib/validators";
import { ok, parseBody, serverError, unauthorized } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const settings = await prisma.userSettings.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });

  return ok({
    settings: {
      ollamaModel: settings.ollamaModel,
      sttEngine: settings.sttEngine,
      ttsVoice: settings.ttsVoice,
      ttsRate: settings.ttsRate,
      theme: settings.theme,
      autoPlayPrompts: settings.autoPlayPrompts,
      targetScore: user.targetScore,
    },
  });
}

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  const parsed = await parseBody(req, settingsSchema);
  if ("error" in parsed) return parsed.error;
  const { targetScore, ...settings } = parsed.data;

  try {
    await prisma.userSettings.upsert({
      where: { userId: user.id },
      update: settings,
      create: { userId: user.id, ...settings },
    });
    if (typeof targetScore === "number") {
      await prisma.user.update({ where: { id: user.id }, data: { targetScore } });
    }
    return ok({ success: true });
  } catch (err) {
    console.error("settings update error", err);
    return serverError("Could not save settings.");
  }
}
