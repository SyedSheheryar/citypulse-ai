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
  useEffect(() => {
    api("/api/stats").then(setStats).catch(() => {});
    api("/api/issues?open=1").then((d) => setIssues(d.issues)).catch(() => {});
  }, []);
  const pins = issues.map((i) => ({ id: i.id, lat: i.lat, lng: i.lng, title: i.title,
    category: i.aiCategory || i.category, band: i.priorityBand, href: `/issues/${i.id}`,
    weight: i.priorityScore, sub: `${categoryById(i.aiCategory || i.category).en} · ${i.areaName} · ${i.priorityBand} ${i.priorityScore}` }));
  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-3xl bg-gradient-to-br from-pulse-900 via-pulse-800 to-pulse-600 p-6 text-white shadow-lg sm:p-8">
        <p className="text-xs font-bold uppercase tracking-widest text-amber2">Sahiwal · Smart City Operations</p>
        <h1 className="mt-1 text-2xl font-extrabold sm:text-4xl">See a civic fault? Report it with a photo.</h1>
        <p className="mt-2 max-w-2xl text-pulse-100">
          CITYPULSE AI identifies potholes, garbage overflow, broken streetlights, drainage
          problems and illegal parking from your photo, scores how urgent each fault is with an
          explainable priority engine, and helps the city authority fix the most critical
          repairs first. Track your report with a simple code — no account needed.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/report" className="btn bg-amber2 text-pulse-900 hover:bg-amber-400">📸 Report an issue</Link>
          <Link href="/track" className="btn-ghost">Track my report</Link>
          <Link href="/insights" className="btn-ghost">Predictive insights</Link>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {CATEGORIES.map((c) => <span key={c.id} className="rounded-full bg-white/10 px-3 py-1">{c.icon} {c.en}</span>)}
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
              <div className="text-3xl font-extrabold text-pulse-700">{v as number}</div>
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
        <h2 className="text-xl font-extrabold">Open issues map — Sahiwal</h2>
        <MapView pins={pins} heatToggle />
        <p className="text-xs text-slate-500">Pin colour = priority band (red Critical, orange High, amber Medium, green Low). Tap a pin for details.</p>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-extrabold">Highest-priority open issues</h2>
          <Link href="/dashboard" className="text-sm font-semibold text-pulse-700 hover:underline">Authority dashboard →</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {issues.slice(0, 6).map((i) => <IssueCard key={i.id} issue={i} />)}
        </div>
        {!issues.length && <CardSkeletons count={4} />}
      </section>
    </div>
  );
}
