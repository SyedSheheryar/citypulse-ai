import "./globals.css";
import Header from "@/components/Header";
import type { Metadata, Viewport } from "next";
export const metadata: Metadata = {
  metadataBase: new URL("https://citypulse-ai-murex.vercel.app"),
  title: "CITYPULSE AI — Smart City & Infrastructure Management, Sahiwal",
  description: "Citizens report civic faults with a photo; AI classifies severity, an explainable priority engine ranks repairs, and the city authority assigns and resolves them.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16.png", sizes: "16x16", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "CITYPULSE AI — Smart City & Infrastructure Management, Sahiwal",
    description: "Photo report, AI severity, explainable priority, verified repair — a smart-city system for Sahiwal.",
    type: "website",
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "CITYPULSE AI logo" }],
  },
};
export const viewport: Viewport = { themeColor: "#0b2e2b" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-amber2 focus:px-3 focus:py-2 focus:font-bold focus:text-pulse-900">Skip to main content</a>
      <Header />
      <main id="main" className="mx-auto max-w-6xl px-4 py-6 pb-28 sm:py-8 sm:pb-8">{children}</main>
      <footer className="mx-auto max-w-6xl border-t border-pulse-100 px-4 pb-28 pt-5 text-center text-xs leading-relaxed text-slate-500 sm:pb-10">
        <span className="mb-2 flex items-center justify-center gap-2 font-extrabold text-pulse-900">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-mark.svg" alt="" width={26} height={26} className="h-[26px] w-[26px]" />
          CITYPULSE <span className="text-amber-600">AI</span>
        </span>
        CITYPULSE AI — demonstration system built for the DATUM Society GenAI Mastermind
        (Problem Set 01), CUI Sahiwal. Seeded issues are sample/simulated data and are labelled
        SAMPLE. This is not an official municipal portal.
        <span className="mt-2 block">
          <a href="/transparency" className="font-bold text-pulse-700 hover:underline">🤖 How our AI decides — transparency &amp; prompt engineering</a>
        </span>
      </footer>
    </body></html>
  );
}
