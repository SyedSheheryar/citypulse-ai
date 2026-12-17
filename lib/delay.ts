import { computePriority } from "./priority";
import { SLA_DAYS } from "./sla";
import { categoryById, fmtPKR } from "./constants";

/** "What if we delay?" decision explainer — deterministic simulation.
 *
 *  Every number is computed here from the stored issue and the SAME explainable
 *  priority formula used by the queue (lib/priority.ts). Gemini, when available,
 *  only rephrases this computed JSON into English/Urdu; the offline fallback
 *  below is a labelled rule-based template using the same numbers.
 *
 *  Stated assumptions (shown in the UI, never presented as certainty):
 *  - Report growth: while a fault stays open, merged citizen reports keep
 *    arriving at an assumed rate by current band — Critical/High: +1 report
 *    per 14 days; Medium/Low: +1 report per 30 days (fractional expectation,
 *    rounded for display; priority uses the rounded count).
 *  - Cost escalation: repair cost range grows linearly at an assumed
 *    deterioration rate per 30 days by category (drainage 25%, pothole 20%,
 *    garbage 10%, other 10%, streetlight 8%, parking 5%), pro-rated by delay,
 *    rounded to the nearest Rs. 500. Estimates, not quotations.
 *  - Severity/safety/location are held constant; only age + report count move
 *    the projected priority score. Real deterioration could be faster. */

export interface DelayIssue {
  title: string; trackingCode: string; status: string;
  category: string; aiCategory?: string | null;
  severity?: number | null; safetyRisk?: number | null;
  areaImportance?: number | null; areaName?: string | null;
  reportCount: number; priorityScore: number; priorityBand: string;
  estimatedCostMin?: number | null; estimatedCostMax?: number | null;
  createdAt: Date | string;
}

export interface DelayHorizon {
  delayDays: number;
  projectedScore: number;
  projectedBand: string;
  scoreDelta: number;
  projectedReports: number;
  ageDays: number;
  slaLimitDays: number;
  slaBreachDate: string;      // ISO date the SLA target is/was breached
  overdueDays: number;        // days past SLA at this horizon (0 = within)
  costMin: number | null;
  costMax: number | null;
  costIncreasePct: number;
}

export interface DelaySimulation {
  trackingCode: string;
  title: string;
  category: string;
  areaName: string | null;
  currentScore: number;
  currentBand: string;
  currentReports: number;
  ageDays: number;
  horizons: DelayHorizon[];
  assumptions: string[];
  basis: string;
}

export const DELAY_HORIZONS = [7, 14, 30] as const;
const DETERIORATION_PER_30D: Record<string, number> = {
  drainage: 0.25, pothole: 0.20, garbage: 0.10, other: 0.10,
  streetlight: 0.08, parking: 0.05,
};
const bandOf = (s: number) => s >= 75 ? "Critical" : s >= 55 ? "High" : s >= 35 ? "Medium" : "Low";
const round1 = (n: number) => Math.round(n * 10) / 10;
const round500 = (n: number) => Math.round(n / 500) * 500;

