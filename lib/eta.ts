/** Authority repair-time commitment (ETA).
 *  Stored as JSON in AiLog.detail (kind "eta_commitment"), latest record wins,
 *  so no schema change is needed — same pattern as resolution verdicts.
 *  Dates are calendar dates (YYYY-MM-DD) in Asia/Karachi, the city's timezone,
 *  so "due today" means today in Sahiwal, not UTC. Pure + unit-testable. */
import { SLA_DAYS } from "./sla";

export const ETA_MAX_DAYS = 90;
export const ETA_NOTE_MAX = 300;
export const ETA_QUICK_CHOICES = [
  { label: "Today", labelUr: "آج", days: 0 },
  { label: "Tomorrow", labelUr: "کل", days: 1 },
  { label: "2 days", labelUr: "2 دن", days: 2 },
  { label: "3 days", labelUr: "3 دن", days: 3 },
  { label: "1 week", labelUr: "1 ہفتہ", days: 7 },
] as const;

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Today's calendar date in Asia/Karachi as YYYY-MM-DD. */
export function karachiToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}
function dateOnlyMs(s: string): number {
  const [y, m, d] = s.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}
export function isValidDateOnly(s: unknown): s is string {
  if (typeof s !== "string" || !DATE_RE.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}
/** Whole days from a to b (both YYYY-MM-DD); negative when b is before a. */
export function daysBetween(a: string, b: string): number {
  return Math.round((dateOnlyMs(b) - dateOnlyMs(a)) / 864e5);
}
export function addDays(dateOnly: string, days: number): string {
  return new Date(dateOnlyMs(dateOnly) + days * 864e5).toISOString().slice(0, 10);
}
/** Calendar date (Karachi) of an instant, for comparing resolvedAt to the ETA. */
export function karachiDateOf(instant: Date | string): string {
  return karachiToday(instant instanceof Date ? instant : new Date(instant));
}

export type EtaValidation =
  | { ok: true; expectedDate: string; daysFromToday: number }
  | { ok: false; error: string };
export function validateEtaDate(input: unknown, now: Date = new Date()): EtaValidation {
  if (!isValidDateOnly(input))
    return { ok: false, error: "Please choose a valid repair date." };
  const days = daysBetween(karachiToday(now), input);
  if (days < 0)
    return { ok: false, error: "The repair date cannot be in the past. Choose today or a future date." };
  if (days > ETA_MAX_DAYS)
    return { ok: false, error: `The repair date must be within ${ETA_MAX_DAYS} days.` };
  return { ok: true, expectedDate: input, daysFromToday: days };
}

export interface EtaCommitment {
  expectedDate: string;
  note: string | null;
  by: string;
  at: string | Date;
}
export type EtaState =
  | "none" | "on_track" | "due_today" | "overdue"
  | "completed_on_time" | "completed_late" | "closed";
export interface EtaInfo {
  state: EtaState;
  daysLeft: number | null;     // >0 future, 0 today, <0 overdue (open issues)
  overdueDays: number;         // open + past ETA, else 0
  completedDaysLate: number;   // resolved after ETA, else 0
}
export function etaInfo(
  eta: { expectedDate: string } | null | undefined,
  status: string,
  resolvedAt?: Date | string | null,
  now: Date = new Date(),
): EtaInfo {
  const none: EtaInfo = { state: "none", daysLeft: null, overdueDays: 0, completedDaysLate: 0 };
  if (!eta || !isValidDateOnly(eta.expectedDate)) return none;
  if (status === "resolved") {
    if (!resolvedAt) return { ...none, state: "completed_on_time" };
    const late = daysBetween(eta.expectedDate, karachiDateOf(resolvedAt));
    return late > 0
      ? { state: "completed_late", daysLeft: null, overdueDays: 0, completedDaysLate: late }
      : { state: "completed_on_time", daysLeft: null, overdueDays: 0, completedDaysLate: 0 };
  }
  if (status === "rejected") return { ...none, state: "closed" };
  const daysLeft = daysBetween(karachiToday(now), eta.expectedDate);
  if (daysLeft < 0)
    return { state: "overdue", daysLeft, overdueDays: -daysLeft, completedDaysLate: 0 };
  if (daysLeft === 0)
    return { state: "due_today", daysLeft, overdueDays: 0, completedDaysLate: 0 };
  return { state: "on_track", daysLeft, overdueDays: 0, completedDaysLate: 0 };
}

/** SLA guidance for the authority picker: target date + whether a chosen
 *  date goes past it (allowed, but warned — ideally with a note). */
export function etaGuidance(band: string, createdAt: Date | string,
  chosenDate?: string | null, now: Date = new Date()) {
  const limitDays = SLA_DAYS[band] ?? 20;
  const slaDate = addDays(karachiDateOf(createdAt), limitDays);
  return {
    limitDays,
    slaDate,
    exceedsSla: !!chosenDate && isValidDateOnly(chosenDate) &&
      daysBetween(slaDate, chosenDate) > 0,
    text: `Suggested: ${band} issues have an SLA target of ${limitDays} days ` +
      `(by ${formatEtaDate(slaDate)}). You may commit later, but add a note explaining why.`,
  };
}

export function formatEtaDate(dateOnly: string): string {
  if (!isValidDateOnly(dateOnly)) return dateOnly;
  return new Date(dateOnlyMs(dateOnly)).toLocaleDateString("en-GB",
    { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
