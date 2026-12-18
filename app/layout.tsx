import "./globals.css";
import Header from "@/components/Header";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = {
  metadataBase: new URL("https://citypulse-ai-murex.vercel.app"),
  title: "CITYPULSE AI — Smart City & Infrastructure Management, Sahiwal",
  description: "Citizens report civic faults with a photo; AI classifies severity, an explainable priority engine ranks repairs, and the city authority assigns and resolves them.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "CITYPULSE AI — Smart City & Infrastructure Management, Sahiwal",
    description: "Photo report, AI severity, explainable priority, verified repair — a smart-city system for Sahiwal.",
    type: "website",
  },
};
export const viewport: Viewport = { themeColor: "#0b2e2b" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-amber2 focus:px-3 focus:py-2 focus:font-bold focus:text-pulse-900">Skip to main content</a>
      <Header />
      <main id="main" className="mx-auto max-w-6xl px-4 py-6 pb-32 sm:px-6 sm:py-8 md:pb-10">{children}</main>
      <footer className="mx-auto max-w-6xl border-t border-line px-4 pb-32 pt-6 text-center text-[13px] leading-relaxed text-slate-500 sm:px-6 md:pb-10">
        <span className="mb-2 flex items-center justify-center gap-2 font-extrabold text-pulse-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={26} height={26} className="h-[26px] w-[26px]" />
          CITYPULSE <span className="text-amber-600">AI</span>
        </span>
        CITYPULSE AI — demonstration system built for the DATUM Society GenAI Mastermind
        (Problem Set 01), CUI Sahiwal. Seeded issues are sample/simulated data and are labelled
        SAMPLE. This is not an official municipal portal.
        <nav aria-label="Footer" className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 font-semibold">
          <a href="/field" className="inline-flex min-h-[44px] items-center text-pulse-700 hover:underline">Field Team</a>
          <a href="/transparency" className="inline-flex min-h-[44px] items-center text-pulse-700 hover:underline">How our AI decides — transparency &amp; prompt engineering</a>
          <a href="/insights" className="inline-flex min-h-[44px] items-center text-pulse-700 hover:underline">Predictive insights</a>
        </nav>
      </footer>
    </body></html>
  );
}
