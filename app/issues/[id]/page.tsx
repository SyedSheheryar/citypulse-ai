"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, fetchMe, compressPhoto, Me } from "@/lib/client";
import MapView from "@/components/MapView";
import { StatusBadge, BandBadge, ScoreBreakdown, Timeline, AiStatusLabel, CostEstimate, BeforeAfter, VerdictBadge, SlaBadge, CardSkeletons, EtaBadge, EtaPanel } from "@/components/IssueBits";
import { categoryById, fmtPKR } from "@/lib/constants";
import { simulateDelay } from "@/lib/delay";
import { ETA_QUICK_CHOICES, karachiToday, addDays, etaGuidance, formatEtaDate } from "@/lib/eta";

export default function IssueDetail({ params }: { params: { id: string } }) {
  const [issue, setIssue] = useState<any>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [fieldUsers, setFieldUsers] = useState<any[]>([]);
  const [assign, setAssign] = useState({ departmentId: "", assignedToId: "" });
  const [note, setNote] = useState("");
  const [resolutionPhoto, setResolutionPhoto] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [delay, setDelay] = useState<any>(null);
  const [delayBusy, setDelayBusy] = useState(false); const [delayError, setDelayError] = useState("");
  const [etaDate, setEtaDate] = useState(""); const [etaNote, setEtaNote] = useState("");
  const [etaBusy, setEtaBusy] = useState(false); const [etaError, setEtaError] = useState("");
  const [etaMsg, setEtaMsg] = useState("");
  async function load() {
    const d = await api(`/api/issues/${params.id}`); setIssue(d.issue);
  }
  useEffect(() => { load().catch((e) => setError(e.message)); fetchMe().then(setMe);
    api("/api/departments").then((d) => { setDepartments(d.departments);
      if (d.departments[0]) setAssign((a) => ({ ...a, departmentId: d.departments[0].id })); }).catch(() => {});
    api("/api/field-users").then((d) => setFieldUsers(d.users)).catch(() => {}); }, []);
  async function act(action: string, extra: any = {}) {
    setBusy(true); setError("");
    try {
      const d = await api(`/api/issues/${params.id}/transition`, { method: "POST",
        body: JSON.stringify({ action, note: note || undefined, ...extra }) });
      setIssue(d.issue); setNote("");
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }
  async function explainDelay() {
    setDelayBusy(true); setDelayError("");
    try { setDelay(await api(`/api/issues/${params.id}/delay`, { method: "POST" })); }
    catch (err: any) { setDelayError(err.message); } finally { setDelayBusy(false); }
  }
  useEffect(() => {
    if (issue?.eta) { setEtaDate(issue.eta.expectedDate); setEtaNote(issue.eta.note || ""); }
  }, [issue?.eta?.expectedDate]);
  async function saveEta(clear = false) {
    setEtaBusy(true); setEtaError(""); setEtaMsg("");
    try {
      const d = await api(`/api/issues/${params.id}/eta`, { method: "POST",
        body: JSON.stringify(clear ? { clear: true }
          : { expectedDate: etaDate, note: etaNote || undefined }) });
      setIssue(d.issue);
      setEtaMsg(clear ? "Repair time removed. Citizens now see that no time is set yet."
        : `Saved — citizens now see: expected repair by ${formatEtaDate(d.issue.eta.expectedDate)}.`);
      if (clear) { setEtaDate(""); setEtaNote(""); }
    } catch (err: any) { setEtaError(err.message); } finally { setEtaBusy(false); }
  }
  async function meToo() {
    setBusy(true); setError("");
    try { const d = await api(`/api/issues/${params.id}/me-too`, { method: "POST" }); setIssue(d.issue); }
    catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }
  if (error && !issue) return (
    <div className="empty-state mx-auto max-w-lg" role="alert">
      <p className="font-semibold text-red-700">{error}</p>
      <p className="mt-1 text-sm">The issue may have been removed, or the link is incorrect.</p>
      <Link href="/" className="btn-ghost mt-3">← Back to city overview</Link>
    </div>);
  if (!issue) return <div className="space-y-4"><div className="h-8 w-96 max-w-full animate-pulse rounded-xl bg-pulse-100" /><CardSkeletons count={2} /></div>;
  const c = categoryById(issue.aiCategory || issue.category);
  const own = me && issue.reporterId === me.id;
  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm font-semibold">
        <Link href="/" className="text-pulse-700 hover:underline">City overview</Link>
        <span aria-hidden className="text-slate-400">›</span>
        <Link href="/dashboard" className="text-pulse-700 hover:underline">Authority queue</Link>
        <span aria-hidden className="text-slate-400">›</span>
        <span aria-current="page" className="font-mono text-slate-500">{issue.trackingCode}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="page-title"><span aria-hidden>{c.icon}</span> {issue.title}</h1>
        <StatusBadge status={issue.status} />
        <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
        {issue.isSample && <span className="badge bg-slate-200 text-slate-600" title="Seeded sample/simulated data">SAMPLE / SIMULATED</span>}
        <SlaBadge issue={issue} /><EtaBadge issue={issue} /><VerdictBadge issue={issue} />
      </div>
      <dl className="card grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3 lg:grid-cols-6">
        {[["Tracking code", issue.trackingCode], ["Category", c.en], ["Area", issue.areaName],
          ["Citizen reports", String(issue.reportCount)],
          ["Reported", new Date(issue.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })],
          ["Department / team", [issue.departmentName, issue.assignedToName].filter(Boolean).join(" · ") || "Not assigned yet"]]
          .map(([k, v]) => (
            <div key={k} className="min-w-0">
              <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{k}</dt>
              <dd className={"mt-0.5 truncate font-semibold text-slate-700 " + (k === "Tracking code" ? "font-mono" : "")} title={v}>{v}</dd>
            </div>))}
      </dl>
      <EtaPanel issue={issue} />
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          {issue.photoData || issue.resolutionPhotoData
            ? <BeforeAfter before={issue.photoData} after={issue.resolutionPhotoData} />
            : <div className="empty-state"><p aria-hidden className="text-3xl">📷</p><p className="mt-2 font-semibold text-slate-700">No evidence photo attached</p><p className="mt-1 text-sm">This report was submitted without a photo, so AI analysis is limited.</p></div>}
          {(issue.resolutionVerification || issue.resolutionConfirmation) && (
            <section className="card space-y-2 border-l-4 border-l-pulse-500">
              <h2 className="font-extrabold">🔍 AI resolution verification</h2>
              <VerdictBadge issue={issue} />
              {issue.resolutionVerification?.evidence &&
                <p className="text-sm"><b>Evidence:</b> {issue.resolutionVerification.evidence}</p>}
              {issue.resolutionVerification?.limitations &&
                <p className="text-sm text-slate-500"><b>Limitations:</b> {issue.resolutionVerification.limitations}</p>}
              {issue.resolutionVerification?.at &&
                <p className="text-xs text-slate-500">Checked {new Date(issue.resolutionVerification.at).toLocaleString()}
                  {issue.resolutionVerification.model && issue.resolutionVerification.model !== "none"
                    ? ` · Gemini ${issue.resolutionVerification.model}` : ""}. The verdict never blocks
                  the workflow — the authority can confirm or reopen manually below.</p>}
              {issue.resolutionConfirmation?.confirmed &&
                <p className="text-sm font-semibold text-pulse-700">✔ Confirmed manually by {issue.resolutionConfirmation.by}
                  {issue.resolutionConfirmation.at ? ` · ${new Date(issue.resolutionConfirmation.at).toLocaleString()}` : ""}</p>}
            </section>)}
          <MapView height={280} center={{ lat: issue.lat, lng: issue.lng }}
            pins={[{ id: issue.id, lat: issue.lat, lng: issue.lng, title: issue.title,
              category: issue.aiCategory || issue.category, band: issue.priorityBand,
              sub: `${issue.areaName} · ${issue.priorityBand} ${issue.priorityScore}` }]} />
        </div>
        <div className="space-y-5">
          <section className="card space-y-2">
            <h2 className="font-extrabold">🤖 AI analysis</h2>
            <AiStatusLabel issue={issue} />
            {issue.aiStatus === "complete" || issue.aiStatus === "low_confidence" || issue.aiStatus === "sample" ? (
              <ul className="space-y-1 text-sm">
                <li>Detected category: <b>{categoryById(issue.aiCategory || issue.category).en}</b>
                  {issue.aiCategory && issue.aiCategory !== issue.category &&
                    <span className="text-amber-700"> (citizen selected {categoryById(issue.category).en})</span>}</li>
                <li>Severity: <b>{issue.severity}/5</b> · Safety risk: <b>{issue.safetyRisk}/5</b>
                  {issue.aiConfidence !== null && <> · Confidence: <b>{Math.round(issue.aiConfidence * 100)}%</b></>}</li>
                {issue.aiEvidence && <li><b>Evidence:</b> {issue.aiEvidence}</li>}
                {issue.recommendedDepartment && <li>Recommended department: <b>{issue.recommendedDepartment}</b></li>}
                {issue.aiLimitations && <li className="text-slate-500"><b>Limitations:</b> {issue.aiLimitations}</li>}
              </ul>
            ) : (
              <p className="text-sm text-slate-600">No AI result is shown for this report because the
                vision model was unavailable or its output failed validation. The citizen-selected
                category (<b>{categoryById(issue.category).en}</b>) and a manual severity baseline are
                used, and authority verification is required. We never fabricate AI output.</p>
            )}
            <CostEstimate issue={issue} />
            {issue.description && <p className="text-sm text-slate-600"><b>Citizen description:</b> {issue.description}</p>}
          </section>
          <section className="card"><ScoreBreakdown issue={issue} /></section>
          <section className="card space-y-3">
            <h2 className="font-extrabold">Actions{me ? <span className="ml-2 text-xs font-semibold capitalize text-slate-500">as {me.role}</span> : null}</h2>
            {error && <p className="error-box" role="alert">{error}</p>}
            {!me && <p className="text-sm text-slate-600"><Link href="/login" className="font-bold text-pulse-700 hover:underline">Log in</Link> as authority or field team to act on this issue, or as a citizen to add your report.</p>}
            {own && <p className="text-sm font-semibold text-amber-700">This is your own report — you cannot verify, assign or resolve it.</p>}
            {me?.role === "citizen" && !["resolved","rejected"].includes(issue.status) && (
              <button className="btn" disabled={busy} aria-busy={busy} onClick={meToo}>{busy && <span className="spinner" aria-hidden />}🙋 Me too — I saw this fault too</button>)}
            {me?.role === "authority" && !own && (
              <div className="space-y-3">
                <div>
                  <label className="label" htmlFor="authority-note">Timeline note (optional)</label>
                  <input id="authority-note" className="input" placeholder="Shown to the citizen on the tracking timeline" value={note}
                    onChange={(e) => setNote(e.target.value)} />
                </div>
                <div className="flex flex-wrap gap-2">
                  {issue.status === "reported" && <>
                    <button className="btn" disabled={busy} aria-busy={busy} onClick={() => act("verify")}>{busy && <span className="spinner" aria-hidden />}✔ Verify</button>
                    <button className="btn-danger" disabled={busy} onClick={() => { if (window.confirm("Reject this report? The citizen will see it as rejected on the timeline.")) act("reject"); }}>Reject</button></>}
                  {issue.status === "verified" && <button className="btn-danger" disabled={busy} onClick={() => { if (window.confirm("Reject this verified report? The citizen will see it as rejected on the timeline.")) act("reject"); }}>Reject</button>}
                  {issue.status === "resolved" && <>
                    {!issue.resolutionConfirmation?.confirmed &&
                      <button className="btn" disabled={busy} aria-busy={busy} onClick={() => act("confirm_resolution")}>{busy && <span className="spinner" aria-hidden />}✔ Confirm resolution manually</button>}
                    <button className="btn-danger" disabled={busy} onClick={() => { if (window.confirm("Reopen this issue for further work? It will return to In progress and the citizen timeline will show the reopen.")) act("reopen"); }}>↩ Reopen for further work</button></>}
                </div>
                {issue.status === "verified" && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div><label className="label" htmlFor="assign-dept">Department</label>
                    <select id="assign-dept" className="input" value={assign.departmentId}
                      onChange={(e) => setAssign({ ...assign, departmentId: e.target.value })}>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select></div>
                    <div><label className="label" htmlFor="assign-field">Field-team member</label>
                    <select id="assign-field" className="input" value={assign.assignedToId}
                      onChange={(e) => setAssign({ ...assign, assignedToId: e.target.value })}>
                      <option value="">Any field-team member</option>
                      {fieldUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select></div>
                    <button className="btn sm:col-span-2" disabled={busy} aria-busy={busy}
                      onClick={() => act("assign", assign)}>{busy && <span className="spinner" aria-hidden />}Assign to department / field team</button>
                  </div>)}
                {!["resolved", "rejected"].includes(issue.status) && (() => {
                  const guide = etaGuidance(issue.priorityBand, issue.createdAt, etaDate || null);
                  const today = karachiToday();
                  return (
                  <div className="space-y-2 rounded-2xl border border-pulse-100 bg-pulse-50/60 p-3">
                    <h3 className="font-bold">📅 Tell citizens when this will be fixed</h3>
                    <p className="helper">{guide.text}</p>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quick repair-time choices">
                      {ETA_QUICK_CHOICES.map((q) => {
                        const d = addDays(today, q.days);
                        return (
                          <button key={q.label} type="button" aria-pressed={etaDate === d}
                            onClick={() => setEtaDate(d)}
                            className={"min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-bold transition " +
                              (etaDate === d ? "bg-pulse-600 text-white" : "bg-white text-pulse-800 ring-1 ring-pulse-200 hover:bg-pulse-100")}>
                            {q.label}</button>);
                      })}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="label" htmlFor="eta-date">Or choose a date</label>
                        <input id="eta-date" type="date" className="input" value={etaDate}
                          min={today} max={addDays(today, 90)}
                          onChange={(e) => setEtaDate(e.target.value)} />
                      </div>
                      <div>
                        <label className="label" htmlFor="eta-note">Note for citizens (optional)</label>
                        <input id="eta-note" className="input" maxLength={300}
                          placeholder="e.g. Waiting for material; crew booked"
                          value={etaNote} onChange={(e) => setEtaNote(e.target.value)} />
                      </div>
                    </div>
                    {etaDate && guide.exceedsSla && (
                      <p className="text-sm font-semibold text-amber-700" role="alert">
                        ⚠️ {formatEtaDate(etaDate)} is past the {issue.priorityBand} SLA target
                        ({formatEtaDate(guide.slaDate)}). You can still commit this date — please
                        add a note so citizens know why.</p>)}
                    {etaError && <p className="error-box" role="alert">{etaError}</p>}
                    {etaMsg && <p className="text-sm font-semibold text-pulse-700" role="status">{etaMsg}</p>}
                    <div className="flex flex-wrap gap-2">
                      <button className="btn" disabled={etaBusy || !etaDate} aria-busy={etaBusy}
                        onClick={() => saveEta(false)}>
                        {etaBusy && <span className="spinner" aria-hidden />}
                        {issue.eta ? "Update repair time" : "Commit repair time"}</button>
                      {issue.eta && (
                        <button className="btn-danger" disabled={etaBusy}
                          onClick={() => { if (window.confirm("Remove the committed repair time? Citizens will see that no time is set yet.")) saveEta(true); }}>
                          Remove</button>)}
                    </div>
                    <p className="text-xs text-slate-500">Citizens see this date with a live countdown
                      on the tracking page. Every change is recorded on the audit timeline.</p>
                  </div>); })()}
              </div>)}
            {me?.role === "field" && !own && (
              <div className="space-y-3">
                <div>
                  <label className="label" htmlFor="field-note">Timeline note (optional)</label>
                  <input id="field-note" className="input" placeholder="Shown to the citizen on the tracking timeline" value={note}
                    onChange={(e) => setNote(e.target.value)} />
                </div>
                {issue.status === "assigned" &&
                  <button className="btn" disabled={busy} aria-busy={busy} onClick={() => act("start")}>{busy && <span className="spinner" aria-hidden />}▶ Start work (in progress)</button>}
                {(issue.status === "in_progress" || issue.status === "assigned") && (
                  <div className="space-y-2">
                    <label className="label" htmlFor="resolution-photo">Resolution photo</label>
                    <input id="resolution-photo" type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="input file:mr-3 file:rounded-lg file:border-0 file:bg-pulse-100 file:px-3 file:py-1.5 file:font-semibold file:text-pulse-800"
                      onChange={async (e) => { const f = e.target.files?.[0];
                        if (f) try { setResolutionPhoto(await compressPhoto(f)); } catch (err: any) { setError(err.message); } }} />
                    {resolutionPhoto && (
                      <div className="relative">
                        <img src={resolutionPhoto} alt="Resolution preview" className="max-h-44 w-full rounded-xl border border-pulse-100 object-cover" />
                        <button type="button" onClick={() => setResolutionPhoto("")}
                          className="absolute right-2 top-2 rounded-full bg-black/65 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-black/80">✕ Remove</button>
                      </div>)}
                    <p className="text-xs text-slate-500">On resolve, AI compares this photo with the original evidence
                      photo and records a verdict (resolved / partially / not resolved / unclear) with confidence.
                      If AI is unavailable, it is labelled for manual authority confirmation — resolution is never blocked.</p>
                    <button className="btn w-full" disabled={busy} aria-busy={busy}
                      onClick={() => act("resolve", { resolutionPhotoData: resolutionPhoto || undefined })}>
                      {busy && <span className="spinner" aria-hidden />}{busy ? "Resolving + AI verifying…" : "✅ Mark resolved + AI verify"}</button>
                  </div>)}
              </div>)}
          </section>
          {me?.role === "authority" && !["resolved", "rejected"].includes(issue.status) && (() => {
            const sim = simulateDelay({ title: issue.title, trackingCode: issue.trackingCode,
              status: issue.status, category: issue.category, aiCategory: issue.aiCategory,
              severity: issue.severity, safetyRisk: issue.safetyRisk,
              areaImportance: issue.areaImportance, areaName: issue.areaName,
              reportCount: issue.reportCount, priorityScore: issue.priorityScore,
              priorityBand: issue.priorityBand, estimatedCostMin: issue.estimatedCostMin,
              estimatedCostMax: issue.estimatedCostMax, createdAt: issue.createdAt });
            return (
          <section className="card space-y-3 border-l-4 border-l-amber2">
            <div>
              <h2 className="font-extrabold">⏳ What if we delay?</h2>
              <p className="helper">Deterministic simulation from this issue's stored data and the
                same priority formula as the queue. Projections use stated assumptions — they are
                planning estimates, not certainties.</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[440px] text-left text-sm">
                <thead><tr className="border-b border-pulse-100 text-xs uppercase tracking-wider text-slate-500">
                  <th scope="col" className="py-1.5 pr-2">Delay</th>
                  <th scope="col" className="py-1.5 pr-2">Projected priority</th>
                  <th scope="col" className="py-1.5 pr-2">Reports</th>
                  <th scope="col" className="py-1.5 pr-2">SLA</th>
                  <th scope="col" className="py-1.5">Repair estimate</th>
                </tr></thead>
                <tbody>
                  {sim.horizons.map((h) => (
                    <tr key={h.delayDays} className="border-b border-pulse-50">
                      <td className="py-2 pr-2 font-bold">+{h.delayDays} days</td>
                      <td className="py-2 pr-2"><b>{h.projectedScore}</b> ({h.projectedBand})
                        {h.scoreDelta > 0 && <span className="text-red-600"> ▲ +{h.scoreDelta}</span>}</td>
                      <td className="py-2 pr-2">~{h.projectedReports}</td>
                      <td className="py-2 pr-2">{h.overdueDays > 0
                        ? <span className="font-semibold text-red-600">{h.overdueDays}d overdue</span>
                        : "within target"}<span className="block text-xs text-slate-500">breach {h.slaBreachDate}</span></td>
                      <td className="py-2">{h.costMin !== null && h.costMax !== null
                        ? `${fmtPKR(h.costMin)} – ${fmtPKR(h.costMax)}` : "—"}
                        <span className="block text-xs text-slate-500">+{h.costIncreasePct}% vs today</span></td>
                    </tr>))}
                </tbody>
              </table>
            </div>
            <details className="text-sm">
              <summary className="cursor-pointer font-semibold text-pulse-700">Assumptions behind these numbers</summary>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-slate-600">
                {sim.assumptions.map((a) => <li key={a}>{a}</li>)}
              </ul>
              <p className="mt-1 text-xs text-slate-500">{sim.basis}</p>
            </details>
            {delayError && <p className="error-box" role="alert">{delayError}</p>}
            {delay ? (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-pulse-700">
                  {delay.source === "gemini" ? `🤖 AI explanation (Gemini ${delay.model})` : "Offline rule-based explanation"}
                </p>
                {delay.note && <p className="text-sm text-amber-700">{delay.note}</p>}
                <div><h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">English</h3>
                  <p className="leading-relaxed">{delay.explanation.english}</p></div>
                <div className="rounded-2xl bg-pulse-50 p-3">
                  <h3 dir="rtl" lang="ur" className="mb-1 text-right text-xs font-bold text-slate-500">اردو وضاحت</h3>
                  <p dir="rtl" lang="ur" className="text-right leading-loose">{delay.explanation.urdu}</p>
                </div>
              </div>
            ) : (
              <button className="btn" disabled={delayBusy} aria-busy={delayBusy} onClick={explainDelay}>
                {delayBusy && <span className="spinner" aria-hidden />}
                {delayBusy ? "Explaining…" : "🤖 Explain in English + اردو"}
              </button>)}
          </section>); })()}
          <section className="card">
            <h2 className="mb-3 font-extrabold">Audit timeline</h2>
            <Timeline events={issue.events} />
          </section>
        </div>
      </div>
    </div>
  );
}
