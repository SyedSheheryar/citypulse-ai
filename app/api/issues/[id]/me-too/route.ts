export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { publicIssue, priorityFor, ISSUE_INCLUDE } from "@/lib/issues";
import { OPEN_STATUSES } from "@/lib/constants";
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const me = await currentUser();
  if (!me || me.role !== "citizen")
    return NextResponse.json({ error: "Log in as a citizen to add your report." }, { status: 403 });
  const issue = await prisma.issue.findUnique({ where: { id: params.id }, include: ISSUE_INCLUDE });
  if (!issue) return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  if (!OPEN_STATUSES.includes(issue.status))
    return NextResponse.json({ error: "This issue is already closed." }, { status: 409 });
  const reportCount = issue.reportCount + 1;
  const p = priorityFor({ severity: issue.severity, safetyRisk: issue.safetyRisk,
    category: issue.aiCategory || issue.category, importance: issue.area.importance,
    reportCount, createdAt: issue.createdAt });
  await prisma.report.create({ data: { issueId: issue.id, reporterId: me.id, note: "Me too — same fault reported again." } });
  await prisma.issue.update({ where: { id: issue.id }, data: { reportCount,
    priorityScore: p.score, priorityBand: p.band, scoreBreakdown: JSON.stringify(p.breakdown) } });
  await prisma.statusEvent.create({ data: { issueId: issue.id, fromStatus: issue.status,
    toStatus: issue.status, actorId: me.id, actorLabel: me.name + " (citizen)",
    note: `Additional citizen report merged — now ${reportCount} reports. Priority ${p.score} (${p.band}).` } });
  const fresh = await prisma.issue.findUnique({ where: { id: issue.id },
    include: { ...ISSUE_INCLUDE, events: { orderBy: { createdAt: "asc" } } } });
  return NextResponse.json({ issue: publicIssue(fresh, { detail: true }) });
}
