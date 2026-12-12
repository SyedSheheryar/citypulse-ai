export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { computeHotspots, offlineSummary } from "@/lib/predict";
import { summariseStats } from "@/lib/ai";
import { OPEN_STATUSES } from "@/lib/constants";
export async function POST() {
  const me = await currentUser();
  if (!me || me.role !== "authority")
    return NextResponse.json({ error: "Only the city authority can generate the AI summary." }, { status: 403 });
  const issues = await prisma.issue.findMany({ include: { area: true } });
  const hotspots = computeHotspots(issues.map((i) => ({
    category: i.aiCategory || i.category, status: i.status, areaName: i.area.name,
    lat: i.lat, lng: i.lng, createdAt: i.createdAt, resolvedAt: i.resolvedAt,
    estimatedCostMin: i.estimatedCostMin, estimatedCostMax: i.estimatedCostMax })));
  const open = issues.filter((i) => OPEN_STATUSES.includes(i.status));
  const stats = { open: open.length,
    critical: open.filter((i) => i.priorityBand === "Critical").length,
    topHotspots: hotspots.slice(0, 5) };
  const out = await summariseStats(JSON.stringify(stats));
  await prisma.aiLog.create({ data: { kind: "summary", model: out.model,
    status: out.status === "ok" ? "ok" : "unavailable", latencyMs: out.latencyMs,
    detail: out.status === "ok" ? "AI summary generated" : "offline fallback summary used" } });
  if (out.status === "ok")
    return NextResponse.json({ summary: out.text, source: "gemini", model: out.model });
  return NextResponse.json({
    summary: offlineSummary(hotspots, open.length, stats.critical),
    source: "offline-fallback",
    note: "AI summary unavailable (no Gemini key or call failed) — showing clearly labelled offline rule-based summary." });
}
