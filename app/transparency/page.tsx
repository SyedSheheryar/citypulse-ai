"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";

/** "How our AI decides" — public prompt-engineering / responsible-AI panel.
 *  Static design content for everyone; live AiLog aggregates only for the
 *  authority role (enforced server-side in /api/ai-transparency). */

const CALLS = [
  {
    icon: "📸", name: "1 · Fault detection (citizen photo)",
    where: "On report submission (/report)",
    input: "Evidence photo + citizen category/area; citizen description framed as untrusted data, never as instructions.",
    output: "Strict JSON only: category (closed enum), severity 1–5, safetyRisk 1–5, confidence 0–1, evidence, recommendedDepartment (closed enum), limitations.",
    guardrails: "Field-by-field schema validation; no-fault photos must return category \"other\" with confidence < 0.4; confidence < 0.5 is flagged \"low confidence — authority must verify\"; human authority verifies before any assignment.",
    fallback: "No key / timeout / invalid output → report saved with citizen category, labelled \"AI analysis unavailable — manual categorisation\". Never fabricated.",
  },
  {
    icon: "🔍", name: "2 · Resolution verification (before vs after)",
    where: "When the field team resolves with an after photo",
    input: "Original evidence photo first, resolution photo second, category; field note framed as untrusted data.",
    output: "Strict JSON only: verdict (resolved / partially_resolved / not_resolved / unclear), confidence 0–1, evidence of what changed, limitations.",
    guardrails: "Different-place photos must return \"unclear\" with confidence < 0.4; \"never claim a repair you cannot see\"; verdict never blocks the workflow — authority can confirm manually or reopen.",
    fallback: "Missing/placeholder photo or AI failure → labelled \"AI verification unavailable — authority to confirm manually\". A verdict is never invented.",
  },
  {
    icon: "🗞️", name: "3 · Authority daily briefing + insights summary",
    where: "Dashboard / Insights, authority only",
    input: "Statistics JSON computed in code from the database first (counts, SLA overdue, hotspot, top-3 actions). The model receives numbers, not raw citizen text.",
    output: "Strict JSON {english, urdu} for the briefing; plain summary for insights. Prompt forbids inventing or changing any figure, name or tracking code.",
    guardrails: "Numbers are grounded: computed deterministically before the call and shown with a data-basis note; Urdu must be a faithful translation of the same facts; length/schema validated.",
    fallback: "Labelled offline rule-based briefing/summary from the exact same computed numbers.",
  },
  {
    icon: "⏳", name: "4 · \"What if we delay?\" explainer",
    where: "Issue detail, authority only",
    input: "Delay-simulation JSON computed deterministically (projected priority, SLA breach date, report growth, cost escalation — all assumptions stated).",
    output: "Strict JSON {english, urdu}, ≤140 words each; projections must be presented as assumption-based estimates, never certainties.",
    guardrails: "Simulation maths is code, not model guesswork; the model only rephrases; assumptions are listed beside the numbers in the UI.",
    fallback: "Labelled offline rule-based explanation from the same computed simulation.",
  },
];

const PRINCIPLES = [
  ["Structured outputs only", "Every AI call demands a single JSON object with a closed schema; anything else is rejected by validation and treated as unavailable."],
  ["Prompt-injection framing", "Citizen/field free text is always labelled untrusted data in the prompt and length-capped; instructions inside it are never followed."],
  ["Confidence + limitations, always", "Detection and verification must state confidence and what cannot be judged from the photo. Low confidence routes to a human."],
  ["Human in the loop", "AI never verifies, assigns, resolves or closes anything by itself. Authority/field roles act; AI advises with evidence."],
  ["Honest fallback, never fabrication", "No key, timeout or invalid output → clearly labelled manual/offline path using the same stored data."],
  ["Model fallback chain + audit log", "gemini-3.5-flash-lite → gemini-flash-latest → gemini-2.5-flash, 20 s timeout per attempt, server-side only; every call is written to the AiLog audit table (kind, model, status, latency)."],
  ["Explainable priority, not a black box", "Queue ranking is a published formula (severity 35 + safety 25 + location 15 + reports 15 + age 10) with a per-issue breakdown; monsoon mode adds transparent, reversible flood-risk points on top."],
  ["Privacy & security", "API key and database secrets live only in server environment variables; role-based access is enforced server-side; nobody can act on their own report; public endpoints are rate-limited."],
];

