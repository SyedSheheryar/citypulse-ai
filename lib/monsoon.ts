import { OPEN_STATUSES, categoryById } from "./constants";
import type { Hotspot } from "./predict";

/** Monsoon / flood-risk mode (Sahiwal-specific, deterministic, no DB writes).
 *
 *  During monsoon rain, drainage faults and water-adjacent road damage become
 *  far more dangerous than their normal priority suggests: a blocked drain
 *  floods a street, garbage chokes the drain further, and a pothole beside a
 *  failed drain fills with water, hides its depth and undermines the road.
 *  This module re-ranks the OPEN queue with transparent added "monsoon risk
 *  points" on top of the original explainable priority score. The original
 *  score/band are always preserved and shown side by side; turning the mode
 *  off restores the exact original order. Pure functions — unit-tested.
 *
 *  Rules (added points, total capped at +25):
 *    drainage/water fault ................ +18 (direct flood risk)
 *    garbage overflow .................... +8  (blocks drains in rain)
 *    pothole in an area that also has an
 *      open drainage fault ............... +10 (pooling / undermining)
 *    pothole elsewhere ................... +5  (water-filled, hidden depth)
 *    broken streetlight .................. +3  (wet electrical fault, dark flooded road)
 *    illegal parking / other ............. +2  (emergency access / general)
 *    severity >= 4 ....................... +4
 *    safety risk >= 4 .................... +3
 *  Resolved/rejected issues get +0 and are never boosted. */

export interface MonsoonIssue {
  id?: string;
  category: string;
  aiCategory?: string | null;
  status: string;
  areaName?: string | null;
  severity?: number | null;
  safetyRisk?: number | null;
  priorityScore: number;
  priorityBand: string;
}

export interface MonsoonResult<T> {
  issue: T;
  originalScore: number;
  originalBand: string;
  monsoonPoints: number;
  monsoonScore: number;   // min(100, original + points)
  monsoonBand: string;
  reasons: string[];
}

export const MONSOON_CAP = 25;
export const MONSOON_EXPLAINER =
  "Monsoon mode adds transparent flood-risk points on top of the normal priority " +
  "score (drainage +18, garbage blocking drains +8, pothole near an open drainage " +
  "fault +10, other pothole +5, streetlight +3, parking/other +2, severity ≥4 +4, " +
  "safety risk ≥4 +3; capped at +25). Original scores are unchanged in the database " +
  "and shown beside the monsoon score; switching the mode off restores the exact " +
  "original queue order. This is a deterministic planning aid for Sahiwal's monsoon " +
  "season, not a weather forecast.";

const bandOf = (score: number) =>
  score >= 75 ? "Critical" : score >= 55 ? "High" : score >= 35 ? "Medium" : "Low";
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Areas that currently have at least one open drainage/water fault. */
export function drainageAreas<T extends MonsoonIssue>(issues: T[]): Set<string> {
  const areas = new Set<string>();
  for (const i of issues) {
    const cat = i.aiCategory || i.category;
    if (cat === "drainage" && OPEN_STATUSES.includes(i.status) && i.areaName)
      areas.add(i.areaName);
  }
  return areas;
}

export function monsoonBoost<T extends MonsoonIssue>(
  issue: T, drainAreas: Set<string>): MonsoonResult<T> {
  const base: MonsoonResult<T> = {
    issue, originalScore: issue.priorityScore, originalBand: issue.priorityBand,
    monsoonPoints: 0, monsoonScore: issue.priorityScore,
    monsoonBand: issue.priorityBand, reasons: [],
  };
  if (!OPEN_STATUSES.includes(issue.status)) return base;
  const cat = issue.aiCategory || issue.category;
  let points = 0;
  const reasons: string[] = [];
  const add = (p: number, reason: string) => { points += p; reasons.push(`+${p} ${reason}`); };
  if (cat === "drainage") add(18, "drainage/water fault — direct flood risk in rain");
  else if (cat === "garbage") add(8, "garbage can block drains during rain");
  else if (cat === "pothole" && issue.areaName && drainAreas.has(issue.areaName))
    add(10, `pothole in ${issue.areaName}, which also has an open drainage fault — water pooling can hide depth and undermine the road`);
  else if (cat === "pothole") add(5, "pothole fills with rainwater — depth hidden from drivers");
  else if (cat === "streetlight") add(3, "wet electrical fault on a dark, flooded road");
  else add(2, "general monsoon access/safety risk");
  if ((issue.severity ?? 0) >= 4) add(4, "severity ≥ 4");
  if ((issue.safetyRisk ?? 0) >= 4) add(3, "safety risk ≥ 4");
  points = Math.min(MONSOON_CAP, points);
  const monsoonScore = round1(Math.min(100, issue.priorityScore + points));
  return { ...base, monsoonPoints: points, monsoonScore,
    monsoonBand: bandOf(monsoonScore), reasons };
}

