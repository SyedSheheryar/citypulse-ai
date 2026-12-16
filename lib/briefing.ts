import { OPEN_STATUSES, categoryById } from "./constants";
import { slaInfo } from "./sla";
import type { Hotspot } from "./predict";

/** Authority daily briefing: every number is computed here from the database
 *  first; Gemini (when available) only rephrases this exact JSON, and the
 *  offline fallback below is a labelled rule-based template using the same
 *  numbers. Nothing is invented. */
export interface BriefingIssue {
  title: string; trackingCode: string; status: string; priorityBand: string;
  priorityScore: number; category: string; aiCategory: string | null;
  areaName: string; createdAt: Date; reportCount: number;
}
export interface BriefingStats {
  generatedAt: string;
  open: number; critical: number; high: number;
  overdueTotal: number;
  overdueByBand: Record<string, number>;
  topHotspot: { areaName: string; category: string; total: number;
    forecastNext30: number } | null;
  topActions: { trackingCode: string; title: string; areaName: string;
    category: string; band: string; score: number; ageDays: number;
    overdueDays: number; reports: number }[];
  basis: string;
}
export function computeBriefingStats(issues: BriefingIssue[],
  hotspots: Hotspot[], now: Date = new Date()): BriefingStats {
  const open = issues.filter((i) => OPEN_STATUSES.includes(i.status));
  const overdueByBand: Record<string, number> = {};
  let overdueTotal = 0;
  for (const i of open) {
    const s = slaInfo(i.priorityBand, i.createdAt, i.status, now);
    if (s.overdue) { overdueTotal++; overdueByBand[i.priorityBand] = (overdueByBand[i.priorityBand] || 0) + 1; }
  }
  const topActions = [...open]
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, 3)
    .map((i) => {
      const s = slaInfo(i.priorityBand, i.createdAt, i.status, now);
      return { trackingCode: i.trackingCode, title: i.title, areaName: i.areaName,
        category: categoryById(i.aiCategory || i.category).en, band: i.priorityBand,
        score: i.priorityScore, ageDays: s.ageDays, overdueDays: s.overdueDays,
        reports: i.reportCount };
    });
  const h = hotspots[0];
  return {
    generatedAt: now.toISOString(),
    open: open.length,
    critical: open.filter((i) => i.priorityBand === "Critical").length,
    high: open.filter((i) => i.priorityBand === "High").length,
    overdueTotal, overdueByBand,
    topHotspot: h ? { areaName: h.areaName, category: categoryById(h.category).en,
      total: h.total, forecastNext30: h.forecastNext30 } : null,
    topActions,
    basis: `Computed from ${issues.length} stored issues (${open.length} open) at generation time; ` +
      "seeded sample issues are included and labelled SAMPLE in the queue.",
  };
}

export function offlineBriefing(s: BriefingStats): { english: string; urdu: string } {
  const actionsEn = s.topActions.length
    ? s.topActions.map((a, idx) =>
        `${idx + 1}. ${a.title} (${a.trackingCode}, ${a.areaName}) — ${a.band} priority ${a.score}, ` +
        `${a.ageDays} day(s) old${a.overdueDays ? `, ${a.overdueDays} day(s) overdue` : ""}, ${a.reports} citizen report(s).`).join(" ")
    : "No open issues need action.";
  const hotspotEn = s.topHotspot
    ? `Top recurrence hotspot: ${s.topHotspot.category} in ${s.topHotspot.areaName} ` +
      `(${s.topHotspot.total} reports, about ${s.topHotspot.forecastNext30} expected in the next 30 days).`
    : "No recurrence hotspot yet.";
  const english =
    `Today's briefing: ${s.open} open issues, ${s.critical} Critical and ${s.high} High priority. ` +
    `${s.overdueTotal} issue(s) are past their SLA target. ${hotspotEn} ` +
    `Recommended first actions: ${actionsEn} ` +
    `(Offline rule-based briefing from stored statistics — Gemini was unavailable, so no AI text is claimed.)`;
  const actionsUr = s.topActions.length
    ? s.topActions.map((a, idx) =>
        `${idx + 1}. ${a.title} (${a.trackingCode}، ${a.areaName}) — ترجیح ${a.band} ${a.score}، ` +
        `${a.ageDays} دن پرانا${a.overdueDays ? `، ${a.overdueDays} دن تاخیر` : ""}، ${a.reports} شہری رپورٹ۔`).join(" ")
    : "کوئی کھلا مسئلہ کارروائی کا منتظر نہیں۔";
  const hotspotUr = s.topHotspot
    ? `سب سے بڑا بار بار آنے والا مسئلہ: ${s.topHotspot.areaName} میں ${s.topHotspot.category} ` +
      `(${s.topHotspot.total} رپورٹیں، اگلے 30 دنوں میں تقریباً ${s.topHotspot.forecastNext30} متوقع)۔`
    : "ابھی کوئی بار بار آنے والا مسئلہ نہیں۔";
  const urdu =
    `آج کی بریفنگ: ${s.open} کھلے مسائل، ${s.critical} انتہائی اہم (Critical) اور ${s.high} زیادہ ترجیح (High)۔ ` +
    `${s.overdueTotal} مسئلہ/مسائل مقررہ وقت (SLA) سے گزر چکے ہیں۔ ${hotspotUr} ` +
    `پہلی تجویز کردہ کارروائیاں: ${actionsUr} ` +
    `(یہ آف لائن اصولوں پر مبنی بریفنگ ہے؛ Gemini دستیاب نہیں تھا، اس لیے کوئی AI متن دعویٰ نہیں کیا گیا۔)`;
  return { english, urdu };
}
