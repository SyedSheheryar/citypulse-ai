export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
export async function GET() {
  const areas = await prisma.area.findMany({ orderBy: { importance: "desc" } });
  return NextResponse.json({ areas });
}
