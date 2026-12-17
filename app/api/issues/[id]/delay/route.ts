export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { simulateDelay, offlineDelayExplanation } from "@/lib/delay";
import { generateDelayExplanation } from "@/lib/ai";

/** Authority-only "What if we delay?" explainer.
 *  All numbers are computed deterministically in lib/delay.ts from the stored
 *  issue; Gemini only rephrases that exact JSON into English + Urdu. When
 *  Gemini is unavailable or its output fails validation, a clearly labelled
 *  offline rule-based explanation from the same numbers is returned. */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const me = await currentUser();
  if (!me || me.role !== "authority")
    return NextResponse.json({ error: "Only the city authority can run the delay explainer." }, { status: 403 });
  const issue = await prisma.issue.findUnique({
    where: { id: params.id }, include: { area: true } });
  if (!issue) return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  if (["resolved", "rejected"].includes(issue.status))
    return NextResponse.json({ error: "This issue is closed — delay simulation applies to open issues." }, { status: 409 });

  const simulation = simulateDelay({
    title: issue.title, trackingCode: issue.trackingCode, status: issue.status,
    category: issue.category, aiCategory: issue.aiCategory,
    severity: issue.severity, safetyRisk: issue.safetyRisk,
    areaImportance: issue.area.importance, areaName: issue.area.name,
    reportCount: issue.reportCount, priorityScore: issue.priorityScore,
    priorityBand: issue.priorityBand,
    estimatedCostMin: issue.estimatedCostMin, estimatedCostMax: issue.estimatedCostMax,
    createdAt: issue.createdAt,
  });

  const out = await generateDelayExplanation(JSON.stringify(simulation));
  await prisma.aiLog.create({ data: { issueId: issue.id, kind: "delay_explainer",
    model: out.model, status: out.status === "ok" ? "ok" : out.status,
    latencyMs: out.latencyMs,
    detail: out.status === "ok" ? "AI delay explanation (EN+UR) generated"
      : "offline rule-based delay explanation (EN+UR) used" } });

  if (out.status === "ok")
    return NextResponse.json({ simulation, explanation: out.explanation,
      source: "gemini", model: out.model });
  return NextResponse.json({ simulation, explanation: offlineDelayExplanation(simulation),
    source: "offline-fallback", model: out.model,
    note: "AI explanation unavailable (no Gemini key, call failed, or output failed validation) — " +
      "showing clearly labelled offline rule-based explanation from the same computed numbers." });
}
