import "./globals.css";
import Header from "@/components/Header";
import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "CITYPULSE AI — Smart City & Infrastructure Management, Sahiwal",
  description: "Citizens report civic faults with a photo; AI classifies severity, an explainable priority engine ranks repairs, and the city authority assigns and resolves them.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      <Header />
      <main className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:pb-6">{children}</main>
      <footer className="mx-auto max-w-6xl px-4 pb-24 pt-4 sm:pb-10 text-center text-xs text-slate-500">
        CITYPULSE AI — demonstration system built for the DATUM Society GenAI Mastermind
        (Problem Set 01), CUI Sahiwal. Seeded issues are sample/simulated data and are labelled
        SAMPLE. This is not an official municipal portal.
      </footer>
    </body></html>
  );
}
