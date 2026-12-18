"use client";
import Link from "next/link";
import { useState } from "react";
import { categoryById, STATUS_LABEL, fmtPKR } from "@/lib/constants";
import { bandColor } from "@/lib/priority";
import { timeAgo } from "@/lib/client";
import { formatEtaDate } from "@/lib/eta";

const BAND_UI: Record<string, string> = {
  Critical: "bg-red-600 text-white",
  High: "bg-orange-100 text-orange-800",
  Medium: "bg-amber-100 text-amber-900",
  Low: "bg-[#e6efe7] text-[#3f6212]",
};
export function BandBadge({ band, score }: { band: string; score?: number }) {
  return <span className={"badge shrink-0 tabular-nums " + (BAND_UI[band] || "bg-slate-100 text-slate-700")}
    title={`Priority band ${band}${score !== undefined ? `, score ${score} of 100` : ""}`}>
    {band}{score !== undefined ? ` · ${score}` : ""}</span>;
}
export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string,string> = { reported:"#d97706", verified:"#2563eb", assigned:"#7c3aed",
    in_progress:"#0f766e", resolved:"#16a34a", rejected:"#64748b" };
  return <span className="badge shrink-0 bg-[#f4f1ea] text-slate-700">
    <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: colors[status] || "#475569" }} />
    {STATUS_LABEL[status] || status}</span>;
}
export function AiStatusLabel({ issue }: { issue: any }) {
  if (issue.aiStatus === "complete")
    return <span className="text-xs font-semibold text-pulse-700">AI analysed · confidence {Math.round((issue.aiConfidence ?? 0) * 100)}%</span>;
  if (issue.aiStatus === "low_confidence")
    return <span className="text-xs font-semibold text-amber-700">AI analysed, low confidence {Math.round((issue.aiConfidence ?? 0) * 100)}% — authority must verify</span>;
  if (issue.aiStatus === "sample")
    return <span className="text-xs font-semibold text-slate-500">Sample seeded analysis (simulated data)</span>;
  return <span className="text-xs font-semibold text-amber-700">AI analysis unavailable — manual categorisation</span>;
}
export function IssueCard({ issue, monsoon }: { issue: any; monsoon?: any }) {
  const c = categoryById(issue.aiCategory || issue.category);
  return (
    <Link href={`/issues/${issue.id}`} aria-label={`${issue.title} — ${issue.priorityBand} priority, ${STATUS_LABEL[issue.status] || issue.status}`}
      className="card card-hover block !p-4 focus-visible:outline-amber2">
      <div className="flex items-start gap-3">
        {issue.photoData
          ? <img src={issue.photoData} alt="" className="h-16 w-16 shrink-0 rounded-xl border border-line object-cover" />
          : <span aria-hidden className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-pulse-50 text-[26px] ring-1 ring-pulse-100">{c.icon}</span>}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="line-clamp-2 font-bold leading-snug text-pulse-900" title={issue.title}>{issue.title}</div>
            <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[13px] text-slate-500">
            <span className="font-medium text-slate-600">{issue.areaName}</span><span aria-hidden>·</span>
            <span>{c.en}</span><span aria-hidden>·</span><span>{timeAgo(issue.createdAt)}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={issue.status} /><EtaBadge issue={issue} />
          </div>
        </div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-[#f0ece3] pt-2 text-xs text-slate-500">
        <AiStatusLabel issue={issue} /><SlaBadge issue={issue} /><VerdictBadge issue={issue} />
        <span>{issue.reportCount} report{issue.reportCount > 1 ? "s" : ""}</span>
        <span className="font-mono" title="Tracking code">{issue.trackingCode}</span>
        {issue.isSample && <span className="font-bold tracking-wide text-slate-400" title="Seeded sample/simulated data">SAMPLE</span>}
        {monsoon && monsoon.monsoonPoints > 0 && (
          <span className="font-semibold text-sky-800" title={monsoon.reasons.join("; ")}>
            Monsoon {monsoon.originalScore} → {monsoon.monsoonScore} (+{monsoon.monsoonPoints})</span>)}
      </div>
      {monsoon && monsoon.reasons.length > 0 && (
        <p className="mt-1 text-xs text-sky-800">{monsoon.reasons.join(" · ")}</p>)}
    </Link>
  );
}
const LEVEL_WORDS = ["", "very low", "low", "moderate", "high", "very high"];
function levelNote(level: any) {
  const n = Math.round(Number(level));
  return n >= 1 && n <= 5 ? `${n}/5 · ${LEVEL_WORDS[n]}` : null;
}
export function ScoreBreakdown({ issue }: { issue: any }) {
  const b = issue.scoreBreakdown || {};
  const rows = [
    ["AI / assessed severity", b.severity, 35, levelNote(issue.severity)],
    ["Safety risk", b.safety, 25, levelNote(issue.safetyRisk)],
    ["Location importance", b.location, 15, null], ["Citizen report count", b.reports, 15, null],
    ["Age unresolved", b.age, 10, null],
  ] as const;
  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="section-title">Priority score</h3>
        <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
      </div>
      <div className="mt-2 space-y-1.5">
        {rows.map(([label, val, max, note]) => (
          <div key={label} className="flex items-center gap-2 text-sm">
            <span className="w-32 shrink-0 text-slate-600 sm:w-40">{label}
              {note && <span className="block text-xs font-semibold text-slate-500">{note}</span>}</span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#eee7db]" role="progressbar"
              aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={val || 0}>
              <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${((val || 0) / max) * 100}%`,
                background: bandColor(issue.priorityBand) }} />
            </div>
            <span className="w-20 shrink-0 whitespace-nowrap text-right font-mono text-xs tabular-nums">{val ?? 0} pts / {max}</span>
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
    <ol className="relative ml-1.5 space-y-4 border-l border-line pl-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-pulse-600 ring-4 ring-cream" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={e.toStatus} />
            <span className="text-xs text-slate-500">{new Date(e.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} · {e.actorLabel}</span>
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

export function SlaBadge({ issue }: { issue: any }) {
  const sla = issue.sla;
  if (!sla || ["resolved", "rejected"].includes(issue.status)) return null;
  if (sla.overdue)
    return <span title={`SLA target for ${issue.priorityBand} is ${sla.limitDays} days; this issue is ${sla.ageDays} days old.`}
      className="badge bg-red-100 text-red-800">
      Overdue {sla.overdueDays}d</span>;
  return <span title={`SLA target for ${issue.priorityBand} is ${sla.limitDays} days; this issue is ${sla.ageDays} days old.`}
    className="text-xs font-medium text-slate-500">{sla.ageDays}d old · SLA {sla.limitDays}d</span>;
}

const VERDICT_UI: Record<string, { label: string; bg: string; fg: string }> = {
  resolved: { label: "AI verified: resolved", bg: "#dcfce7", fg: "#166534" },
  partially_resolved: { label: "AI verified: partially resolved", bg: "#ffedd5", fg: "#9a3412" },
  not_resolved: { label: "AI verified: not resolved", bg: "#fee2e2", fg: "#991b1b" },
  unclear: { label: "AI verification: unclear", bg: "#e2e8f0", fg: "#475569" },
};
export function VerdictBadge({ issue }: { issue: any }) {
  const v = issue.resolutionVerification;
  if (issue.resolutionConfirmation?.confirmed)
    return <span className="badge bg-pulse-100 text-pulse-800">Authority confirmed resolution</span>;
  if (!v) return null;
  if (!v.verdict)
    return <span className="badge bg-amber-100 text-amber-800">
      AI verification unavailable — authority to confirm manually</span>;
  const ui = VERDICT_UI[v.verdict] || VERDICT_UI.unclear;
  return <span className="badge" style={{ background: ui.bg, color: ui.fg }}>
    {ui.label}{v.confidence !== null && v.confidence !== undefined
      ? ` · ${Math.round(v.confidence * 100)}%` : ""}</span>;
}

/** Before/after comparison with a drag slider (falls back to side-by-side
 *  labels on the images themselves). */
export function BeforeAfter({ before, after }: { before?: string | null; after?: string | null }) {
  const [pos, setPos] = useState(50);
  if (!before && !after) return null;
  if (!before || !after) return (
    <div>
      <p className="eyebrow mb-2">{after ? "Resolution photo" : "Evidence photo"}</p>
      <img src={(after || before) as string} alt={after ? "Resolution photo" : "Evidence photo"}
        className="max-h-[28rem] w-full rounded-2xl border border-line object-cover shadow-calm" />
    </div>);
  return (
    <div>
      <div className="relative select-none overflow-hidden rounded-2xl border border-line bg-slate-100 shadow-calm">
        <img src={after} alt="After — resolution photo" className="block max-h-[28rem] w-full object-cover" draggable={false} />
        <div className="absolute inset-0 overflow-hidden" style={{ width: `${pos}%` }}>
          <img src={before} alt="Before — evidence photo" draggable={false}
            className="absolute inset-0 h-full object-cover"
            style={{ width: `${10000 / Math.max(pos, 1)}%`, maxWidth: "none" }} />
        </div>
        <span className="absolute left-2 top-2 rounded bg-black/60 px-2 py-0.5 text-xs font-bold text-white">BEFORE</span>
        <span className="absolute right-2 top-2 rounded bg-pulse-700/90 px-2 py-0.5 text-xs font-bold text-white">AFTER</span>
        <div aria-hidden className="absolute inset-y-0 w-1 bg-white shadow" style={{ left: `calc(${pos}% - 2px)` }} />
        <span aria-hidden className="absolute top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-sm font-bold text-pulse-800 shadow-md ring-1 ring-pulse-200" style={{ left: `${pos}%` }}>⇔</span>
      </div>
      <input type="range" min={0} max={100} value={pos} aria-label="Compare before and after photos" aria-valuetext={`${pos}% before photo shown`}
        onChange={(e) => setPos(Number(e.target.value))} className="mt-2 min-h-[44px] w-full accent-pulse-600" />
      <p className="text-center text-xs text-slate-500">Drag to compare the original evidence photo with the resolution photo.</p>
    </div>);
}

/** Compact repair-time badge for queue / field-team cards. */
export function EtaBadge({ issue }: { issue: any }) {
  const eta = issue.eta, info = issue.etaInfo;
  if (!eta || !info || ["resolved", "rejected"].includes(issue.status)) return null;
  const date = formatEtaDate(eta.expectedDate);
  if (info.state === "overdue")
    return <span className="badge bg-red-100 text-red-800"
      title={`Authority committed to fix by ${date}; ${info.overdueDays} day(s) past that promise.`}>
      Repair overdue {info.overdueDays}d · was due {date}</span>;
  if (info.state === "due_today")
    return <span className="badge bg-amber-100 text-amber-900"
      title={`Authority committed to fix by today (${date}).`}>
      Repair due today</span>;
  return <span className="badge bg-pulse-50 font-semibold text-pulse-800 ring-1 ring-pulse-100"
    title={`Authority committed to fix by ${date}.`}>
    Repair by {date} · in {info.daysLeft}d</span>;
}

/** Prominent citizen-facing repair-time panel (EN + Urdu). */
export function EtaPanel({ issue, lang = "en" }: { issue: any; lang?: "en" | "ur" }) {
  const eta = issue.eta, info = issue.etaInfo;
  const ur = lang === "ur";
  if (!eta || !info || info.state === "none" || info.state === "closed") {
    if (["resolved", "rejected"].includes(issue.status)) return null;
    return (
      <section className="rounded-2xl border border-dashed border-line bg-white/70 p-4 sm:p-5" aria-label="Expected repair time">
        <p className="font-bold text-pulse-900">{ur ? "متوقع مرمت کا وقت" : "Expected repair time"}</p>
        <p className="mt-1 text-sm text-slate-600">
          {ur ? "حکام نے ابھی مرمت کا وقت نہیں بتایا۔ جیسے ہی وقت طے ہوگا، یہاں دکھایا جائے گا۔"
              : "The authority has not given a repair time yet. As soon as a date is committed, it will appear here."}
        </p>
      </section>);
  }
  const date = formatEtaDate(eta.expectedDate);
  const tone = info.state === "overdue" || info.state === "completed_late"
    ? "border-red-200 bg-red-50/70" : info.state === "due_today"
    ? "border-amber-200 bg-amber-50/80" : "border-pulse-100 bg-pulse-50/70";
  const headline = ur
    ? info.state === "completed_on_time" ? `وعدے کے مطابق مرمت مکمل ہو گئی (وعدہ: ${date})`
      : info.state === "completed_late" ? `مرمت مکمل ہوئی، مگر وعدے سے ${info.completedDaysLate} دن دیر سے (وعدہ: ${date})`
      : info.state === "overdue" ? `⚠️ مرمت کا وعدہ ${info.overdueDays} دن گزر چکا ہے — وعدہ تھا: ${date}`
      : info.state === "due_today" ? `آج مرمت مکمل ہونے کا وعدہ ہے (${date})`
      : `متوقع مرمت: ${date} (${info.daysLeft} دن باقی)`
    : info.state === "completed_on_time" ? `Repaired on time — promised by ${date}`
      : info.state === "completed_late" ? `Repaired ${info.completedDaysLate} day(s) after the promised date (${date})`
      : info.state === "overdue" ? `⚠️ Repair overdue by ${info.overdueDays} day(s) — promised by ${date}`
      : info.state === "due_today" ? `Expected repair by today, ${date}`
      : `Expected repair by ${date} (in ${info.daysLeft} day${info.daysLeft === 1 ? "" : "s"})`;
  return (
    <section className={`rounded-2xl border p-4 shadow-calm sm:p-5 ${tone}`} aria-label="Expected repair time">
      <p className="text-lg font-extrabold leading-snug text-pulse-900">{headline}</p>
      {!ur && (
        <p dir="rtl" lang="ur" className="mt-1 text-right text-sm leading-loose text-slate-600">
          {info.state === "overdue" ? `مرمت کا وعدہ ${info.overdueDays} دن گزر چکا ہے۔`
            : info.state === "due_today" ? "آج مرمت مکمل ہونے کا وعدہ ہے۔"
            : info.state === "on_track" ? `متوقع مرمت: ${date} (${info.daysLeft} دن باقی)`
            : info.state === "completed_on_time" ? "وعدے کے مطابق مرمت مکمل ہو گئی۔"
            : `مرمت وعدے سے ${info.completedDaysLate} دن دیر سے مکمل ہوئی۔`}
        </p>)}
      {eta.note && <p className="mt-1 text-sm text-slate-700">
        <b>{ur ? "حکام کا نوٹ:" : "Authority note:"}</b> {eta.note}</p>}
      <p className="mt-1 text-xs text-slate-500">
        {ur ? `وعدہ کرنے والے: ${eta.by}` : `Committed by ${eta.by}`}
        {eta.at ? ` · ${new Date(eta.at).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}` : ""}
      </p>
    </section>);
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={"animate-pulse rounded-2xl bg-[#ece7dc] " + className} />;
}
export function CardSkeletons({ count = 4 }: { count?: number }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2" aria-label="Loading">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card space-y-2">
          <Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-2/3" />
        </div>))}
    </div>);
}
