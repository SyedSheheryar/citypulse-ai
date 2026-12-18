"use client";
import { useEffect, useState } from "react";
import { api, fetchMe, Me } from "@/lib/client";
import MapView from "@/components/MapView";
import { categoryById, fmtPKR } from "@/lib/constants";
import { CardSkeletons } from "@/components/IssueBits";

/** Render the AI summary's simple **bold** markers as real emphasis. */
function RichText({ text }: { text: string }) {
  return (<div className="space-y-2 leading-relaxed">
    {text.split(/\n+/).filter(Boolean).map((para, i) => (
      <p key={i}>{para.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
        part.startsWith("**") && part.endsWith("**")
          ? <b key={j}>{part.slice(2, -2)}</b> : <span key={j}>{part}</span>)}</p>))}
  </div>);
}
export default function Insights() {
  const [data, setData] = useState<any>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  useEffect(() => { api("/api/insights").then(setData).catch((e) => setError(e.message));
    fetchMe().then(setMe); }, []);
  async function generate() {
    setBusy(true); setError("");
    try { setAiSummary(await api("/api/insights/summary", { method: "POST" })); }
    catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }
  if (!data) return error ? <div className="error-box mx-auto max-w-lg text-center" role="alert">{error}<span className="mt-1 block font-normal">Please refresh the page to try again.</span></div> : <div className="space-y-4"><div className="h-8 w-80 animate-pulse rounded-xl bg-[#ece7dc]" /><CardSkeletons /></div>;
  const pins = data.hotspots.map((h: any, idx: number) => ({
    id: idx, lat: h.lat, lng: h.lng, title: `${categoryById(h.category).en} — ${h.areaName}`,
    category: h.category, band: h.forecastNext30 >= 3 ? "Critical" : h.forecastNext30 >= 1.5 ? "High" : "Medium",
    weight: Math.min(100, h.forecastNext30 * 30), sub: `${h.total} reports · ~${h.forecastNext30} expected next 30 days` }));
  return (
    <div className="space-y-5">
      <div><h1 className="page-title">Predictive Maintenance &amp; Insights</h1>
      <p className="page-sub">Where will faults recur next? Hotspots are ranked by a transparent
        recurrence forecast from current + historical issues, so preventive work and budget can be
        planned before failure — not only after complaints.</p></div>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[["Open issues", data.openCount], ["Critical", data.criticalCount],
          ["Est. open repair budget (low)", fmtPKR(data.budgetMin)],
          ["Est. open repair budget (high)", fmtPKR(data.budgetMax)]].map(([label, v]) => (
          <div key={label as string} className="stat-card">
            <div className="stat-num !text-[22px]">{v}</div>
            <div className="stat-label">{label}</div>
          </div>))}
      </section>
      <section className="card space-y-3">
        <div><h2 className="section-title">Decision-maker summary</h2><p className="helper">Takeaway: what needs preventive work and budget first, from stored statistics.</p></div>
        {aiSummary ? (
          <>
            <p className="text-sm font-semibold text-pulse-700">
              {aiSummary.source === "gemini" ? `🤖 AI summary (Gemini ${aiSummary.model})` : "Offline rule-based summary"}
            </p>
            {aiSummary.note && <p className="text-sm text-amber-700">{aiSummary.note}</p>}
            <RichText text={aiSummary.summary} />
            {aiSummary.briefing && (
              <div className="space-y-2 rounded-2xl bg-pulse-50 p-4">
                <p className="text-xs font-semibold text-pulse-700">
                  {aiSummary.briefing.source === "gemini"
                    ? `🤖 Daily briefing (Gemini ${aiSummary.briefing.model})` : "Offline rule-based daily briefing"}
                  {" · generated "}{new Date(aiSummary.briefing.generatedAt).toLocaleString()}</p>
                {aiSummary.briefing.note && <p className="text-sm text-amber-700">{aiSummary.briefing.note}</p>}
                <p className="leading-relaxed">{aiSummary.briefing.english}</p>
                <p dir="rtl" lang="ur" className="text-right leading-loose">{aiSummary.briefing.urdu}</p>
                <p className="text-xs text-slate-500">Data basis: {aiSummary.briefing.basis}</p>
              </div>)}
          </>
        ) : (
          <>
            <p className="text-sm font-semibold text-slate-500">Offline rule-based summary (from stored statistics)</p>
            <RichText text={data.offlineSummary} />
          </>
        )}
        {me?.role === "authority"
          ? <button className="btn" disabled={busy} aria-busy={busy} onClick={generate}>
              {busy && <span className="spinner" aria-hidden />}{busy ? "Generating…" : "Generate AI summary + daily briefing (EN/UR)"}</button>
          : <p className="text-xs text-slate-500">Log in as the city authority to generate a Gemini AI summary. Without a Gemini key, the labelled offline summary above is used — never fabricated AI text.</p>}
        {error && <div className="error-box" role="alert">{error} <button type="button" onClick={generate} className="ml-2 font-bold underline">Retry</button></div>}
      </section>
      {data.monsoon && (
      <section className="card space-y-3">
        <div>
          <h2 className="section-title">Monsoon readiness — Sahiwal</h2>
          <p className="helper">Pre-monsoon preventive plan from exact open-issue counts.
            Rule-based checklist (labelled as such), not a weather or flood forecast.
            Use Monsoon mode on the authority dashboard to re-rank the queue the same way.</p>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">
          {[["Open drainage faults", data.monsoon.openDrainage],
            ["Garbage points (drain-blocking risk)", data.monsoon.openGarbage],
            ["Potholes near drainage faults", data.monsoon.potholesNearDrainage],
            ["Broken streetlights", data.monsoon.openStreetlights],
            ["Illegal parking (access risk)", data.monsoon.openParking]].map(([label, v]: any) => (
            <span key={label} className="badge bg-sky-50 font-semibold text-sky-900 ring-1 ring-sky-100">{label}: {v}</span>))}
        </div>
        {data.monsoon.drainageHotspots.length > 0 && (
          <div>
            <h3 className="text-sm font-bold">Drainage hotspots, ranked</h3>
            <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm">
              {data.monsoon.drainageHotspots.map((h: any) => (
                <li key={h.areaName}><b>{h.areaName}</b> — {h.open} open / {h.total} total,
                  ~{h.forecastNext30} expected next 30 days. {h.recommendation}</li>))}
            </ol>
          </div>)}
        <div>
          <h3 className="text-sm font-bold">Pre-monsoon preventive checklist</h3>
          <ul className="mt-1 space-y-1 text-sm">
            {data.monsoon.checklist.map((c: string, i: number) => (
              <li key={i} className="flex gap-2"><span aria-hidden>☐</span><span>{c}</span></li>))}
          </ul>
        </div>
        <p className="text-xs text-slate-500">{data.monsoon.basis}</p>
      </section>)}
      <section className="space-y-3">
        <div><h2 className="section-title">Hotspot map</h2>
        <p className="helper">Takeaway: pins glow where recurrence is forecast highest — preventive work belongs there first.</p></div>
        <MapView pins={pins} height={360} heatToggle />
      </section>
      <section className="space-y-3">
        <div><h2 className="section-title">Recurrence hotspots</h2><p className="helper">Ranked by expected recurrence in the next 30 days. Scroll sideways on small screens to see cost and recommendation.</p></div>
        <div className="overflow-x-auto rounded-2xl border border-line bg-white shadow-calm">
          <table className="data-table min-w-[760px]">
            <thead><tr>
              {["Area", "Fault", "Total", "Open", "Last 30d", "Forecast next 30d", "Avg fix", "Est. open cost", "Preventive recommendation"]
                .map((h) => <th key={h} scope="col">{h}</th>)}
            </tr></thead>
            <tbody>
              {data.hotspots.map((h: any, idx: number) => (
                <tr key={idx}>
                  <td className="font-semibold text-pulse-900">{h.areaName}</td>
                  <td>{categoryById(h.category).icon} {categoryById(h.category).en}</td>
                  <td>{h.total}</td>
                  <td>{h.open}</td>
                  <td>{h.last30}</td>
                  <td><span className="badge bg-pulse-50 tabular-nums text-pulse-800 ring-1 ring-pulse-100">~{h.forecastNext30}</span></td>
                  <td>{h.avgResolutionDays ? h.avgResolutionDays + " days" : "—"}</td>
                  <td>{h.open ? `${fmtPKR(h.estCostMin)} – ${fmtPKR(h.estCostMax)}` : "—"}</td>
                  <td className="text-slate-600">{h.recommendation}</td>
                </tr>))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">{data.assumptions} {data.sampleCount} of {data.total} issues are seeded sample/simulated history.</p>
      </section>
    </div>
  );
}
