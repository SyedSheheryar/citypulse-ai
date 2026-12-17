"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import MapView from "@/components/MapView";
import { IssueCard, CardSkeletons, Skeleton } from "@/components/IssueBits";
import { CATEGORIES, categoryById } from "@/lib/constants";

export default function Home() {
  const [stats, setStats] = useState<any>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [loadError, setLoadError] = useState(false);
  const [loaded, setLoaded] = useState(false);
  function load() {
    setLoadError(false);
    api("/api/stats").then(setStats).catch(() => setLoadError(true));
    api("/api/issues?open=1").then((d) => setIssues(d.issues))
      .catch(() => setLoadError(true)).finally(() => setLoaded(true));
  }
  useEffect(load, []);
  const pins = issues.map((i) => ({ id: i.id, lat: i.lat, lng: i.lng, title: i.title,
    category: i.aiCategory || i.category, band: i.priorityBand, href: `/issues/${i.id}`,
    weight: i.priorityScore, sub: `${categoryById(i.aiCategory || i.category).en} · ${i.areaName} · ${i.priorityBand} ${i.priorityScore}` }));
  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-pulse-900 to-pulse-800 p-6 text-white shadow-lg ring-1 ring-pulse-900/20 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-amber2">Sahiwal · Smart City Operations</p>
        <h1 className="mt-2 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">See a civic fault? Report it with a photo.</h1>
        <p className="mt-3 max-w-2xl leading-relaxed text-pulse-100">
          CITYPULSE AI identifies potholes, garbage overflow, broken streetlights, drainage
          problems and illegal parking from your photo, scores how urgent each fault is with an
          explainable priority engine, and helps the city authority fix the most critical
          repairs first. Track your report with a simple code — no account needed.
        </p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
          <Link href="/report" className="btn w-full bg-amber2 px-5 text-base sm:w-auto text-pulse-900 hover:bg-amber-400">📸 Report an issue</Link>
          <Link href="/track" className="btn-ghost w-full border-white/30 sm:w-auto bg-white/10 text-white hover:bg-white/20">Track my report</Link>
          <Link href="/insights" className="btn-ghost w-full border-white/30 sm:w-auto bg-white/10 text-white hover:bg-white/20">Predictive insights</Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {CATEGORIES.map((c) => <span key={c.id} className="rounded-full bg-white/10 px-3 py-1 text-pulse-50"><span aria-hidden>{c.icon}</span> {c.en}</span>)}
        </div>
        <ol className="mt-6 grid gap-2 text-sm sm:grid-cols-4">
          {[["📸", "1 · Citizen reports", "Photo + map pin, English or Urdu"],
            ["🤖", "2 · AI analyses", "Category, severity, safety, confidence"],
            ["🎯", "3 · Priority engine", "Explainable 0–100 repair ranking"],
            ["✅", "4 · Verified repair", "Field photo checked by AI + authority"]]
            .map(([icon, t, d]) => (
              <li key={t} className="rounded-2xl bg-white/10 p-3">
                <div className="font-bold">{icon} {t}</div>
                <div className="mt-0.5 text-pulse-100">{d}</div>
              </li>))}
        </ol>
      </section>

      {!stats ? (<section className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0,1,2,3].map((i)=><Skeleton key={i} className="h-24" />)}</section>) : (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[["Open issues", stats.open], ["Critical priority", stats.critical],
            ["Resolved", stats.resolved], ["Citizen reports", stats.totalReports]].map(([label, v]) => (
            <div key={label as string} className="card text-center">
              <div className="text-3xl font-extrabold tabular-nums text-pulse-700">{(v as number).toLocaleString()}</div>
              <div className="text-sm text-slate-500">{label as string}</div>
            </div>))}
          <p className="col-span-2 text-xs text-slate-500 sm:col-span-4">
            City-health overview for Sahiwal. {stats.sampleCount} of {stats.total} issues are
            seeded sample/simulated data (labelled SAMPLE) so analytics and predictions can be demonstrated.
            {stats.avgResolutionDays ? ` Average resolution time: ${stats.avgResolutionDays} days.` : ""}
          </p>
        </section>
      )}

      <section className="space-y-3">
        <div>
          <h2 className="section-title">Open issues map — Sahiwal</h2>
          <p className="helper">Every open fault, coloured by priority. Tap a pin for details, or switch on the heatmap to see where faults concentrate.</p>
        </div>
        <MapView pins={pins} heatToggle />
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-600" aria-label="Priority legend">
          {[["Critical", "#dc2626"], ["High", "#ea580c"], ["Medium", "#d97706"], ["Low", "#16a34a"]].map(([label, color]) => (
            <li key={label} className="flex items-center gap-1.5">
              <span aria-hidden className="h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: color }} />{label}
            </li>))}
        </ul>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div><h2 className="section-title">Highest-priority open issues</h2><p className="helper">Ranked by the explainable priority score — severity, safety, location, reports and age.</p></div>
          <Link href="/dashboard" className="text-sm font-semibold text-pulse-700 hover:underline">Authority dashboard →</Link>
        </div>
        {loadError && loaded ? (
          <div className="empty-state" role="alert">
            <p className="font-semibold text-slate-700">Live data could not be loaded.</p>
            <p className="mt-1 text-sm">Check your connection — reporting and tracking still work from the menu above.</p>
            <button onClick={load} className="btn-ghost mt-3">Retry</button>
          </div>
        ) : !loaded ? <CardSkeletons count={4} /> : !issues.length ? (
          <div className="empty-state">
            <p className="font-semibold text-slate-700">No open issues right now 🎉</p>
            <p className="mt-1 text-sm">See a civic fault? Your photo report starts the repair workflow.</p>
            <Link href="/report" className="btn mt-3">📸 Report an issue</Link>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {issues.slice(0, 6).map((i) => <IssueCard key={i.id} issue={i} />)}
          </div>
        )}
      </section>
    </div>
  );
}
