export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword, signSession, sessionCookie } from "@/lib/auth";
export async function POST(req: Request) {
  const { email, password } = await req.json().catch(() => ({}));
  if (!email || !password) return NextResponse.json({ error: "Email and password are required." }, { status: 400 });
  const user = await prisma.user.findUnique({ where: { email: String(email).toLowerCase().trim() } });
  if (!user || !verifyPassword(String(password), user.passwordHash))
    return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
  const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  const secure = req.headers.get("x-forwarded-proto") === "https" || req.url.startsWith("https://");
  res.cookies.set(sessionCookie(signSession(user.id), secure));
  return res;
}
