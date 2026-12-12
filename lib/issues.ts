import { computePriority } from "./priority";
import { categoryById } from "./constants";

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
};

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
  };
  if (!opts.detail) return base;
  return { ...base, photoData: i.photoData, resolutionPhotoData: i.resolutionPhotoData,
    events: (i.events || []).map((e: any) => ({
      id: e.id, fromStatus: e.fromStatus, toStatus: e.toStatus,
      actorLabel: e.actorLabel, note: e.note, createdAt: e.createdAt })) };
}
function safeJson(s: string) { try { return JSON.parse(s); } catch { return {}; } }
export const ISSUE_INCLUDE = { area: true, department: true, assignedTo: true } as const;
