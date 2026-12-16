"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api, fetchMe, Me } from "@/lib/client";
import MapView from "@/components/MapView";
import { IssueCard, CardSkeletons } from "@/components/IssueBits";

export default function Field() {
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [mine, setMine] = useState<any[]>([]);
  const [unassigned, setUnassigned] = useState<any[]>([]);
  useEffect(() => { fetchMe().then(async (u) => { setMe(u);
    if (u?.role === "field") {
      const d = await api(`/api/issues?assignedToId=${u.id}`); setMine(d.issues);
      const all = await api("/api/issues?open=1");
      setUnassigned(all.issues.filter((i: any) =>
        ["assigned","in_progress"].includes(i.status) && !i.assignedToId));
    } }); }, []);
  if (me === undefined) return <div className="space-y-4"><div className="h-8 w-64 animate-pulse rounded-xl bg-pulse-100" /><CardSkeletons /></div>;
  if (!me || me.role !== "field") return (
    <div className="card mx-auto max-w-lg space-y-3 text-center">
      <h1 className="text-xl font-extrabold">Field Team Tasks</h1>
      <p className="text-slate-600">Log in with a field-team demo account to see assigned repair tasks, update status and upload resolution photos.</p>
      <Link href="/login" className="btn">Log in as field team</Link>
    </div>);
  const active = mine.filter((i) => ["assigned","in_progress"].includes(i.status));
  const done = mine.filter((i) => i.status === "resolved");
  const pins = [...active, ...unassigned].map((i) => ({ id: i.id, lat: i.lat, lng: i.lng,
    title: i.title, category: i.aiCategory || i.category, band: i.priorityBand,
    weight: i.priorityScore, href: `/issues/${i.id}`, sub: `${i.areaName} · ${i.priorityBand} ${i.priorityScore}` }));
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Field Team Tasks — {me.name}</h1>
      <MapView pins={pins} height={320} heatToggle />
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">My active tasks ({active.length})</h2>
        <div className="grid gap-3 sm:grid-cols-2">{active.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
        {!active.length && <p className="text-slate-500">No active tasks assigned to you right now.</p>}
      </section>
      {unassigned.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">Assigned to a department, awaiting a team member ({unassigned.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2">{unassigned.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
        </section>)}
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">Resolved by me ({done.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2">{done.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
        </section>)}
      <p className="text-sm text-slate-500">Open a task to start work, then mark it resolved with a resolution photo — AI compares it with the original evidence photo and records a verification verdict for the authority. The citizen sees every update on the tracking timeline.</p>
    </div>
  );
}
