export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { computeHotspots, offlineSummary } from "@/lib/predict";
import { OPEN_STATUSES } from "@/lib/constants";
import { monsoonReadiness } from "@/lib/monsoon";
export async function GET() {
  const issues = await prisma.issue.findMany({ include: { area: true } });
  const hotspots = computeHotspots(issues.map((i) => ({
    category: i.aiCategory || i.category, status: i.status, areaName: i.area.name,
    lat: i.lat, lng: i.lng, createdAt: i.createdAt, resolvedAt: i.resolvedAt,
    estimatedCostMin: i.estimatedCostMin, estimatedCostMax: i.estimatedCostMax })));
  const open = issues.filter((i) => OPEN_STATUSES.includes(i.status));
  const budgetMin = open.reduce((s, i) => s + (i.estimatedCostMin || 0), 0);
  const budgetMax = open.reduce((s, i) => s + (i.estimatedCostMax || 0), 0);
  return NextResponse.json({
    hotspots: hotspots.slice(0, 12),
    openCount: open.length,
    criticalCount: open.filter((i) => i.priorityBand === "Critical").length,
    budgetMin, budgetMax,
    sampleCount: issues.filter((i) => i.isSample).length, total: issues.length,
    offlineSummary: offlineSummary(hotspots, open.length,
      open.filter((i) => i.priorityBand === "Critical").length),
    monsoon: monsoonReadiness(issues.map((i) => ({
      category: i.category, aiCategory: i.aiCategory, status: i.status,
      areaName: i.area.name, severity: i.severity, safetyRisk: i.safetyRisk,
      priorityScore: i.priorityScore, priorityBand: i.priorityBand })), hotspots),
    assumptions: "Forecast = 0.6 × (reports in last 30 days) + 0.4 × (reports in previous 30 days), per area + category. Seeded historical issues are sample/simulated data. Cost ranges are rough PKR estimates per category, not quotations.",
  });
}
