import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";
import { prisma } from "./db";
export { hashPassword, verifyPassword } from "./password";

const COOKIE = "citypulse_session";
function secret(): string {
  return process.env.SESSION_SECRET || "dev-only-change-me-in-production";
}
export function signSession(userId: string): string {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: Date.now() + 7 * 864e5 })).toString("base64url");
  const sig = createHmac("sha256", secret()).update(payload).digest("base64url");
  return payload + "." + sig;
}
export function verifySession(token: string | undefined): string | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (!data.uid || data.exp < Date.now()) return null;
    return data.uid as string;
  } catch { return null; }
}
export async function currentUser() {
  const uid = verifySession(cookies().get(COOKIE)?.value);
  if (!uid) return null;
  const u = await prisma.user.findUnique({ where: { id: uid } });
  if (!u) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}
export function sessionCookie(token: string, secure = false) {
  // Secure flag only over HTTPS (Vercel), so local http://localhost production
  // runs still keep the session cookie.
  return { name: COOKIE, value: token, httpOnly: true, sameSite: "lax" as const,
    path: "/", maxAge: 7 * 86400, secure };
}
export const SESSION_COOKIE = COOKIE;
