export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { publicIssue, ISSUE_INCLUDE } from "@/lib/issues";
export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const issue = await prisma.issue.findUnique({ where: { id: params.id },
    include: { ...ISSUE_INCLUDE, events: { orderBy: { createdAt: "asc" } } } });
  if (!issue) return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  return NextResponse.json({ issue: publicIssue(issue, { detail: true }) });
}
