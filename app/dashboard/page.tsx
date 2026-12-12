"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, fetchMe, Me } from "@/lib/client";
import MapView from "@/components/MapView";
import { IssueCard } from "@/components/IssueBits";
import { CATEGORIES, STATUSES, STATUS_LABEL, categoryById } from "@/lib/constants";

export default function Dashboard() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [issues, setIssues] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [f, setF] = useState({ areaId: "", category: "", status: "", band: "" });
  useEffect(() => { fetchMe().then(setMe);
    api("/api/areas").then((d) => setAreas(d.areas)).catch(() => {});
    api("/api/stats").then(setStats).catch(() => {}); }, []);
  useEffect(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as any);
    api("/api/issues?" + q).then((d) => setIssues(d.issues)).catch(() => {});
  }, [f]);
  const pins = useMemo(() => issues.map((i) => ({ id: i.id, lat: i.lat, lng: i.lng,
    title: i.title, category: i.aiCategory || i.category, band: i.priorityBand,
    href: `/issues/${i.id}`, sub: `${i.areaName} · ${STATUS_LABEL[i.status]} · ${i.priorityBand} ${i.priorityScore}` })), [issues]);
  if (me === undefined) return <p>Loading…</p>;
  if (!me || me.role !== "authority") return (
    <div className="card mx-auto max-w-lg space-y-3 text-center">
      <h1 className="text-xl font-extrabold">City Operations Dashboard</h1>
      <p className="text-slate-600">This area is for the city authority. Log in with the authority demo account to verify, prioritise and assign issues.</p>
      <Link href="/login" className="btn">Log in as authority</Link>
    </div>);
  const maxTrend = Math.max(1, ...(stats?.trend || []).map((t: any) => t.count));
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">City Operations Dashboard</h1>
      {stats && (
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="card">
            <h2 className="font-bold">Queue summary</h2>
            <ul className="mt-2 space-y-1 text-sm">
              <li>Open issues: <b>{stats.open}</b> · Critical: <b className="text-red-600">{stats.critical}</b></li>
              <li>Resolved: <b>{stats.resolved}</b>{stats.avgResolutionDays ? ` · avg ${stats.avgResolutionDays} days` : ""}</li>
              {Object.entries(stats.byBand).map(([b, n]: any) =>
                <li key={b}>{b}: <b>{n}</b></li>)}
            </ul>
          </div>
          <div className="card">
            <h2 className="font-bold">Issues by category</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {CATEGORIES.map((c) => <li key={c.id}>{c.icon} {c.en}: <b>{stats.byCategory[c.id] || 0}</b></li>)}
            </ul>
          </div>
          <div className="card">
            <h2 className="font-bold">Reports trend (8 weeks)</h2>
            <div className="mt-3 flex h-24 items-end gap-1.5">
              {stats.trend.map((t: any) => (
                <div key={t.label} className="flex flex-1 flex-col items-center gap-1">
                  <div className="w-full rounded-t bg-pulse-500" style={{ height: `${(t.count / maxTrend) * 80 + 4}px` }} title={`${t.label}: ${t.count}`} />
                  <span className="text-[10px] text-slate-500">{t.count}</span>
                </div>))}
            </div>
            <p className="text-xs text-slate-500">Includes seeded sample history (labelled SAMPLE on issues).</p>
          </div>
        </section>
      )}
      <section className="card grid gap-3 sm:grid-cols-4">
        <div><label className="label">Area</label>
          <select className="input" value={f.areaId} onChange={(e) => setF({ ...f, areaId: e.target.value })}>
            <option value="">All areas</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></div>
        <div><label className="label">Category</label>
          <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.en}</option>)}
          </select></div>
        <div><label className="label">Status</label>
          <select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            <option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select></div>
        <div><label className="label">Priority</label>
          <select className="input" value={f.band} onChange={(e) => setF({ ...f, band: e.target.value })}>
            <option value="">All priorities</option>{["Critical","High","Medium","Low"].map((b) => <option key={b}>{b}</option>)}
          </select></div>
      </section>
      <MapView pins={pins} height={340} />
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">Priority queue ({issues.length})</h2>
        <p className="text-sm text-slate-500">Sorted by explainable priority score, highest first. Open an issue to verify, assign, or inspect the AI analysis and score breakdown.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {issues.map((i) => <IssueCard key={i.id} issue={i} />)}
        </div>
        {!issues.length && <p className="text-slate-500">No issues match these filters.</p>}
      </section>
    </div>
  );
}
