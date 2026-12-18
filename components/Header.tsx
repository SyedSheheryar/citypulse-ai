"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, fetchMe, Me } from "@/lib/client";
const LINKS = [
  { href: "/", label: "City Overview" }, { href: "/report", label: "Report Issue" },
  { href: "/track", label: "Track" }, { href: "/dashboard", label: "Authority" },
  { href: "/field", label: "Field Team" }, { href: "/insights", label: "Insights" },
  { href: "/transparency", label: "AI Transparency" },
];
export default function Header() {
  const [me, setMe] = useState<Me | null>(null);
  const path = usePathname(); const router = useRouter();
  useEffect(() => { fetchMe().then(setMe); }, [path]);
  async function logout() { await api("/api/auth/logout", { method: "POST" }); setMe(null); router.push("/"); router.refresh(); }
  const bottomLinks = [
    { href: "/", label: "Home", icon: "🏠" }, { href: "/report", label: "Report", icon: "📸" },
    { href: "/track", label: "Track", icon: "🔎" },
    me ? { href: me.role === "field" ? "/field" : me.role === "authority" ? "/dashboard" : "/insights",
           label: me.role === "citizen" ? "Insights" : "My work", icon: "🧭" }
       : { href: "/login", label: "Log in", icon: "👤" },
  ];
  return (<>
    <header className="sticky top-0 z-40 bg-pulse-900 text-white shadow">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" aria-label="CITYPULSE AI — home" className="flex shrink-0 items-center gap-2 font-extrabold text-lg tracking-tight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={38} height={38} className="h-[38px] w-[38px] shrink-0" />
          CITYPULSE <span className="text-amber2">AI</span>
        </Link>
        <span className="hidden text-xs text-pulse-200 md:inline">Smart City &amp; Infrastructure Management · Sahiwal</span>
        <nav aria-label="Primary" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto whitespace-nowrap px-1 pb-1 text-sm [scrollbar-width:none] sm:order-none sm:mx-0 sm:ml-auto sm:w-auto sm:flex-wrap sm:overflow-visible sm:pb-0">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}
              className={"rounded-lg px-2.5 py-2 transition " + (path === l.href ? "bg-pulse-600 font-bold text-white shadow-inner" : "text-pulse-100 hover:bg-pulse-800 hover:text-white")}>
              {l.label}</Link>))}
        </nav>
        {me ? (
          <div className="ml-auto flex items-center gap-2 text-sm sm:ml-0">
            <span title={`${me.role}: ${me.name}`} className="max-w-[9rem] truncate rounded-full bg-pulse-700 px-2.5 py-1 text-xs font-semibold capitalize sm:max-w-none">{me.role}: {me.name}</span>
            <button onClick={logout} className="min-h-[36px] rounded-lg bg-white/10 px-2.5 py-1.5 transition hover:bg-white/20">Log out</button>
          </div>
        ) : (
          <Link href="/login" aria-current={path === "/login" ? "page" : undefined} className="ml-auto inline-flex min-h-[36px] items-center rounded-lg bg-amber2 px-3 py-1.5 text-sm font-bold text-pulse-900 transition hover:bg-amber-400 sm:ml-0">Log in</Link>
        )}
      </div>
    </header>
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-pulse-100 bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_10px_rgba(11,46,43,0.08)] backdrop-blur sm:hidden">
      {bottomLinks.map((l) => (
        <Link key={l.href + l.label} href={l.href} aria-current={path === l.href ? "page" : undefined}
          className={"relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition " +
            (path === l.href ? "text-pulse-700" : "text-slate-500 hover:text-pulse-700")}>
          {path === l.href && <span aria-hidden className="absolute inset-x-6 top-0 h-1 rounded-b-full bg-amber2" />}
          <span aria-hidden className="text-lg leading-none">{l.icon}</span>{l.label}
        </Link>))}
    </nav>
  </>);
}
