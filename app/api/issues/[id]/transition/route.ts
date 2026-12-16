export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { publicIssue, TRANSITIONS, ISSUE_INCLUDE } from "@/lib/issues";
import { verifyResolution } from "@/lib/ai";

export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || "");
  const rule = TRANSITIONS[action];
  if (!rule) return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  if (!rule.roles.includes(me.role))
    return NextResponse.json({ error: `Role '${me.role}' cannot perform '${action}'.` }, { status: 403 });
  const issue = await prisma.issue.findUnique({ where: { id: params.id }, include: ISSUE_INCLUDE });
  if (!issue) return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  if (issue.reporterId && issue.reporterId === me.id)
    return NextResponse.json({ error: "You cannot verify, assign or resolve your own report." }, { status: 403 });
  if (!rule.from.includes(issue.status))
    return NextResponse.json({ error: `Cannot '${action}' an issue that is '${issue.status}'.` }, { status: 409 });

  const data: any = { status: rule.to };
  let note = body.note ? String(body.note).slice(0, 500) : null;
  if (action === "assign") {
    const dept = await prisma.department.findUnique({ where: { id: String(body.departmentId || "") } });
    if (!dept) return NextResponse.json({ error: "Choose a department to assign." }, { status: 400 });
    data.departmentId = dept.id;
    if (body.assignedToId) {
      const field = await prisma.user.findUnique({ where: { id: String(body.assignedToId) } });
      if (!field || field.role !== "field")
        return NextResponse.json({ error: "Assigned user must be a field-team member." }, { status: 400 });
      data.assignedToId = field.id;
      note = note || `Assigned to ${dept.name} — ${field.name}.`;
    } else note = note || `Assigned to ${dept.name}.`;
  }
  if ((action === "start" || action === "resolve") && issue.assignedToId && issue.assignedToId !== me.id)
    return NextResponse.json({ error: "This task is assigned to another field-team member." }, { status: 403 });
  if (action === "resolve") {
    data.resolvedAt = new Date();
    if (body.resolutionPhotoData) {
      const p = String(body.resolutionPhotoData);
      if (!/^data:image\/(jpeg|png|webp);base64,/.test(p) || p.length > 1_600_000)
        return NextResponse.json({ error: "Resolution photo must be a JPG/PNG/WebP image under the size limit." }, { status: 400 });
      data.resolutionPhotoData = p;
    }
    note = note || "Resolved by field team.";
  }
  if (action === "confirm_resolution")
    note = note || "Resolution confirmed manually by the city authority.";
  if (action === "reopen") { data.resolvedAt = null;
    note = note || "Reopened by the city authority for further work."; }
  const updated = await prisma.issue.update({ where: { id: issue.id }, data,
    include: { ...ISSUE_INCLUDE, events: { orderBy: { createdAt: "asc" } } } });
  await prisma.statusEvent.create({ data: { issueId: issue.id, fromStatus: issue.status,
    toStatus: rule.to, actorId: me.id,
    actorLabel: `${me.name} (${me.role})`, note } });
  if (action === "confirm_resolution") {
    await prisma.aiLog.create({ data: { issueId: issue.id, kind: "resolution_confirmation",
      model: "manual", status: "ok",
      detail: JSON.stringify({ confirmed: true, by: me.name, note }) } });
  }
  if (action === "resolve" && data.resolutionPhotoData) {
    // AI before/after verification. It never blocks resolution: any failure
    // is stored as a clearly labelled unavailable verdict for manual review.
    try {
      const outcome = await verifyResolution(issue.photoData, data.resolutionPhotoData,
        issue.aiCategory || issue.category, note || "");
      const detail = outcome.status === "ok"
        ? { verdict: outcome.result.verdict, confidence: outcome.result.confidence,
            evidence: outcome.result.evidence, limitations: outcome.result.limitations }
        : { verdict: null, confidence: null,
            evidence: "AI verification unavailable — authority to confirm manually.",
            limitations: outcome.reason };
      await prisma.aiLog.create({ data: { issueId: issue.id, kind: "resolution_verification",
        model: outcome.model, status: outcome.status === "ok" ? "ok" : outcome.status,
        latencyMs: outcome.latencyMs, detail: JSON.stringify(detail) } });
      await prisma.statusEvent.create({ data: { issueId: issue.id, fromStatus: "resolved",
        toStatus: "resolved", actorLabel: "CITYPULSE AI",
        note: outcome.status === "ok"
          ? `AI resolution verification: ${outcome.result.verdict.replace(/_/g, " ")} ` +
            `(${Math.round(outcome.result.confidence * 100)}% confidence). ${outcome.result.evidence}`
          : "AI verification unavailable — authority to confirm manually." } });
    } catch {
      await prisma.aiLog.create({ data: { issueId: issue.id, kind: "resolution_verification",
        model: "none", status: "error",
        detail: JSON.stringify({ verdict: null, confidence: null,
          evidence: "AI verification unavailable — authority to confirm manually.",
          limitations: "verification step failed unexpectedly" }) } }).catch(() => {});
    }
  }
  const fresh = await prisma.issue.findUnique({ where: { id: issue.id },
    include: { ...ISSUE_INCLUDE, events: { orderBy: { createdAt: "asc" } } } });
  return NextResponse.json({ issue: publicIssue(fresh, { detail: true }) });
}
