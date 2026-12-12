import { categoryById, OPEN_STATUSES } from "./constants";

export interface PredictIssue {
  category: string; status: string; areaName: string;
  lat: number; lng: number; createdAt: Date; resolvedAt: Date | null;
  estimatedCostMin: number | null; estimatedCostMax: number | null;
}
export interface Hotspot {
  areaName: string; category: string; total: number; open: number;
  last30: number; prev30: number; forecastNext30: number;
  avgResolutionDays: number | null; lat: number; lng: number;
  recommendation: string; estCostMin: number; estCostMax: number;
}
const RECOMMENDATIONS: Record<string, string> = {
  pothole: "Resurface / patch this stretch before monsoon; inspect drainage so water does not undermine the repair.",
  garbage: "Add a second daily collection round and place a covered container at this point.",
  streetlight: "Replace fittings in bulk on this road and check the feeder cable for repeated faults.",
  drainage: "Desilt the drain and inspect for illegal connections before the next rain spell.",
  parking: "Mark legal parking bays and schedule enforcement at peak hours.",
  other: "Schedule a preventive inspection of public assets in this area.",
};
/** Transparent recurrence forecast.
 *  Method: for each area+category, forecastNext30 = 0.6*last30 + 0.4*prev30
 *  (exponentially-weighted recent rate). Assumptions are surfaced in the UI. */
export function computeHotspots(issues: PredictIssue[], now = new Date()): Hotspot[] {
  const day = 864e5;
  const groups = new Map<string, PredictIssue[]>();
  for (const i of issues) {
    const k = i.areaName + "|" + i.category;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(i);
  }
  const hotspots: Hotspot[] = [];
  for (const [key, list] of groups) {
    const [areaName, category] = key.split("|");
    const age = (d: Date) => (now.getTime() - d.getTime()) / day;
    const last30 = list.filter((i) => age(i.createdAt) <= 30).length;
    const prev30 = list.filter((i) => age(i.createdAt) > 30 && age(i.createdAt) <= 60).length;
    const resolved = list.filter((i) => i.resolvedAt);
    const avgResolutionDays = resolved.length
      ? Math.round((resolved.reduce((s, i) =>
          s + (i.resolvedAt!.getTime() - i.createdAt.getTime()) / day, 0) / resolved.length) * 10) / 10
      : null;
    const cat = categoryById(category);
    const open = list.filter((i) => OPEN_STATUSES.includes(i.status)).length;
    hotspots.push({
      areaName, category, total: list.length, open, last30, prev30,
      forecastNext30: Math.round((0.6 * last30 + 0.4 * prev30) * 10) / 10,
      avgResolutionDays,
      lat: list.reduce((s, i) => s + i.lat, 0) / list.length,
      lng: list.reduce((s, i) => s + i.lng, 0) / list.length,
      recommendation: RECOMMENDATIONS[category] || RECOMMENDATIONS.other,
      estCostMin: open * cat.costMin, estCostMax: open * cat.costMax,
    });
  }
  return hotspots.sort((a, b) =>
    b.forecastNext30 - a.forecastNext30 || b.open - a.open || b.total - a.total);
}
export function offlineSummary(hotspots: Hotspot[], openCount: number, criticalCount: number): string {
  if (!hotspots.length) return "No issue data yet. As citizens report faults, hotspots and forecasts will appear here.";
  const top = hotspots.slice(0, 3).map((h) =>
    `${categoryById(h.category).en} in ${h.areaName} (${h.total} reports, ~${h.forecastNext30} expected in next 30 days)`).join("; ");
  return `There are ${openCount} open issues, ${criticalCount} of them Critical priority. ` +
    `Top recurrence hotspots: ${top}. Recommended first actions: ${hotspots[0].recommendation} ` +
    `Budget should be prioritised to Critical/High issues in the top hotspot areas first. ` +
    `(Offline rule-based summary from stored statistics — enable Gemini for an AI-written summary.)`;
}