/** Re-ranked copy of the queue for monsoon mode. Input array is not mutated;
 *  ties keep the original relative order (stable), so toggling off is exact. */
export function rankMonsoon<T extends MonsoonIssue>(issues: T[]): MonsoonResult<T>[] {
  const areas = drainageAreas(issues);
  return issues
    .map((issue, idx) => ({ r: monsoonBoost(issue, areas), idx }))
    .sort((a, b) => b.r.monsoonScore - a.r.monsoonScore ||
      b.r.originalScore - a.r.originalScore || a.idx - b.idx)
    .map((x) => x.r);
}

export interface MonsoonReadiness {
  drainageHotspots: { areaName: string; total: number; open: number;
    forecastNext30: number; recommendation: string }[];
  openDrainage: number;
  openGarbage: number;
  potholesNearDrainage: number;
  openStreetlights: number;
  openParking: number;
  checklist: string[];
  basis: string;
}

/** Pre-monsoon readiness panel data: drainage hotspots ranked + a preventive
 *  checklist generated from exact counts (rule-based, labelled as such). */
export function monsoonReadiness<T extends MonsoonIssue>(
  issues: T[], hotspots: Hotspot[]): MonsoonReadiness {
  const open = issues.filter((i) => OPEN_STATUSES.includes(i.status));
  const cat = (i: T) => i.aiCategory || i.category;
  const areas = drainageAreas(issues);
  const openDrainage = open.filter((i) => cat(i) === "drainage").length;
  const openGarbage = open.filter((i) => cat(i) === "garbage").length;
  const potholesNearDrainage = open.filter((i) =>
    cat(i) === "pothole" && i.areaName && areas.has(i.areaName)).length;
  const openStreetlights = open.filter((i) => cat(i) === "streetlight").length;
  const openParking = open.filter((i) => cat(i) === "parking").length;
  const drainageHotspots = hotspots
    .filter((h) => h.category === "drainage")
    .sort((a, b) => b.forecastNext30 - a.forecastNext30 || b.open - a.open)
    .slice(0, 5)
    .map((h) => ({ areaName: h.areaName, total: h.total, open: h.open,
      forecastNext30: h.forecastNext30, recommendation: h.recommendation }));
  const checklist: string[] = [];
  if (drainageHotspots.length)
    checklist.push(`Desilt and inspect drains first in ${drainageHotspots.map((h) => h.areaName).join(", ")} — the ranked drainage hotspots (${openDrainage} open drainage fault(s) city-wide).`);
  else if (openDrainage)
    checklist.push(`Clear the ${openDrainage} open drainage fault(s) before the next rain spell.`);
  if (openGarbage)
    checklist.push(`Clear ${openGarbage} open garbage-overflow point(s) near drains so rain does not wash waste into the drainage network.`);
  if (potholesNearDrainage)
    checklist.push(`Patch ${potholesNearDrainage} pothole(s) in areas that also have open drainage faults — pooled water hides depth and undermines the road base.`);
  if (openStreetlights)
    checklist.push(`Inspect ${openStreetlights} broken streetlight(s) for wet electrical faults before night rain.`);
  if (openParking)
    checklist.push(`Enforce ${openParking} illegal-parking point(s) so emergency and drainage crews keep access during flooding.`);
  if (!checklist.length)
    checklist.push("No open monsoon-sensitive faults right now — keep routine drain inspection before the next rain spell.");
  return {
    drainageHotspots, openDrainage, openGarbage, potholesNearDrainage,
    openStreetlights, openParking, checklist,
    basis: `Rule-based checklist from ${open.length} open stored issues (seeded sample ` +
      "issues included and labelled SAMPLE). Counts are exact database counts; " +
      "this is a planning aid, not a weather or flood forecast.",
  };
}

export const monsoonCategoryLabel = (id: string) => categoryById(id).en;
