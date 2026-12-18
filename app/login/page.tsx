"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
const DEMO = [
  ["Citizen", "citizen@citypulse.demo"], ["City Authority", "authority@citypulse.demo"],
  ["Field Team", "field@citypulse.demo"],
];
export default function Login() {
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(e?: React.FormEvent, demoEmail?: string) {
    e?.preventDefault(); setBusy(true); setError("");
    try {
      const d = await api("/api/auth/login", { method: "POST",
        body: JSON.stringify({ email: demoEmail || email, password: demoEmail ? "demo1234" : password }) });
      router.push(d.user.role === "authority" ? "/dashboard" : d.user.role === "field" ? "/field" : "/report");
      router.refresh();
    } catch (err: any) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <div className="mx-auto max-w-md space-y-4 pt-2 sm:pt-6">
      <div className="text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.svg" alt="CITYPULSE AI — Smart City Infrastructure" width={252} height={54} className="mx-auto mb-3 h-[54px] w-auto" />
        <h1 className="page-title">Log in</h1>
        <p className="page-sub mx-auto">Citizens can report and track without an account. Authority and field-team members log in here to verify, assign and resolve repairs.</p>
      </div>
      <form onSubmit={submit} className="card space-y-4">
        <div><label className="label" htmlFor="login-email">Email</label>
          <input id="login-email" className="input" type="email" autoComplete="email" placeholder="you@citypulse.demo" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><label className="label" htmlFor="login-password">Password</label>
          <input id="login-password" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {error && <p className="error-box" role="alert">{error}</p>}
        <button className="btn-amber w-full" disabled={busy} aria-busy={busy}>
          {busy && <span className="spinner" aria-hidden />}{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <div className="card space-y-2">
        <h2 className="section-title">Demo accounts</h2>
        <p className="text-sm text-slate-500">For evaluation only. Password for all: <span className="font-mono font-bold">demo1234</span></p>
        {DEMO.map(([label, em]) => (
          <button key={em} onClick={() => submit(undefined, em)} disabled={busy} aria-label={`Log in as demo ${label}, ${em}`}
            className="btn-ghost w-full justify-between !text-slate-700"><span>{label}</span><span className="font-mono text-xs">{em}</span></button>))}
      </div>
    </div>
  );
}
