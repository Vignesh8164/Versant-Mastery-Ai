import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth/password";
import { createSessionForUser, setSessionCookie, cookieSecureForRequest } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validators";
import { bad, ok, parseBody, serverError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const parsed = await parseBody(req, registerSchema);
  if ("error" in parsed) return parsed.error;
  const { name, email, password, nativeLanguage, targetScore } = parsed.data;

  try {
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return bad("An account with that email already exists.", 409);

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name,
        passwordHash,
        nativeLanguage: nativeLanguage ?? null,
        targetScore: targetScore ?? null,
        stats: { create: {} },
        settings: { create: {} },
      },
    });

    const token = await createSessionForUser(user.id, headers().get("user-agent") ?? undefined);
    setSessionCookie(token, cookieSecureForRequest(req));

    return ok({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        targetScore: user.targetScore,
        nativeLanguage: user.nativeLanguage,
      },
    });
  } catch (err) {
    console.error("register error", err);
    return serverError("Could not create the account.");
  }
}
