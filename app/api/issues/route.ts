export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { CATEGORIES, OPEN_STATUSES, categoryById, trackingCode } from "@/lib/constants";
import { publicIssue, priorityFor, ISSUE_INCLUDE } from "@/lib/issues";
import { haversineMeters, DUPLICATE_RADIUS_M } from "@/lib/geo";
import { analysePhoto } from "@/lib/ai";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const where: any = {};
  if (q.get("areaId")) where.areaId = q.get("areaId");
  if (q.get("category")) where.category = q.get("category");
  if (q.get("status")) where.status = q.get("status");
  if (q.get("band")) where.priorityBand = q.get("band");
  if (q.get("assignedToId")) where.assignedToId = q.get("assignedToId");
  if (q.get("open") === "1") where.status = { in: OPEN_STATUSES };
  const issues = await prisma.issue.findMany({
    where, include: ISSUE_INCLUDE,
    orderBy: [{ priorityScore: "desc" }, { createdAt: "desc" }], take: 300 });
  return NextResponse.json({ issues: issues.map((i) => publicIssue(i)) });
}

const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export async function POST(req: Request) {
  const rl = checkRateLimit(req, "report");
  if (!rl.allowed) return NextResponse.json(rateLimitResponse(rl), { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } });
  const me = await currentUser();
  const body = await req.json().catch(() => ({}));
  const { title, description, category, areaId, lat, lng, photoData, reporterName } = body;
  if (!title || String(title).trim().length < 4)
    return NextResponse.json({ error: "Please give the issue a short title." }, { status: 400 });
  if (!CATEGORIES.some((c) => c.id === category))
    return NextResponse.json({ error: "Please choose a valid category." }, { status: 400 });
  if (typeof lat !== "number" || typeof lng !== "number" ||
      lat < 29 || lat > 32 || lng < 71 || lng > 75)
    return NextResponse.json({ error: "Please drop the pin on the map near Sahiwal." }, { status: 400 });
  if (photoData && (typeof photoData !== "string" || !PHOTO_RE.test(photoData) || photoData.length > 1_600_000))
    return NextResponse.json({ error: "Photo must be a JPG/PNG/WebP image under the size limit." }, { status: 400 });
  const area = await prisma.area.findUnique({ where: { id: String(areaId || "") } });
  if (!area) return NextResponse.json({ error: "Please choose an area." }, { status: 400 });

  // Duplicate detection: same category within ~150 m of an open issue merges.
  const openSame = await prisma.issue.findMany({
    where: { category, status: { in: OPEN_STATUSES } }, include: ISSUE_INCLUDE });
  const dup = openSame.find((i) => haversineMeters(lat, lng, i.lat, i.lng) <= DUPLICATE_RADIUS_M);
  if (dup) {
    const reportCount = dup.reportCount + 1;
    const p = priorityFor({ severity: dup.severity, safetyRisk: dup.safetyRisk,
      category: dup.category, importance: dup.area.importance,
      reportCount, createdAt: dup.createdAt });
    const updated = await prisma.issue.update({
      where: { id: dup.id }, include: { ...ISSUE_INCLUDE, events: { orderBy: { createdAt: "asc" } } },
      data: { reportCount, priorityScore: p.score, priorityBand: p.band,
        scoreBreakdown: JSON.stringify(p.breakdown) } });
    await prisma.report.create({ data: { issueId: dup.id, reporterId: me?.id || null,
      note: String(description || "").slice(0, 500) || null } });
    await prisma.statusEvent.create({ data: { issueId: dup.id, fromStatus: dup.status,
      toStatus: dup.status, actorId: me?.id || null,
      actorLabel: me ? me.name + " (citizen)" : "Citizen",
      note: `Duplicate report merged — now ${reportCount} citizen reports. Priority recalculated to ${p.score} (${p.band}).` } });
    return NextResponse.json({ issue: publicIssue(updated, { detail: true }), merged: true });
  }

  // AI vision analysis (server-side). Never fabricated on failure.
  let aiStatus = "unavailable", severity: number | null = null, safetyRisk: number | null = null;
  let aiCategory: string | null = null, aiConfidence: number | null = null;
  let aiEvidence: string | null = null, aiLimitations: string | null = null;
  let recommendedDepartment: string | null = null;
  if (photoData) {
    const outcome = await analysePhoto(photoData, category, area.name, String(description || ""));
    if (outcome.status === "ok") {
      const r = outcome.result;
      aiCategory = r.category; severity = r.severity; safetyRisk = r.safetyRisk;
      aiConfidence = r.confidence; aiEvidence = r.evidence; aiLimitations = r.limitations;
      recommendedDepartment = r.recommendedDepartment;
      aiStatus = r.confidence < 0.5 ? "low_confidence" : "complete";
    }
    await prisma.aiLog.create({ data: { kind: "vision", model: outcome.model,
      status: outcome.status === "ok" ? "ok" : outcome.status,
      latencyMs: outcome.latencyMs,
      detail: outcome.status === "ok" ? `category=${outcome.result.category} confidence=${outcome.result.confidence}` : "fallback to manual categorisation" } });
  }
  const cat = categoryById(aiCategory || category);
  const now = new Date();
  const p = priorityFor({ severity, safetyRisk, category: aiCategory || category,
    importance: area.importance, reportCount: 1, createdAt: now });
  let code = trackingCode();
  while (await prisma.issue.findUnique({ where: { trackingCode: code } })) code = trackingCode();
  const issue = await prisma.issue.create({
    include: { ...ISSUE_INCLUDE, events: true },
    data: {
      trackingCode: code, title: String(title).trim().slice(0, 140),
      description: String(description || "").trim().slice(0, 1500),
      category, aiCategory, lat, lng, areaId: area.id,
      reporterId: me?.id || null,
      reporterName: me?.name || (reporterName ? String(reporterName).slice(0, 80) : "Citizen"),
      photoData: photoData || null, severity, safetyRisk, aiConfidence,
      aiEvidence, aiLimitations, aiStatus, recommendedDepartment,
      priorityScore: p.score, priorityBand: p.band,
      scoreBreakdown: JSON.stringify(p.breakdown),
      estimatedCostMin: cat.costMin, estimatedCostMax: cat.costMax,
      events: { create: { toStatus: "reported", actorId: me?.id || null,
        actorLabel: me ? me.name + " (citizen)" : "Citizen",
        note: aiStatus === "complete" || aiStatus === "low_confidence"
          ? "Report submitted with photo; AI analysis attached for authority verification."
          : "Report submitted. AI analysis unavailable — manual categorisation; authority verification required." } },
    } });
  return NextResponse.json({ issue: publicIssue(issue, { detail: true }), merged: false }, { status: 201 });
}
