import { computePriority } from "./priority";
import { categoryById } from "./constants";
import { slaInfo } from "./sla";
import { etaInfo, isValidDateOnly } from "./eta";

export function priorityFor(opts: {
  severity: number | null; safetyRisk: number | null; category: string;
  importance: number; reportCount: number; createdAt: Date;
}) {
  const cat = categoryById(opts.category);
  const ageDays = (Date.now() - opts.createdAt.getTime()) / 864e5;
  return computePriority({
    severity: opts.severity ?? cat.baseSeverity,
    safetyRisk: opts.safetyRisk ?? cat.baseSafety,
    importance: opts.importance, reportCount: opts.reportCount, ageDays,
  });
}

export const TRANSITIONS: Record<string, { from: string[]; to: string; roles: string[] }> = {
  verify:  { from: ["reported"], to: "verified", roles: ["authority"] },
  reject:  { from: ["reported", "verified"], to: "rejected", roles: ["authority"] },
  assign:  { from: ["verified"], to: "assigned", roles: ["authority"] },
  start:   { from: ["assigned"], to: "in_progress", roles: ["field"] },
  resolve: { from: ["in_progress", "assigned"], to: "resolved", roles: ["field"] },
  // Authority manual override after AI resolution verification. The AI
  // verdict never blocks the workflow; authority confirms or reopens.
  confirm_resolution: { from: ["resolved"], to: "resolved", roles: ["authority"] },
  reopen: { from: ["resolved"], to: "in_progress", roles: ["authority"] },
};

/** Latest AI resolution-verification / authority-confirmation records,
 *  stored as JSON in AiLog.detail (no schema change needed). */
export function resolutionRecords(i: any) {
  const logs = (i.aiLogs || []) as any[];
  const parse = (log: any) => {
    if (!log) return null;
    let d: any = {}; try { d = JSON.parse(log.detail || "{}"); } catch { d = {}; }
    return { ...d, status: log.status, model: log.model, at: log.createdAt };
  };
  return {
    resolutionVerification: parse(logs.find((l) => l.kind === "resolution_verification")),
    resolutionConfirmation: parse(logs.find((l) => l.kind === "resolution_confirmation")),
  };
}

/** Latest authority repair-time commitment, stored as JSON in AiLog.detail
 *  (kind "eta_commitment"; a {cleared:true} record removes it). History is
 *  kept in the audit timeline; only the latest record is the live promise. */
export function etaRecord(i: any) {
  const logs = (i.aiLogs || []) as any[];
  const log = logs.find((l) => l.kind === "eta_commitment");
  if (!log) return null;
  let d: any = {}; try { d = JSON.parse(log.detail || "{}"); } catch { d = {}; }
  if (d.cleared || !isValidDateOnly(d.expectedDate)) return null;
  return {
    expectedDate: d.expectedDate as string,
    note: typeof d.note === "string" && d.note ? d.note : null,
    by: typeof d.by === "string" && d.by ? d.by : "City authority",
    at: log.createdAt,
  };
}

export function publicIssue(i: any, opts: { detail?: boolean } = {}) {
  const base = {
    id: i.id, trackingCode: i.trackingCode, title: i.title, description: i.description,
    category: i.category, aiCategory: i.aiCategory, status: i.status,
    lat: i.lat, lng: i.lng, areaId: i.areaId, areaName: i.area?.name,
    areaImportance: i.area?.importance, isSample: i.isSample,
    severity: i.severity, safetyRisk: i.safetyRisk, aiConfidence: i.aiConfidence,
    aiEvidence: i.aiEvidence, aiLimitations: i.aiLimitations, aiStatus: i.aiStatus,
    recommendedDepartment: i.recommendedDepartment,
    departmentId: i.departmentId, departmentName: i.department?.name || null,
    assignedToId: i.assignedToId, assignedToName: i.assignedTo?.name || null,
    reporterId: i.reporterId, reporterName: i.reporterName,
    priorityScore: i.priorityScore, priorityBand: i.priorityBand,
    scoreBreakdown: safeJson(i.scoreBreakdown), reportCount: i.reportCount,
    estimatedCostMin: i.estimatedCostMin, estimatedCostMax: i.estimatedCostMax,
    createdAt: i.createdAt, updatedAt: i.updatedAt, resolvedAt: i.resolvedAt,
    hasPhoto: !!i.photoData, hasResolutionPhoto: !!i.resolutionPhotoData,
    sla: slaInfo(i.priorityBand, i.createdAt, i.status),
    eta: etaRecord(i),
    etaInfo: etaInfo(etaRecord(i), i.status, i.resolvedAt),
    ...resolutionRecords(i),
  };
  if (!opts.detail) return base;
  return { ...base, photoData: i.photoData, resolutionPhotoData: i.resolutionPhotoData,
    events: (i.events || []).map((e: any) => ({
      id: e.id, fromStatus: e.fromStatus, toStatus: e.toStatus,
      actorLabel: e.actorLabel, note: e.note, createdAt: e.createdAt })) };
}
function safeJson(s: string) { try { return JSON.parse(s); } catch { return {}; } }
import type { Prisma } from "@prisma/client";
export const ISSUE_INCLUDE: Prisma.IssueInclude = { area: true, department: true, assignedTo: true,
  aiLogs: { where: { kind: { in: ["resolution_verification", "resolution_confirmation", "eta_commitment"] } },
    orderBy: { createdAt: "desc" } } };
