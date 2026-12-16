"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, fetchMe, compressPhoto, Me } from "@/lib/client";
import MapView from "@/components/MapView";
import { StatusBadge, BandBadge, ScoreBreakdown, Timeline, AiStatusLabel, CostEstimate, BeforeAfter, VerdictBadge, SlaBadge, CardSkeletons } from "@/components/IssueBits";
import { categoryById } from "@/lib/constants";

export default function IssueDetail({ params }: { params: { id: string } }) {
  const [issue, setIssue] = useState<any>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [departments, setDepartments] = useState<any[]>([]);
  const [fieldUsers, setFieldUsers] = useState<any[]>([]);
  const [assign, setAssign] = useState({ departmentId: "", assignedToId: "" });
  const [note, setNote] = useState("");
  const [resolutionPhoto, setResolutionPhoto] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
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
  async function meToo() {
    setBusy(true); setError("");
    try { const d = await api(`/api/issues/${params.id}/me-too`, { method: "POST" }); setIssue(d.issue); }
    catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }
  if (error && !issue) return <p className="rounded-xl bg-red-50 p-4 font-semibold text-red-700">{error}</p>;
  if (!issue) return <div className="space-y-4"><div className="h-8 w-96 max-w-full animate-pulse rounded-xl bg-pulse-100" /><CardSkeletons count={2} /></div>;
  const c = categoryById(issue.aiCategory || issue.category);
  const own = me && issue.reporterId === me.id;
  return (
    <div className="space-y-5">
      <Link href="/dashboard" className="text-sm font-semibold text-pulse-700 hover:underline">← Back to queue</Link>
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-extrabold">{c.icon} {issue.title}</h1>
        <StatusBadge status={issue.status} />
        <BandBadge band={issue.priorityBand} score={issue.priorityScore} />
        {issue.isSample && <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-bold">SAMPLE / SIMULATED</span>}
        <SlaBadge issue={issue} /><VerdictBadge issue={issue} />
      </div>
      <p className="text-sm text-slate-500">
        Tracking code <span className="font-mono font-bold">{issue.trackingCode}</span> · {c.en} · {issue.areaName} ·
        {" "}{issue.reportCount} citizen report(s) · reported {new Date(issue.createdAt).toLocaleString()}
        {issue.departmentName ? ` · ${issue.departmentName}` : ""}
        {issue.assignedToName ? ` · ${issue.assignedToName}` : ""}
      </p>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          {issue.photoData || issue.resolutionPhotoData
            ? <BeforeAfter before={issue.photoData} after={issue.resolutionPhotoData} />
            : <div className="card text-slate-500">No evidence photo attached.</div>}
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
            <h2 className="font-extrabold">Actions</h2>
            {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
            {!me && <p className="text-sm text-slate-600"><Link href="/login" className="font-bold text-pulse-700 hover:underline">Log in</Link> as authority or field team to act on this issue, or as a citizen to add your report.</p>}
            {own && <p className="text-sm font-semibold text-amber-700">This is your own report — you cannot verify, assign or resolve it.</p>}
            {me?.role === "citizen" && !["resolved","rejected"].includes(issue.status) && (
              <button className="btn" disabled={busy} onClick={meToo}>🙋 Me too — I saw this fault too</button>)}
            {me?.role === "authority" && !own && (
              <div className="space-y-3">
                <input className="input" placeholder="Optional note for the timeline" value={note}
                  onChange={(e) => setNote(e.target.value)} />
                <div className="flex flex-wrap gap-2">
                  {issue.status === "reported" && <>
                    <button className="btn" disabled={busy} onClick={() => act("verify")}>✔ Verify</button>
                    <button className="btn-ghost" disabled={busy} onClick={() => act("reject")}>Reject</button></>}
                  {issue.status === "verified" && <button className="btn-ghost" disabled={busy} onClick={() => act("reject")}>Reject</button>}
                  {issue.status === "resolved" && <>
                    {!issue.resolutionConfirmation?.confirmed &&
                      <button className="btn" disabled={busy} onClick={() => act("confirm_resolution")}>✔ Confirm resolution manually</button>}
                    <button className="btn-ghost" disabled={busy} onClick={() => act("reopen")}>↩ Reopen for further work</button></>}
                </div>
                {issue.status === "verified" && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <select className="input" value={assign.departmentId}
                      onChange={(e) => setAssign({ ...assign, departmentId: e.target.value })}>
                      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                    <select className="input" value={assign.assignedToId}
                      onChange={(e) => setAssign({ ...assign, assignedToId: e.target.value })}>
                      <option value="">Any field-team member</option>
                      {fieldUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                    <button className="btn sm:col-span-2" disabled={busy}
                      onClick={() => act("assign", assign)}>Assign to department / field team</button>
                  </div>)}
              </div>)}
            {me?.role === "field" && !own && (
              <div className="space-y-3">
                <input className="input" placeholder="Optional note for the timeline" value={note}
                  onChange={(e) => setNote(e.target.value)} />
                {issue.status === "assigned" &&
                  <button className="btn" disabled={busy} onClick={() => act("start")}>▶ Start work (in progress)</button>}
                {(issue.status === "in_progress" || issue.status === "assigned") && (
                  <div className="space-y-2">
                    <label className="label">Resolution photo</label>
                    <input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="input"
                      onChange={async (e) => { const f = e.target.files?.[0];
                        if (f) try { setResolutionPhoto(await compressPhoto(f)); } catch (err: any) { setError(err.message); } }} />
                    {resolutionPhoto && <img src={resolutionPhoto} alt="Resolution preview" className="max-h-44 rounded-xl border" />}
                    <p className="text-xs text-slate-500">On resolve, AI compares this photo with the original evidence
                      photo and records a verdict (resolved / partially / not resolved / unclear) with confidence.
                      If AI is unavailable, it is labelled for manual authority confirmation — resolution is never blocked.</p>
                    <button className="btn w-full" disabled={busy}
                      onClick={() => act("resolve", { resolutionPhotoData: resolutionPhoto || undefined })}>
                      ✅ Mark resolved + AI verify</button>
                  </div>)}
              </div>)}
          </section>
          <section className="card">
            <h2 className="mb-3 font-extrabold">Audit timeline</h2>
            <Timeline events={issue.events} />
          </section>
        </div>
      </div>
    </div>
  );
}
