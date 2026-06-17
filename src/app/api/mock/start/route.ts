import { getCurrentUser } from "@/lib/auth/session";
import { prisma } from "@/lib/db";
import { getPromptsForModule } from "@/lib/content/repository";
import { MOCK_TEST_BLUEPRINT } from "@/lib/constants";
import { ok, serverError, unauthorized } from "@/lib/api";
import type { ModuleId } from "@/lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return unauthorized();

  try {
    const sections = [];
    for (const section of MOCK_TEST_BLUEPRINT) {
      const prompts = await getPromptsForModule(section.module as ModuleId, section.count);
      sections.push({
        part: section.part,
        module: section.module,
        label: section.label,
        perItemSeconds: section.perItemSeconds,
        prompts,
      });
    }

    const mock = await prisma.mockTest.create({
      data: { userId: user.id, status: "in_progress" },
    });

    return ok({ mockTestId: mock.id, sections });
  } catch (err) {
    console.error("mock start error", err);
    return serverError("Could not start the mock test.");
  }
}
