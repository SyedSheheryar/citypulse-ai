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
  return (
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
  );
}
