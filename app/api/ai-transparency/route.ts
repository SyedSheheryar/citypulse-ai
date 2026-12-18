export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { MODEL_CHAIN } from "@/lib/ai";

/** AI transparency stats. Public callers get only the model chain and a note;
 *  live AiLog aggregates (counts by kind/status, fallback rate) are returned
 *  only to the authority role. No prompts, keys, or citizen data are exposed. */
export async function GET() {
  const me = await currentUser();
  if (!me || me.role !== "authority")
    return NextResponse.json({ modelChain: MODEL_CHAIN, stats: null,
      note: "Live AI-call statistics are visible to the city authority after login. " +
        "The prompt-engineering design on this page is public." });

  // eta_commitment rows are authority promises stored in AiLog for want of a
  // schema change — they are not AI calls and must not inflate AI stats.
  const grouped = await prisma.aiLog.groupBy({
    by: ["kind", "status"], _count: { _all: true },
    where: { kind: { not: "eta_commitment" } } });
  const byKind: Record<string, { total: number; ok: number; fallback: number }> = {};
  let total = 0, ok = 0;
  for (const g of grouped) {
    const n = g._count._all;
    total += n; if (g.status === "ok") ok += n;
    byKind[g.kind] = byKind[g.kind] || { total: 0, ok: 0, fallback: 0 };
    byKind[g.kind].total += n;
    if (g.status === "ok") byKind[g.kind].ok += n; else byKind[g.kind].fallback += n;
  }
  const latency = await prisma.aiLog.aggregate({
    where: { status: "ok", latencyMs: { not: null } }, _avg: { latencyMs: true } });
  return NextResponse.json({
    modelChain: MODEL_CHAIN,
    stats: {
      totalCalls: total,
      okCalls: ok,
      fallbackCalls: total - ok,
      fallbackRatePct: total ? Math.round(((total - ok) / total) * 1000) / 10 : 0,
      avgLatencyMs: latency._avg.latencyMs ? Math.round(latency._avg.latencyMs) : null,
      byKind,
      basis: "Aggregated from the AiLog audit table (every Gemini call is logged with " +
        "kind, model, status and latency). Seeded sample rows, if any, are included.",
    },
  });
}
