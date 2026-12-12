export interface PriorityInput {
  severity: number;      // 1..5
  safetyRisk: number;    // 1..5
  importance: number;    // 0..1 area weight
  reportCount: number;   // merged citizen reports
  ageDays: number;       // days unresolved
}
export interface PriorityResult {
  score: number; band: string;
  breakdown: { severity: number; safety: number; location: number; reports: number; age: number };
}
/** Explainable priority score, 0-100. Weights: severity 35, safety 25,
 *  location importance 15, report count 15, age 10. */
export function computePriority(i: PriorityInput): PriorityResult {
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  const breakdown = {
    severity: Math.round((clamp(i.severity, 1, 5) / 5) * 35 * 10) / 10,
    safety: Math.round((clamp(i.safetyRisk, 1, 5) / 5) * 25 * 10) / 10,
    location: Math.round(clamp(i.importance, 0, 1) * 15 * 10) / 10,
    reports: Math.round(Math.min(1, Math.max(0, i.reportCount - 1) / 9) * 15 * 10) / 10,
    age: Math.round(Math.min(1, Math.max(0, i.ageDays) / 30) * 10 * 10) / 10,
  };
  const score = Math.round((breakdown.severity + breakdown.safety + breakdown.location +
    breakdown.reports + breakdown.age) * 10) / 10;
  const band = score >= 75 ? "Critical" : score >= 55 ? "High" : score >= 35 ? "Medium" : "Low";
  return { score, band, breakdown };
}
export const bandColor = (band: string) =>
  band === "Critical" ? "#dc2626" : band === "High" ? "#ea580c" : band === "Medium" ? "#d97706" : "#16a34a";
