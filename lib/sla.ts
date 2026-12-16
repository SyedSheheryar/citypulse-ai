/** SLA / overdue rules for open issues, computed from existing timestamps.
 *  Critical > 2 days, High > 5 days, Medium > 10 days, Low > 20 days.
 *  Pure functions so they are unit-testable and shared by API + UI. */
export const SLA_DAYS: Record<string, number> = {
  Critical: 2, High: 5, Medium: 10, Low: 20,
};
export interface SlaInfo {
  ageDays: number;        // whole days since reported
  limitDays: number;      // SLA limit for the band
  overdue: boolean;
  overdueDays: number;    // days past the limit (0 when not overdue)
}
export function slaInfo(band: string, createdAt: Date | string,
  status: string, now: Date = new Date()): SlaInfo {
  const created = createdAt instanceof Date ? createdAt : new Date(createdAt);
  const ageDays = Math.max(0, Math.floor((now.getTime() - created.getTime()) / 864e5));
  const limitDays = SLA_DAYS[band] ?? 20;
  const open = !["resolved", "rejected"].includes(status);
  const overdue = open && ageDays > limitDays;
  return { ageDays, limitDays, overdue, overdueDays: overdue ? ageDays - limitDays : 0 };
}
export const SLA_LEGEND =
  "SLA targets: Critical resolved within 2 days, High 5 days, Medium 10 days, Low 20 days. " +
  "Open issues older than their target are flagged overdue.";
