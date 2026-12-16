"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, fetchMe, Me } from "@/lib/client";
const LINKS = [
  { href: "/", label: "City Overview" }, { href: "/report", label: "Report Issue" },
  { href: "/track", label: "Track" }, { href: "/dashboard", label: "Authority" },
  { href: "/field", label: "Field Team" }, { href: "/insights", label: "Insights" },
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
        <Link href="/" className="flex items-center gap-2 font-extrabold text-lg tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-pulse-500 text-xl">🏙️</span>
          CITYPULSE <span className="text-amber2">AI</span>
        </Link>
        <span className="hidden text-xs text-pulse-200 md:inline">Smart City &amp; Infrastructure Management · Sahiwal</span>
        <nav className="order-3 flex w-full flex-wrap gap-1 text-sm sm:order-none sm:ml-auto sm:w-auto">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href}
              className={"rounded-lg px-2.5 py-1.5 " + (path === l.href ? "bg-pulse-600 font-bold" : "hover:bg-pulse-800")}>
              {l.label}</Link>))}
        </nav>
        {me ? (
          <div className="ml-auto flex items-center gap-2 text-sm sm:ml-0">
            <span className="rounded-full bg-pulse-700 px-2.5 py-1 text-xs font-semibold capitalize">{me.role}: {me.name}</span>
            <button onClick={logout} className="rounded-lg bg-white/10 px-2.5 py-1.5 hover:bg-white/20">Log out</button>
          </div>
        ) : (
          <Link href="/login" className="ml-auto rounded-lg bg-amber2 px-3 py-1.5 text-sm font-bold text-pulse-900 sm:ml-0">Log in</Link>
        )}
      </div>
    </header>
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-pulse-100 bg-white/95 backdrop-blur sm:hidden">
      {bottomLinks.map((l) => (
        <Link key={l.href + l.label} href={l.href}
          className={"flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold " +
            (path === l.href ? "text-pulse-700" : "text-slate-500")}>
          <span className="text-lg leading-none">{l.icon}</span>{l.label}
        </Link>))}
    </nav>
  </>);
}
