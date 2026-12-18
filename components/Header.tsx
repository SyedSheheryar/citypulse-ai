"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, fetchMe, Me } from "@/lib/client";
/* Five primary links; Field Team and AI Transparency stay reachable from
   the footer, the role chip / mobile "My work", and in-page links. */
const LINKS = [
  { href: "/", label: "Overview" }, { href: "/report", label: "Report" },
  { href: "/track", label: "Track" }, { href: "/dashboard", label: "Authority" },
  { href: "/insights", label: "Insights" },
];
export default function Header() {
  const [me, setMe] = useState<Me | null>(null);
  const path = usePathname(); const router = useRouter();
  useEffect(() => { fetchMe().then(setMe); }, [path]);
  async function logout() { await api("/api/auth/logout", { method: "POST" }); setMe(null); router.push("/"); router.refresh(); }
  const work = me
    ? { href: me.role === "field" ? "/field" : me.role === "authority" ? "/dashboard" : "/insights",
        label: me.role === "citizen" ? "Insights" : "My work", icon: "◈" }
    : { href: "/insights", label: "Insights", icon: "◈" };
  const bottomLinks = [
    { href: "/", label: "Home", icon: "⌂" },
    { href: "/track", label: "Track", icon: "◎" },
    { href: "/report", label: "Report", icon: "+" },
    work,
    me ? { href: "/insights", label: "Insights", icon: "▦" }
       : { href: "/login", label: "Log in", icon: "○" },
  ];
  return (<>
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-x-2 px-4 py-2.5 sm:gap-x-5 sm:px-6">
        <Link href="/" aria-label="CITYPULSE AI — home" className="flex shrink-0 items-center gap-2.5 text-[17px] font-extrabold tracking-tight text-pulse-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={36} height={36} className="h-9 w-9 shrink-0" />
          <span>CITYPULSE <span className="text-amber-600">AI</span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Sahiwal · Smart City</span>
          </span>
        </Link>
        <nav aria-label="Primary" className="ml-auto hidden items-center gap-1 text-[15px] md:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}
              className={"relative inline-flex min-h-[44px] items-center rounded-xl px-3 py-2 transition " +
                (path === l.href ? "font-bold text-pulse-900" : "font-medium text-slate-600 hover:bg-pulse-50 hover:text-pulse-900")}>
              {l.label}
              {path === l.href && <span aria-hidden className="absolute inset-x-3 bottom-1 h-[3px] rounded-full bg-amber2" />}
            </Link>))}
        </nav>
        {me ? (
          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:ml-2">
            <Link href={work.href} title={`${me.role}: ${me.name} — open my work`}
              className="inline-flex min-h-[44px] max-w-[7rem] items-center gap-1.5 truncate rounded-full bg-pulse-50 px-2.5 py-1.5 text-[13px] font-semibold capitalize text-pulse-800 ring-1 ring-pulse-100 transition hover:bg-pulse-100 min-[480px]:max-w-[10rem] sm:max-w-none sm:px-3">
              <span aria-hidden className="h-2 w-2 shrink-0 rounded-full bg-pulse-600" />
              <span className="truncate">{me.role}: {me.name}</span>
            </Link>
            <button onClick={logout} className="inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap rounded-xl px-1.5 py-1.5 text-[13px] font-semibold text-slate-600 transition hover:bg-pulse-50 hover:text-pulse-900 sm:px-2.5 sm:text-sm">Log out</button>
          </div>
        ) : (
          <Link href="/login" aria-current={path === "/login" ? "page" : undefined}
            className="btn-ghost ml-auto !min-h-[44px] px-4 md:ml-2">Log in</Link>
        )}
      </div>
    </header>
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(11,46,43,0.08)] backdrop-blur md:hidden">
      {bottomLinks.map((l) => l.href === "/report" ? (
        <Link key="report" href="/report" aria-current={path === "/report" ? "page" : undefined}
          aria-label="Report an issue"
          className="relative flex min-h-[56px] flex-col items-center justify-end gap-0.5 pb-1.5 text-[11px] font-bold text-pulse-900">
          <span aria-hidden className="absolute -top-5 grid h-14 w-14 place-items-center rounded-full bg-amber2 text-[28px] font-extrabold leading-none text-pulse-900 shadow-[0_8px_20px_-6px_rgba(245,158,11,.9)] ring-4 ring-cream">+</span>
          <span className="mt-7">Report</span>
        </Link>
      ) : (
        <Link key={l.href + l.label} href={l.href} aria-current={path === l.href ? "page" : undefined}
          className={"relative flex min-h-[56px] flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] font-semibold transition " +
            (path === l.href ? "text-pulse-800" : "text-slate-500 hover:text-pulse-800")}>
          <span aria-hidden className="text-lg leading-none">{l.icon}</span>{l.label}
          {path === l.href && <span aria-hidden className="absolute bottom-1 h-1 w-1 rounded-full bg-amber2" />}
        </Link>))}
    </nav>
  </>);
}
