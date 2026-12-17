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
      <div>
        <h1 className="page-title">Field Team Tasks</h1>
        <p className="page-sub">Signed in as <b>{me.name}</b>. Start an assigned repair, then mark it resolved with an after photo for AI verification.</p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
          <span className="badge bg-pulse-100 text-pulse-800">{active.length} active</span>
          <span className="badge bg-amber-100 text-amber-800">{unassigned.length} awaiting a team member</span>
          <span className="badge bg-green-100 text-green-800">{done.length} resolved by me</span>
        </div>
      </div>
      <MapView pins={pins} height={320} heatToggle />
      <section className="space-y-3">
        <h2 className="section-title">My active tasks <span className="text-pulse-600">({active.length})</span></h2>
        <div className="grid gap-3 sm:grid-cols-2">{active.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
        {!active.length && (
          <div className="empty-state">
            <p className="font-semibold text-slate-700">No active tasks assigned to you right now 🎉</p>
            <p className="mt-1 text-sm">New assignments from the authority will appear here and on the map above.</p>
          </div>)}
      </section>
      {unassigned.length > 0 && (
        <section className="space-y-3">
          <h2 className="section-title">Awaiting a team member <span className="text-pulse-600">({unassigned.length})</span></h2>
          <p className="helper">Assigned to a department, not yet to a person. Open one to see its location and priority.</p>
          <div className="grid gap-3 sm:grid-cols-2">{unassigned.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
        </section>)}
      {done.length > 0 && (
        <section className="space-y-3">
          <h2 className="section-title">Resolved by me <span className="text-pulse-600">({done.length})</span></h2>
          <div className="grid gap-3 sm:grid-cols-2">{done.map((i) => <IssueCard key={i.id} issue={i} />)}</div>
        </section>)}
      <p className="text-sm text-slate-500">Open a task to start work, then mark it resolved with a resolution photo — AI compares it with the original evidence photo and records a verification verdict for the authority. The citizen sees every update on the tracking timeline.</p>
    </div>
  );
}