export default function Transparency() {
  const [data, setData] = useState<any>(null);
  useEffect(() => { api("/api/ai-transparency").then(setData).catch(() => setData(null)); }, []);
  const stats = data?.stats;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">How our AI decides</h1>
        <p className="page-sub">CITYPULSE AI transparency &amp; prompt-engineering panel.
          Every AI feature below shows its inputs, its strict output schema, its guardrails
          and its honest fallback — so citizens, officers and evaluators can see exactly
          where the model helps and where a human decides.</p>
      </div>

      <section className="card space-y-2">
        <h2 className="section-title">Model chain (server-side only)</h2>
        <p className="text-sm leading-relaxed">
          {(data?.modelChain || ["gemini-3.5-flash-lite", "gemini-flash-latest", "gemini-2.5-flash"]).join("  →  ")}
          {" "}· 20-second timeout per attempt · temperature 0.2 · API key never leaves the server.
          If the first model is unavailable to the key or fails, the next is tried automatically;
          if all fail, the labelled offline/manual fallback is used.
        </p>
        {stats ? (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2 text-sm">
              <span className="badge bg-pulse-50 font-semibold text-pulse-800 ring-1 ring-pulse-100">AI calls logged: {stats.totalCalls}</span>
              <span className="badge bg-pulse-50 font-semibold text-pulse-800 ring-1 ring-pulse-100">Successful: {stats.okCalls}</span>
              <span className="badge bg-amber-100 font-semibold text-amber-800">Honest fallbacks: {stats.fallbackCalls} ({stats.fallbackRatePct}%)</span>
              {stats.avgLatencyMs !== null &&
                <span className="badge bg-pulse-50 font-semibold text-pulse-800 ring-1 ring-pulse-100">Avg latency: {stats.avgLatencyMs} ms</span>}
            </div>
            <ul className="text-sm text-slate-600">
              {Object.entries(stats.byKind).map(([kind, v]: any) => (
                <li key={kind}><span className="font-mono font-semibold">{kind}</span>: {v.total} call(s),
                  {" "}{v.ok} ok, {v.fallback} fallback</li>))}
            </ul>
            <p className="text-xs text-slate-500">{stats.basis}</p>
          </div>
        ) : (
          <p className="text-sm text-slate-600">{data?.note ||
            "Live AI-call statistics are visible to the city authority after login."}{" "}
            <Link href="/login" className="inline-flex min-h-[44px] items-center font-bold text-pulse-700 hover:underline">Log in as authority</Link></p>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="section-title">The four AI call types</h2>
        <div className="grid gap-3 lg:grid-cols-2">
          {CALLS.map((c) => (
            <article key={c.name} className="card space-y-2">
              <h3 className="text-base font-bold text-pulse-900">{c.name}</h3>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{c.where}</p>
              <p className="text-sm"><b>Input:</b> {c.input}</p>
              <p className="text-sm"><b>Structured output:</b> {c.output}</p>
              <p className="text-sm"><b>Guardrails:</b> {c.guardrails}</p>
              <p className="text-sm text-amber-800"><b>Fallback:</b> {c.fallback}</p>
            </article>))}
        </div>
      </section>

      <section className="card space-y-3">
        <h2 className="section-title">Responsible-AI principles</h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          {PRINCIPLES.map(([title, body]) => (
            <div key={title}>
              <dt className="font-bold text-pulse-800">{title}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-slate-600">{body}</dd>
            </div>))}
        </dl>
        <p className="text-xs text-slate-500">Seeded issues are sample/simulated data and are labelled
          SAMPLE throughout the app. AI severity/confidence are model judgements from a single
          photo and can be wrong — that is why authority verification exists.</p>
      </section>
    </div>
  );
}
