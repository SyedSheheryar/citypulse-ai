"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/client";
import { StatusBadge, BandBadge, Timeline, AiStatusLabel, VerdictBadge, BeforeAfter, EtaPanel } from "@/components/IssueBits";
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
        <h1 className="page-title">{lang === "ur" ? "اپنی رپورٹ ٹریک کریں" : "Track your report"}</h1>
        <div dir="ltr" role="group" aria-label="Language / زبان" className="flex shrink-0 overflow-hidden rounded-xl border border-line bg-white text-sm font-bold shadow-calm">
          <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")} className={"min-h-[44px] px-3.5 py-2 transition " + (lang === "en" ? "bg-pulse-900 text-white" : "bg-white text-slate-600 hover:bg-pulse-50")}>English</button>
          <button type="button" aria-pressed={lang === "ur"} onClick={() => setLang("ur")} className={"min-h-[44px] px-3.5 py-2 transition " + (lang === "ur" ? "bg-pulse-900 text-white" : "bg-white text-slate-600 hover:bg-pulse-50")}>اردو</button>
        </div>
      </div>
      <p className="page-sub">{lang === "ur"
        ? "رپورٹ جمع کراتے وقت ملا ہوا ٹریکنگ کوڈ درج کریں اور مرمت کی پیش رفت دیکھیں — اکاؤنٹ کی ضرورت نہیں۔"
        : "Enter the tracking code you received when you reported, and follow the repair step by step — no account needed."}</p>
      <form className="card space-y-3 !p-5 text-center sm:!p-6" onSubmit={(e) => { e.preventDefault(); lookup(code); }}>
        <label className="label !mb-0" htmlFor="track-code">{lang === "ur" ? "ٹریکنگ کوڈ" : "Tracking code"}</label>
        <div className="mx-auto flex max-w-md flex-col gap-2 sm:flex-row">
          <input id="track-code" dir="ltr" className="input !min-h-[56px] text-center font-mono !text-xl font-bold uppercase tracking-[0.18em]" placeholder="CP-XXXXX" value={code}
            autoCapitalize="characters" autoComplete="off" spellCheck={false}
            onChange={(e) => setCode(e.target.value.toUpperCase())} />
          <button className="btn-amber shrink-0 px-6" disabled={busy || !code.trim()} aria-busy={busy}>
            {busy && <span className="spinner" aria-hidden />}{busy ? "…" : lang === "ur" ? "تلاش کریں" : "Track"}</button>
        </div>
        <p className="helper">{lang === "ur" ? "مثال: CP-S0001 — کوڈ رپورٹ جمع کرانے کے بعد دکھایا گیا تھا۔" : "Example: CP-S0001 — shown after you submitted your report."}</p>
      </form>
      {error && <div className="error-box" role="alert">{error}
        <span className="mt-1 block font-normal">{lang === "ur" ? "کوڈ دوبارہ جانچیں — یہ CP- سے شروع ہوتا ہے۔" : "Check the code and try again — it starts with CP-."}</span></div>}
      {!issue && !error && !busy && (
        <div className="empty-state">
          <p aria-hidden className="text-3xl text-pulse-600">◎</p>
          <p className="mt-2 font-semibold text-slate-700">{lang === "ur" ? "ابھی کوئی رپورٹ منتخب نہیں" : "No report selected yet"}</p>
          <p className="mt-1 text-sm">{lang === "ur" ? "اوپر کوڈ درج کریں، یا نئی خرابی رپورٹ کریں۔" : "Enter your code above, or report a new fault."}</p>
          <Link href="/report" className="btn-ghost mt-3">{lang === "ur" ? "مسئلہ رپورٹ کریں" : "Report an issue"}</Link>
        </div>)}
      {issue && c && (
        <div className="card space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[22px] font-extrabold leading-snug text-pulse-900">{issue.title}</h2>
              <StatusBadge status={issue.status} />
              <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {lang === "ur" ? c.ur : c.en} · {issue.areaName} · {issue.reportCount} citizen report(s) ·
              {" "}{lang === "ur" ? STATUS_UR[issue.status] : STATUS_LABEL[issue.status]}
              {issue.departmentName ? ` · ${issue.departmentName}` : ""}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2"><AiStatusLabel issue={issue} /><VerdictBadge issue={issue} /></div>
          </div>
          <EtaPanel issue={issue} lang={lang} />
          {(issue.photoData || issue.resolutionPhotoData) &&
            <BeforeAfter before={issue.photoData} after={issue.resolutionPhotoData} />}
          <div>
            <h3 className="section-title mb-3">{lang === "ur" ? "پیش رفت" : "Progress timeline"}</h3>
            <Timeline events={issue.events} />
          </div>
          <Link href={`/issues/${issue.id}`} className="btn-ghost">Full issue detail →</Link>
        </div>
      )}
    </div>
  );
}
export default function Track() {
  return <Suspense fallback={<div className="mx-auto max-w-2xl space-y-4" aria-label="Loading"><div className="h-8 w-64 animate-pulse rounded-xl bg-[#ece7dc]" /><div className="h-32 animate-pulse rounded-2xl bg-[#ece7dc]" /></div>}><TrackInner /></Suspense>;
}
