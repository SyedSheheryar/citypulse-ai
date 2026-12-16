export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { computeHotspots, offlineSummary } from "@/lib/predict";
import { summariseStats, generateBriefing } from "@/lib/ai";
import { computeBriefingStats, offlineBriefing } from "@/lib/briefing";
import { OPEN_STATUSES } from "@/lib/constants";

/** Authority-only AI summary + daily briefing (English + Urdu).
 *  All numbers are computed from the database first (lib/briefing.ts);
 *  Gemini only rephrases that exact JSON. When Gemini is unavailable or its
 *  output fails validation, clearly labelled offline rule-based text using
 *  the same numbers is returned — never fabricated AI text. The legacy
 *  {summary, source, model} fields are kept for compatibility. */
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
  const briefingStats = computeBriefingStats(issues.map((i) => ({
    title: i.title, trackingCode: i.trackingCode, status: i.status,
    priorityBand: i.priorityBand, priorityScore: i.priorityScore,
    category: i.category, aiCategory: i.aiCategory, areaName: i.area.name,
    createdAt: i.createdAt, reportCount: i.reportCount })), hotspots);

  const [out, brief] = await Promise.all([
    summariseStats(JSON.stringify(stats)),
    generateBriefing(JSON.stringify(briefingStats)),
  ]);
  await prisma.aiLog.create({ data: { kind: "summary", model: out.model,
    status: out.status === "ok" ? "ok" : "unavailable", latencyMs: out.latencyMs,
    detail: out.status === "ok" ? "AI summary generated" : "offline fallback summary used" } });
  await prisma.aiLog.create({ data: { kind: "briefing", model: brief.model,
    status: brief.status === "ok" ? "ok" : brief.status, latencyMs: brief.latencyMs,
    detail: brief.status === "ok" ? "AI daily briefing (EN+UR) generated"
      : "offline rule-based briefing (EN+UR) used" } });

  const briefing = brief.status === "ok"
    ? { english: brief.briefing.english, urdu: brief.briefing.urdu,
        source: "gemini", model: brief.model }
    : { ...offlineBriefing(briefingStats), source: "offline-fallback", model: brief.model,
        note: "AI briefing unavailable (no Gemini key, call failed, or output failed validation) — " +
          "showing clearly labelled offline rule-based briefing from the same database numbers." };
  const briefingPayload = { ...briefing, generatedAt: briefingStats.generatedAt,
    basis: briefingStats.basis, stats: briefingStats };

  if (out.status === "ok")
    return NextResponse.json({ summary: out.text, source: "gemini", model: out.model,
      briefing: briefingPayload });
  return NextResponse.json({
    summary: offlineSummary(hotspots, open.length, stats.critical),
    source: "offline-fallback",
    note: "AI summary unavailable (no Gemini key or call failed) — showing clearly labelled offline rule-based summary.",
    briefing: briefingPayload });
}
