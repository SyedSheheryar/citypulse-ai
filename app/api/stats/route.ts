export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { OPEN_STATUSES } from "@/lib/constants";
import { etaInfo, isValidDateOnly } from "@/lib/eta";
export async function GET() {
  const issues = await prisma.issue.findMany({
    select: { id: true, category: true, status: true, priorityBand: true, createdAt: true,
      resolvedAt: true, reportCount: true, isSample: true } });
  // Latest repair-time commitment per issue (one batched query, no N+1).
  const etaLogs = await prisma.aiLog.findMany({
    where: { kind: "eta_commitment", issueId: { not: null } },
    orderBy: { createdAt: "desc" }, select: { issueId: true, detail: true } });
  const latestEta = new Map<string, { expectedDate: string } | null>();
  for (const log of etaLogs) {
    if (!log.issueId || latestEta.has(log.issueId)) continue;
    let d: any = {}; try { d = JSON.parse(log.detail || "{}"); } catch { d = {}; }
    latestEta.set(log.issueId,
      !d.cleared && isValidDateOnly(d.expectedDate) ? { expectedDate: d.expectedDate } : null);
  }
  let etaCommitted = 0, etaDueToday = 0, etaOverdue = 0;
  for (const i of issues) {
    if (!OPEN_STATUSES.includes(i.status)) continue;
    const info = etaInfo(latestEta.get(i.id) || null, i.status, i.resolvedAt);
    if (info.state !== "none") etaCommitted++;
    if (info.state === "due_today") etaDueToday++;
    if (info.state === "overdue") etaOverdue++;
  }
  const open = issues.filter((i) => OPEN_STATUSES.includes(i.status));
  const byCategory: Record<string, number> = {}, byStatus: Record<string, number> = {}, byBand: Record<string, number> = {};
  for (const i of issues) {
    byCategory[i.category] = (byCategory[i.category] || 0) + 1;
    byStatus[i.status] = (byStatus[i.status] || 0) + 1;
    if (OPEN_STATUSES.includes(i.status)) byBand[i.priorityBand] = (byBand[i.priorityBand] || 0) + 1;
  }
  const resolved = issues.filter((i) => i.resolvedAt);
  const avgResolutionDays = resolved.length
    ? Math.round((resolved.reduce((s, i) =>
        s + (i.resolvedAt!.getTime() - i.createdAt.getTime()) / 864e5, 0) / resolved.length) * 10) / 10
    : null;
  const trend: { label: string; count: number }[] = [];
  for (let w = 7; w >= 0; w--) {
    const from = Date.now() - (w + 1) * 7 * 864e5, to = Date.now() - w * 7 * 864e5;
    trend.push({ label: w === 0 ? "This week" : w + "w ago",
      count: issues.filter((i) => i.createdAt.getTime() >= from && i.createdAt.getTime() < to).length });
  }
  return NextResponse.json({
    total: issues.length, open: open.length,
    resolved: issues.filter((i) => i.status === "resolved").length,
    critical: open.filter((i) => i.priorityBand === "Critical").length,
    totalReports: issues.reduce((s, i) => s + i.reportCount, 0),
    sampleCount: issues.filter((i) => i.isSample).length,
    etaCommitted, etaDueToday, etaOverdue,
    byCategory, byStatus, byBand, avgResolutionDays, trend,
  });
}
