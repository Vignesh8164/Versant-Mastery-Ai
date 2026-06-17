import "server-only";
import { cookies, headers } from "next/headers";
import { nanoid } from "nanoid";
import { prisma } from "@/lib/db";
import type { SafeUser } from "@/types";

export const SESSION_COOKIE = "versant_session";
const SESSION_DAYS = 30;
const MAX_AGE = SESSION_DAYS * 24 * 60 * 60;

/**
 * Decide whether the session cookie should carry the `Secure` flag.
 *
 * A `Secure` cookie is NOT sent by the browser over plain HTTP — so on
 * `http://localhost:3000` or `http://192.168.x.x:3000` (LAN testing) a Secure
 * cookie silently disappears and every authenticated request looks logged-out.
 * We therefore enable `Secure` ONLY when the request is genuinely HTTPS,
 * regardless of NODE_ENV. `AUTH_COOKIE_SECURE=true|false` can force it.
 */
export function cookieSecureForRequest(req: Request): boolean {
  const override = process.env.AUTH_COOKIE_SECURE;
  if (override === "true") return true;
  if (override === "false") return false;

  // Behind a reverse proxy / tunnel the real scheme is in x-forwarded-proto.
  const forwarded = headers().get("x-forwarded-proto");
  if (forwarded) return forwarded.split(",")[0].trim() === "https";

  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return false;
  }
}

/** Create a DB-backed session row and return its opaque token. */
export async function createSessionForUser(userId: string, userAgent?: string): Promise<string> {
  const token = nanoid(48);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.session.create({
    data: { userId, token, userAgent: userAgent?.slice(0, 255), expiresAt },
  });
  return token;
}

/**
 * Write the session cookie (call inside a Route Handler / Server Action).
 * Pass `secure` from `cookieSecureForRequest(req)` so HTTP LAN testing works.
 */
export function setSessionCookie(token: string, secure: boolean) {
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: MAX_AGE,
  });
}

/** Read the raw session token from the request cookies. */
export function getSessionToken(): string | undefined {
  return cookies().get(SESSION_COOKIE)?.value;
}

/** Resolve the current authenticated user (or null). Read-only & RSC-safe. */
export async function getCurrentUser(): Promise<SafeUser | null> {
  const token = getSessionToken();
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { token },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date()) {
    return null;
  }

  const u = session.user;
  return {
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role === "admin" ? "admin" : "user",
    targetScore: u.targetScore,
    nativeLanguage: u.nativeLanguage,
  };
}

/** Delete the current session (logout) and clear the cookie. */
export async function destroySession(): Promise<void> {
  const token = getSessionToken();
  if (token) {
    await prisma.session.deleteMany({ where: { token } });
  }
  cookies().delete(SESSION_COOKIE);
}

/** Throw-style guard for API routes. Returns the user or null; callers 401. */
export async function requireUser(): Promise<SafeUser | null> {
  return getCurrentUser();
}
