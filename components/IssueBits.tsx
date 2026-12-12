"use client";
import Link from "next/link";
import { categoryById, STATUS_LABEL, fmtPKR } from "@/lib/constants";
import { bandColor } from "@/lib/priority";
import { timeAgo } from "@/lib/client";

export function BandBadge({ band, score }: { band: string; score?: number }) {
  return <span className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
    style={{ background: bandColor(band) }}>{band}{score !== undefined ? ` · ${score}` : ""}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string,string> = { reported:"#d97706", verified:"#2563eb", assigned:"#7c3aed",
    in_progress:"#0d9488", resolved:"#16a34a", rejected:"#64748b" };
  return <span className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
    style={{ background: colors[status] || "#475569" }}>{STATUS_LABEL[status] || status}</span>;
}
export function AiStatusLabel({ issue }: { issue: any }) {
  if (issue.aiStatus === "complete")
    return <span className="text-xs font-semibold text-pulse-700">🤖 AI analysed · confidence {Math.round((issue.aiConfidence ?? 0) * 100)}%</span>;
  if (issue.aiStatus === "low_confidence")
    return <span className="text-xs font-semibold text-amber-700">🤖 AI analysed, low confidence {Math.round((issue.aiConfidence ?? 0) * 100)}% — authority must verify</span>;
  if (issue.aiStatus === "sample")
    return <span className="text-xs font-semibold text-slate-500">Sample seeded analysis (simulated data)</span>;
  return <span className="text-xs font-semibold text-amber-700">AI analysis unavailable — manual categorisation</span>;
}
export function IssueCard({ issue }: { issue: any }) {
  const c = categoryById(issue.aiCategory || issue.category);
  return (
    <Link href={`/issues/${issue.id}`} className="card block hover:shadow-md transition">
      <div className="flex items-start justify-between gap-2">
        <div className="font-bold leading-snug">{c.icon} {issue.title}</div>
        <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <StatusBadge status={issue.status} />
        <span>{c.en}</span><span>·</span><span>{issue.areaName}</span><span>·</span>
        <span>{timeAgo(issue.createdAt)}</span><span>·</span>
        <span>{issue.reportCount} report{issue.reportCount > 1 ? "s" : ""}</span>
        <span className="font-mono">{issue.trackingCode}</span>
        {issue.isSample && <span className="rounded bg-slate-200 px-1.5 py-0.5 font-bold">SAMPLE</span>}
      </div>
      <div className="mt-1"><AiStatusLabel issue={issue} /></div>
    </Link>
  );
}
export function ScoreBreakdown({ issue }: { issue: any }) {
  const b = issue.scoreBreakdown || {};
  const rows = [
    ["AI / assessed severity", b.severity, 35], ["Safety risk", b.safety, 25],
    ["Location importance", b.location, 15], ["Citizen report count", b.reports, 15],
    ["Age unresolved", b.age, 10],
  ] as const;
  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="font-bold">Priority score</h3>
        <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
      </div>
      <div className="mt-2 space-y-1.5">
        {rows.map(([label, val, max]) => (
          <div key={label} className="flex items-center gap-2 text-sm">
            <span className="w-44 shrink-0 text-slate-600">{label}</span>
            <div className="h-2.5 flex-1 rounded-full bg-slate-200">
              <div className="h-2.5 rounded-full" style={{ width: `${((val || 0) / max) * 100}%`,
                background: bandColor(issue.priorityBand) }} />
            </div>
            <span className="w-16 text-right font-mono text-xs">{val ?? 0} / {max}</span>
          </div>))}
      </div>
      <p className="mt-2 text-xs text-slate-500">Explainable formula: severity 35 + safety 25 +
        location 15 + reports 15 + age 10 = 100. Bands: Critical ≥75 · High ≥55 · Medium ≥35 · Low &lt;35.</p>
    </div>
  );
}
export function Timeline({ events }: { events: any[] }) {
  if (!events?.length) return <p className="text-sm text-slate-500">No events yet.</p>;
  return (
    <ol className="relative ml-2 space-y-4 border-l-2 border-pulse-200 pl-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-pulse-500 ring-2 ring-white" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={e.toStatus} />
            <span className="text-xs text-slate-500">{new Date(e.createdAt).toLocaleString()} · {e.actorLabel}</span>
          </div>
          {e.note && <p className="mt-0.5 text-sm text-slate-600">{e.note}</p>}
        </li>))}
    </ol>
  );
}
export function CostEstimate({ issue }: { issue: any }) {
  if (!issue.estimatedCostMin) return null;
  return <p className="text-sm text-slate-600">Estimated repair cost: <b>{fmtPKR(issue.estimatedCostMin)} – {fmtPKR(issue.estimatedCostMax)}</b>
    <span className="text-xs text-slate-400"> (rough estimate for budget planning, not a quotation)</span></p>;
}
