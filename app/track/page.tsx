"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/client";
import { StatusBadge, BandBadge, Timeline, AiStatusLabel } from "@/components/IssueBits";
import { categoryById, STATUS_LABEL, STATUS_UR } from "@/lib/constants";

function TrackInner() {
  const params = useSearchParams();
  const [code, setCode] = useState(params.get("code") || "");
  const [issue, setIssue] = useState<any>(null);
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState<"en" | "ur">("en");
  async function lookup(c: string) {
    if (!c.trim()) return;
    setBusy(true); setError("");
    try { const d = await api("/api/track/" + encodeURIComponent(c.trim())); setIssue(d.issue); }
    catch (err: any) { setIssue(null); setError(err.message); } finally { setBusy(false); }
  }
  useEffect(() => { if (params.get("code")) lookup(params.get("code")!); }, []);
  const c = issue ? categoryById(issue.aiCategory || issue.category) : null;
  return (
    <div className="mx-auto max-w-2xl space-y-4" dir={lang === "ur" ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">{lang === "ur" ? "اپنی رپورٹ ٹریک کریں" : "Track your report"}</h1>
        <div className="flex overflow-hidden rounded-xl border border-pulse-200 text-sm font-bold">
          <button onClick={() => setLang("en")} className={"px-3 py-1.5 " + (lang === "en" ? "bg-pulse-600 text-white" : "bg-white")}>English</button>
          <button onClick={() => setLang("ur")} className={"px-3 py-1.5 " + (lang === "ur" ? "bg-pulse-600 text-white" : "bg-white")}>اردو</button>
        </div>
      </div>
      <form className="card flex gap-2" onSubmit={(e) => { e.preventDefault(); lookup(code); }}>
        <input className="input font-mono uppercase" placeholder="CP-XXXXX" value={code}
          onChange={(e) => setCode(e.target.value)} />
        <button className="btn shrink-0" disabled={busy}>{busy ? "…" : lang === "ur" ? "تلاش کریں" : "Track"}</button>
      </form>
      {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
      {issue && c && (
        <div className="card space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold">{c.icon} {issue.title}</h2>
              <StatusBadge status={issue.status} />
              <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {lang === "ur" ? c.ur : c.en} · {issue.areaName} · {issue.reportCount} citizen report(s) ·
              {" "}{lang === "ur" ? STATUS_UR[issue.status] : STATUS_LABEL[issue.status]}
              {issue.departmentName ? ` · ${issue.departmentName}` : ""}
            </p>
            <div className="mt-1"><AiStatusLabel issue={issue} /></div>
          </div>
          {issue.photoData && <img src={issue.photoData} alt="Evidence" className="max-h-64 w-full rounded-xl object-cover" />}
          {issue.resolutionPhotoData && (
            <div><p className="mb-1 text-sm font-bold text-pulse-700">✅ Resolution photo from field team</p>
            <img src={issue.resolutionPhotoData} alt="Resolution" className="max-h-64 w-full rounded-xl object-cover" /></div>)}
          <div>
            <h3 className="mb-3 font-bold">{lang === "ur" ? "پیش رفت" : "Progress timeline"}</h3>
            <Timeline events={issue.events} />
          </div>
          <Link href={`/issues/${issue.id}`} className="btn-ghost">Full issue detail →</Link>
        </div>
      )}
    </div>
  );
}
export default function Track() {
  return <Suspense fallback={<p>Loading…</p>}><TrackInner /></Suspense>;
}
