export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { OPEN_STATUSES } from "@/lib/constants";
export async function GET() {
  const issues = await prisma.issue.findMany({
    select: { category: true, status: true, priorityBand: true, createdAt: true,
      resolvedAt: true, reportCount: true, isSample: true } });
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
    byCategory, byStatus, byBand, avgResolutionDays, trend,
  });
}
