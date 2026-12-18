"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import MapView from "@/components/MapView";
import { IssueCard, CardSkeletons } from "@/components/IssueBits";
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
    <div className="space-y-8">
      {/* Hero: one headline, one amber action, quiet counters */}
      <section className="overflow-hidden rounded-[20px] bg-pulse-900 text-white shadow-calm">
        <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.5fr_1fr] lg:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-amber2">Sahiwal · Smart city operations</p>
            <h1 className="mt-2 max-w-xl text-[32px] font-extrabold leading-[1.12] tracking-tight sm:text-4xl">
              See a civic fault? Report it with a photo.</h1>
            <p className="mt-3 max-w-xl leading-relaxed text-pulse-100">
              AI identifies the fault and scores how urgent it is, the city authority
              fixes the most critical repairs first, and you follow progress with a
              simple tracking code — no account needed.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link href="/report" className="btn-amber w-full px-6 text-base sm:w-auto">Report an issue</Link>
              <Link href="/track" className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl px-4 py-2.5 font-semibold text-white ring-1 ring-white/35 transition hover:bg-white/10 sm:w-auto">Track my report</Link>
            </div>
            <p className="mt-4 text-[13px] text-pulse-200">
              {CATEGORIES.map((c) => c.en).join("  ·  ")}
            </p>
          </div>
          <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/15 ring-1 ring-white/15" aria-label="City counters">
            {stats ? ([["Open issues", stats.open], ["Critical", stats.critical],
              ["Resolved", stats.resolved], ["Citizen reports", stats.totalReports]] as const).map(([label, v]) => (
              <div key={label} className="bg-pulse-900/95 px-4 py-3.5">
                <dd className="text-[26px] font-extrabold leading-none tabular-nums">{Number(v).toLocaleString()}</dd>
                <dt className="mt-1.5 text-xs font-bold uppercase text-pulse-200">{label}</dt>
              </div>)) : [0,1,2,3].map((i) => (
              <div key={i} className="bg-pulse-900/95 px-4 py-3.5" aria-hidden>
                <div className="h-7 w-12 animate-pulse rounded bg-white/15" />
                <div className="mt-2 h-3 w-20 animate-pulse rounded bg-white/10" />
              </div>))}
          </dl>
        </div>
        {stats && (
          <p className="border-t border-white/10 px-6 py-3 text-xs leading-relaxed text-pulse-200 sm:px-8">
            {stats.sampleCount} of {stats.total} issues are seeded sample/simulated data
            (labelled SAMPLE) so analytics and predictions can be demonstrated.
            {stats.avgResolutionDays ? ` Average resolution time: ${stats.avgResolutionDays} days.` : ""}
          </p>)}
      </section>

      {/* How it works — one quiet row */}
      <ol className="card grid gap-4 !py-4 sm:grid-cols-2 lg:grid-cols-4" aria-label="How CITYPULSE AI works">
        {[["1", "Citizen reports", "Photo + map pin, English or Urdu"],
          ["2", "AI analyses", "Category, severity, safety, confidence"],
          ["3", "Priority engine", "Explainable 0–100 repair ranking"],
          ["4", "Verified repair", "Field photo checked by AI + authority"]]
          .map(([n, t, d]) => (
            <li key={n} className="flex gap-3">
              <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pulse-50 text-sm font-extrabold text-pulse-700 ring-1 ring-pulse-100">{n}</span>
              <span><span className="block font-bold text-pulse-900">{t}</span>
              <span className="block text-sm text-slate-500">{d}</span></span>
            </li>))}
      </ol>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="section-title">Open issues map — Sahiwal</h2>
            <p className="helper">Every open fault, coloured by priority. Tap a pin for details, or switch on the heatmap to see where faults concentrate.</p>
          </div>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold text-slate-600" aria-label="Priority legend">
            {[["Critical", "#dc2626"], ["High", "#ea580c"], ["Medium", "#d97706"], ["Low", "#5f8a6b"]].map(([label, color]) => (
              <li key={label} className="flex items-center gap-1.5">
                <span aria-hidden className="h-2.5 w-2.5 rounded-full ring-2 ring-white" style={{ background: color }} />{label}
              </li>))}
          </ul>
        </div>
        <MapView pins={pins} heatToggle />
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div><h2 className="section-title">Highest-priority open issues</h2>
            <p className="helper">Ranked by the explainable priority score — severity, safety, location, reports and age.</p></div>
          <Link href="/dashboard" className="inline-flex min-h-[44px] items-center text-sm font-semibold text-pulse-700 hover:underline">Authority dashboard →</Link>
        </div>
        {loadError && loaded ? (
          <div className="empty-state" role="alert">
            <p className="font-semibold text-slate-700">Live data could not be loaded.</p>
            <p className="mt-1 text-sm">Check your connection — reporting and tracking still work from the menu above.</p>
            <button onClick={load} className="btn-ghost mt-3">Retry</button>
          </div>
        ) : !loaded ? <CardSkeletons count={4} /> : !issues.length ? (
          <div className="empty-state">
            <p className="font-semibold text-slate-700">No open issues right now</p>
            <p className="mt-1 text-sm">See a civic fault? Your photo report starts the repair workflow.</p>
            <Link href="/report" className="btn-amber mt-3">Report an issue</Link>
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
