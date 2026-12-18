"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, fetchMe, Me } from "@/lib/client";
import MapView from "@/components/MapView";
import { IssueCard, CardSkeletons } from "@/components/IssueBits";
import { SLA_LEGEND } from "@/lib/sla";
import { rankMonsoon, MONSOON_EXPLAINER } from "@/lib/monsoon";
import { CATEGORIES, STATUSES, STATUS_LABEL, categoryById } from "@/lib/constants";

export default function Dashboard() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [issues, setIssues] = useState<any[]>([]);
  const [areas, setAreas] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [f, setF] = useState({ areaId: "", category: "", status: "", band: "" });
  const [briefing, setBriefing] = useState<any>(null);
  const [briefBusy, setBriefBusy] = useState(false); const [briefError, setBriefError] = useState("");
  const [loading, setLoading] = useState(true);
  const [monsoonMode, setMonsoonMode] = useState(false);
  async function generateBriefing() {
    setBriefBusy(true); setBriefError("");
    try { const d = await api("/api/insights/summary", { method: "POST" }); setBriefing(d.briefing); }
    catch (err: any) { setBriefError(err.message); } finally { setBriefBusy(false); }
  }
  useEffect(() => { fetchMe().then(setMe);
    api("/api/areas").then((d) => setAreas(d.areas)).catch(() => {});
    api("/api/stats").then(setStats).catch(() => {}); }, []);
  useEffect(() => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as any);
    setLoading(true); api("/api/issues?" + q).then((d) => setIssues(d.issues)).catch(() => {}).finally(() => setLoading(false));
  }, [f]);
  const monsoonRanked = useMemo(() => rankMonsoon(issues), [issues]);
  const displayIssues = monsoonMode
    ? monsoonRanked.map((r) => ({ issue: r.issue, monsoon: r }))
    : issues.map((issue) => ({ issue, monsoon: undefined as any }));
  const pins = useMemo(() => displayIssues.map(({ issue: i, monsoon }) => ({ id: i.id, lat: i.lat, lng: i.lng,
    title: i.title, category: i.aiCategory || i.category,
    band: monsoonMode && monsoon ? monsoon.monsoonBand : i.priorityBand,
    weight: monsoonMode && monsoon ? monsoon.monsoonScore : i.priorityScore,
    href: `/issues/${i.id}`,
    sub: `${i.areaName} · ${STATUS_LABEL[i.status]} · ${i.priorityBand} ${i.priorityScore}` +
      (monsoonMode && monsoon && monsoon.monsoonPoints > 0 ? ` · 🌧️ monsoon ${monsoon.monsoonScore} (+${monsoon.monsoonPoints})` : "") })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [issues, monsoonMode]);
  if (me === undefined) return <div className="space-y-4"><div className="h-8 w-72 animate-pulse rounded-xl bg-[#ece7dc]" /><CardSkeletons /></div>;
  if (!me || me.role !== "authority") return (
    <div className="card mx-auto max-w-lg space-y-3 text-center">
      <h1 className="page-title">City Operations Dashboard</h1>
      <p className="text-slate-600">This area is for the city authority. Log in with the authority demo account to verify, prioritise and assign issues.</p>
      <Link href="/login" className="btn-amber">Log in as authority</Link>
    </div>);
  const maxTrend = Math.max(1, ...(stats?.trend || []).map((t: any) => t.count));
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">City Operations Dashboard</h1>
        <p className="page-sub">Verify citizen reports, follow the explainable priority queue, and assign repairs to departments and field teams.</p>
      </div>
      <section className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Authority daily briefing <span className="font-semibold text-slate-500">(English + اردو)</span></h2>
          <button className="btn-amber" disabled={briefBusy} aria-busy={briefBusy} onClick={generateBriefing}>
            {briefBusy && <span className="spinner" aria-hidden />}{briefBusy ? "Generating…" : "Generate today's briefing"}</button>
        </div>
        {briefError && <div className="error-box" role="alert">{briefError} <button type="button" onClick={generateBriefing} className="ml-2 font-bold underline">Retry</button></div>}
        {briefing ? (<>
          <p className="text-xs font-semibold text-pulse-700">
            {briefing.source === "gemini" ? `🤖 AI briefing (Gemini ${briefing.model})` : "Offline rule-based briefing"}
            {" · generated "}{new Date(briefing.generatedAt).toLocaleString()}</p>
          {briefing.note && <p className="text-sm text-amber-700">{briefing.note}</p>}
          <div><h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">English</h3><p className="leading-relaxed">{briefing.english}</p></div>
          <div className="rounded-2xl bg-pulse-50 p-4"><h3 dir="rtl" lang="ur" className="mb-1 text-right text-xs font-bold text-slate-500">اردو خلاصہ</h3><p dir="rtl" lang="ur" className="text-right leading-loose">{briefing.urdu}</p></div>
          <p className="text-xs text-slate-500">Data basis: {briefing.basis} Every number comes from the stored issue database.</p>
        </>) : (
          <p className="text-sm text-slate-600">One click summarises open and Critical counts, SLA-overdue issues,
            the top recurrence hotspot and the first three recommended actions — in English and Urdu,
            using exact database numbers only. If Gemini is unavailable, a clearly labelled offline
            rule-based briefing from the same numbers is shown instead.</p>)}
      </section>
      {stats && (<>
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Queue summary">
          <div className="stat-card"><div className="stat-num">{stats.open}</div><div className="stat-label">Open issues</div></div>
          <div className="stat-card"><div className="stat-num text-red-600">{stats.critical}</div><div className="stat-label">Critical priority</div></div>
          <div className="stat-card">
            <div className="stat-num">{stats.etaCommitted ?? 0}</div>
            <div className="stat-label">Repair-time commitments</div>
            <p className="mt-1 text-[13px] text-slate-500">
              {(stats.etaDueToday ?? 0) > 0 && <><b className="text-amber-700">{stats.etaDueToday} due today</b> · </>}
              {(stats.etaOverdue ?? 0) > 0
                ? <b className="text-red-600">{stats.etaOverdue} overdue</b> : "none overdue"}
            </p>
          </div>
          <div className="stat-card"><div className="stat-num">{stats.resolved}</div>
            <div className="stat-label">Resolved{stats.avgResolutionDays ? ` · avg ${stats.avgResolutionDays} days` : ""}</div></div>
        </section>
        <details className="card !py-3">
          <summary className="flex min-h-[44px] cursor-pointer items-center font-bold text-pulse-900">Queue breakdown — bands, categories, trend</summary>
          <div className="grid gap-4 pt-2 sm:grid-cols-3">
            <div><h3 className="label">By priority band</h3>
              <ul className="space-y-1 text-sm">{Object.entries(stats.byBand).map(([b, n]: any) =>
                <li key={b} className="flex justify-between"><span>{b}</span><b className="tabular-nums">{n}</b></li>)}</ul></div>
            <div><h3 className="label">Issues by category</h3>
              <ul className="space-y-1 text-sm">{CATEGORIES.map((c) =>
                <li key={c.id} className="flex justify-between"><span>{c.icon} {c.en}</span><b className="tabular-nums">{stats.byCategory[c.id] || 0}</b></li>)}</ul></div>
            <div><h3 className="label">Reports trend (8 weeks)</h3>
              <div className="flex h-24 items-end gap-1.5" role="img" aria-label={"Reports per week, oldest to newest: " + stats.trend.map((t: any) => `${t.label} ${t.count}`).join(", ")}>
                {stats.trend.map((t: any) => (
                  <div key={t.label} className="flex flex-1 flex-col items-center gap-1">
                    <div className="w-full rounded-t bg-pulse-600" style={{ height: `${(t.count / maxTrend) * 72 + 4}px` }} title={`${t.label}: ${t.count}`} />
                    <span className="text-[10px] tabular-nums text-slate-500">{t.count}</span>
                  </div>))}
              </div>
              <p className="text-xs text-slate-500">Includes seeded sample history (labelled SAMPLE on issues).</p></div>
          </div>
        </details>
      </>)}
      <section className="card space-y-3 !py-4" aria-label="Filter the priority queue">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-title">Priority queue filters</h2>
          <div className="flex items-center gap-3 text-sm">
            <span className="font-semibold text-slate-500" aria-live="polite">{loading ? "Loading…" : `${issues.length} issue${issues.length === 1 ? "" : "s"} shown`}</span>
            {(f.areaId || f.category || f.status || f.band) &&
              <button type="button" onClick={() => setF({ areaId: "", category: "", status: "", band: "" })}
                className="font-bold text-pulse-700 hover:underline">✕ Clear filters</button>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <div><label className="label" htmlFor="flt-area">Area</label>
          <select id="flt-area" className="input" value={f.areaId} onChange={(e) => setF({ ...f, areaId: e.target.value })}>
            <option value="">All areas</option>{areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select></div>
        <div><label className="label" htmlFor="flt-category">Category</label>
          <select id="flt-category" className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            <option value="">All categories</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.en}</option>)}
          </select></div>
        <div><label className="label" htmlFor="flt-status">Status</label>
          <select id="flt-status" className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
            <option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select></div>
        <div><label className="label" htmlFor="flt-band">Priority</label>
          <select id="flt-band" className="input" value={f.band} onChange={(e) => setF({ ...f, band: e.target.value })}>
            <option value="">All priorities</option>{["Critical","High","Medium","Low"].map((b) => <option key={b}>{b}</option>)}
          </select></div>
        </div>
        <div className={"flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border p-3 " + (monsoonMode ? "border-sky-200 bg-sky-50/70" : "border-line bg-[#fbf9f5]")}>
          <button type="button" role="switch" aria-checked={monsoonMode} onClick={() => setMonsoonMode(!monsoonMode)}
            className="inline-flex min-h-[44px] items-center gap-2.5 font-bold text-pulse-900">
            <span aria-hidden className={"relative h-6 w-11 shrink-0 rounded-full transition " + (monsoonMode ? "bg-sky-700" : "bg-[#d8d2c6]")}>
              <span className={"absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all " + (monsoonMode ? "left-[22px]" : "left-0.5")} />
            </span>
            Monsoon / flood-risk mode {monsoonMode ? "on" : "off"}
          </button>
          <p className="min-w-[220px] flex-1 text-[13px] leading-relaxed text-slate-600">{monsoonMode
            ? "Queue re-ranked for monsoon rain: drainage and water-adjacent faults rise with transparent added points on each card. Original scores are unchanged."
            : "During monsoon rain, blocked drains and water-filled potholes become emergencies. Re-rank the open queue with transparent flood-risk points — original scores stay visible."}</p>
        </div>
        <p className="text-xs leading-relaxed text-slate-500">{MONSOON_EXPLAINER}</p>
      </section>
      <MapView pins={pins} height={320} heatToggle />
      <section className="space-y-3">
        <h2 className="section-title">{monsoonMode ? "Monsoon priority queue" : "Priority queue"} <span className="tabular-nums text-slate-400">({issues.length})</span></h2>
        <p className="text-sm text-slate-500">{monsoonMode
          ? "Sorted by monsoon score (original priority + flood-risk points), highest first. Each card shows the original score, the added points and the reason."
          : "Sorted by explainable priority score, highest first."} Open an issue to verify, assign, or inspect the AI analysis and score breakdown. {SLA_LEGEND}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {displayIssues.map(({ issue, monsoon }) =>
            <IssueCard key={issue.id} issue={issue} monsoon={monsoonMode ? monsoon : undefined} />)}
        </div>
        {loading ? <CardSkeletons /> : !issues.length && (
          <div className="empty-state">
            <p className="font-semibold text-slate-700">No issues match these filters</p>
            <p className="mt-1 text-sm">Try a different area, category, status or priority.</p>
            <button type="button" onClick={() => setF({ areaId: "", category: "", status: "", band: "" })} className="btn-ghost mt-3">Clear all filters</button>
          </div>)}
      </section>
    </div>
  );
}
