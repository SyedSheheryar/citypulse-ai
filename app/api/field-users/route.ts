export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
export async function GET() {
  const me = await currentUser();
  if (!me || me.role !== "authority")
    return NextResponse.json({ error: "Only the city authority can list field teams." }, { status: 403 });
  const users = await prisma.user.findMany({ where: { role: "field" },
    select: { id: true, name: true, email: true }, orderBy: { name: "asc" } });
  return NextResponse.json({ users });
}
