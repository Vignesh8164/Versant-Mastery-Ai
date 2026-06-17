import { headers } from "next/headers";
import { prisma } from "@/lib/db";
import { verifyPassword } from "@/lib/auth/password";
import { createSessionForUser, setSessionCookie, cookieSecureForRequest } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validators";
import { bad, ok, parseBody, serverError } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const parsed = await parseBody(req, loginSchema);
  if ("error" in parsed) return parsed.error;
  const { email, password } = parsed.data;

  try {
    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) return bad("Invalid email or password.", 401);

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) return bad("Invalid email or password.", 401);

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
    console.error("login error", err);
    return serverError("Could not sign in.");
  }
}