export function simulateDelay(issue: DelayIssue, now: Date = new Date()): DelaySimulation {
  const catId = issue.aiCategory || issue.category;
  const cat = categoryById(catId);
  const created = issue.createdAt instanceof Date ? issue.createdAt : new Date(issue.createdAt);
  const ageDays = Math.max(0, Math.floor((now.getTime() - created.getTime()) / 864e5));
  const slaLimitDays = SLA_DAYS[issue.priorityBand] ?? 20;
  const breach = new Date(created.getTime() + slaLimitDays * 864e5);
  const reportsPerDay = ["Critical", "High"].includes(issue.priorityBand) ? 1 / 14 : 1 / 30;
  const deterioration = DETERIORATION_PER_30D[catId] ?? 0.10;
  const costMin0 = issue.estimatedCostMin ?? cat.costMin;
  const costMax0 = issue.estimatedCostMax ?? cat.costMax;

  const horizons = DELAY_HORIZONS.map((delayDays) => {
    const projectedReports = issue.reportCount + Math.round(delayDays * reportsPerDay);
    const p = computePriority({
      severity: issue.severity ?? cat.baseSeverity,
      safetyRisk: issue.safetyRisk ?? cat.baseSafety,
      importance: issue.areaImportance ?? 0.5,
      reportCount: projectedReports,
      ageDays: ageDays + delayDays,
    });
    const pct = deterioration * (delayDays / 30);
    return {
      delayDays,
      projectedScore: p.score,
      projectedBand: p.band,
      scoreDelta: round1(p.score - issue.priorityScore),
      projectedReports,
      ageDays: ageDays + delayDays,
      slaLimitDays,
      slaBreachDate: breach.toISOString().slice(0, 10),
      overdueDays: Math.max(0, ageDays + delayDays - slaLimitDays),
      costMin: round500(costMin0 * (1 + pct)),
      costMax: round500(costMax0 * (1 + pct)),
      costIncreasePct: Math.round(pct * 100),
    };
  });

  return {
    trackingCode: issue.trackingCode,
    title: issue.title,
    category: cat.en,
    areaName: issue.areaName ?? null,
    currentScore: issue.priorityScore,
    currentBand: issue.priorityBand,
    currentReports: issue.reportCount,
    ageDays,
    horizons,
    assumptions: [
      `Report growth: +1 merged citizen report per ${reportsPerDay === 1 / 14 ? 14 : 30} days while open (${issue.priorityBand} band assumption).`,
      `Cost escalation: ${cat.en} repair range grows ${Math.round(deterioration * 100)}% per 30 days of delay, pro-rated and rounded to Rs. 500. Rough estimate, not a quotation.`,
      "Severity, safety risk and location importance are held constant; projected priority moves only with age + report count, using the same explainable formula as the queue.",
      `SLA target for ${issue.priorityBand} is ${slaLimitDays} days from report date.`,
      "This is a transparent planning simulation, not a certainty — real deterioration, weather and citizen reporting may differ.",
    ],
    basis: `Computed deterministically from stored issue ${issue.trackingCode} ` +
      `(score ${issue.priorityScore}, ${issue.reportCount} report(s), ${ageDays} day(s) old).`,
  };
}

export function offlineDelayExplanation(sim: DelaySimulation): { english: string; urdu: string } {
  const h30 = sim.horizons[sim.horizons.length - 1];
  const cost = h30.costMin !== null && h30.costMax !== null
    ? `${fmtPKR(h30.costMin)} – ${fmtPKR(h30.costMax)}` : "not estimated";
  const english =
    `If ${sim.trackingCode} (${sim.category}${sim.areaName ? `, ${sim.areaName}` : ""}) waits another ` +
    `30 days, its priority is projected to move from ${sim.currentScore} (${sim.currentBand}) to ` +
    `${h30.projectedScore} (${h30.projectedBand}), with about ${h30.projectedReports} citizen ` +
    `report(s) and ${h30.overdueDays} day(s) past its ${h30.slaLimitDays}-day SLA target ` +
    `(breach date ${h30.slaBreachDate}). The repair estimate grows about ${h30.costIncreasePct}% ` +
    `to ${cost}. These are stated-assumption projections, not certainties — see the assumption ` +
    `list. (Offline rule-based explanation from computed numbers — Gemini was unavailable, ` +
    `so no AI text is claimed.)`;
  const urdu =
    `اگر ${sim.trackingCode} (${sim.category}${sim.areaName ? `، ${sim.areaName}` : ""}) مزید 30 دن ` +
    `منتظر رہا تو اس کی ترجیح ${sim.currentScore} (${sim.currentBand}) سے بڑھ کر تقریباً ` +
    `${h30.projectedScore} (${h30.projectedBand}) ہونے کا امکان ہے، تقریباً ${h30.projectedReports} ` +
    `شہری رپورٹوں کے ساتھ، اور یہ اپنے ${h30.slaLimitDays} دن کے SLA ہدف سے ${h30.overdueDays} دن ` +
    `آگے ہوگا (خلاف ورزی کی تاریخ ${h30.slaBreachDate})۔ مرمت کا تخمینہ تقریباً ` +
    `${h30.costIncreasePct}% بڑھ کر ${cost} ہو سکتا ہے۔ یہ واضح مفروضوں پر مبنی تخمینے ہیں، ` +
    `یقینی پیش گوئی نہیں۔ (یہ آف لائن اصولوں پر مبنی وضاحت ہے؛ Gemini دستیاب نہیں تھا، اس لیے ` +
    `کوئی AI متن دعویٰ نہیں کیا گیا۔)`;
  return { english, urdu };
}
