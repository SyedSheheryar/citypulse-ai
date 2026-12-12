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
    <div className="mx-auto max-w-md space-y-4">
      <h1 className="text-2xl font-extrabold">Log in</h1>
      <form onSubmit={submit} className="card space-y-3">
        <div><label className="label">Email</label>
          <input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><label className="label">Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <div className="card space-y-2">
        <h2 className="font-bold">Demo accounts</h2>
        <p className="text-sm text-slate-500">For evaluation only. Password for all: <span className="font-mono font-bold">demo1234</span></p>
        {DEMO.map(([label, em]) => (
          <button key={em} onClick={() => submit(undefined, em)} disabled={busy}
            className="btn-ghost w-full justify-between"><span>{label}</span><span className="font-mono text-xs">{em}</span></button>))}
      </div>
    </div>
  );
}
