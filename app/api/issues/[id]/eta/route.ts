export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/auth";
import { publicIssue, ISSUE_INCLUDE, etaRecord } from "@/lib/issues";
import { OPEN_STATUSES } from "@/lib/constants";
import { validateEtaDate, formatEtaDate, ETA_NOTE_MAX } from "@/lib/eta";

/** Authority repair-time commitment.
 *  POST { expectedDate: "YYYY-MM-DD", note? } sets/updates the promise;
 *  POST { clear: true } removes it. Stored as JSON in AiLog.detail
 *  (kind "eta_commitment", latest wins) + a citizen-visible timeline event.
 *  No schema change. Authority only; own-report guard applies. */
export async function POST(req: Request, { params }: { params: { id: string } }) {
  const me = await currentUser();
  if (!me) return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  if (me.role !== "authority")
    return NextResponse.json(
      { error: "Only the city authority can set the expected repair time." }, { status: 403 });
  const issue = await prisma.issue.findUnique({ where: { id: params.id }, include: ISSUE_INCLUDE });
  if (!issue) return NextResponse.json({ error: "Issue not found." }, { status: 404 });
  if (issue.reporterId && issue.reporterId === me.id)
    return NextResponse.json(
      { error: "You cannot set a repair time on your own report." }, { status: 403 });
  if (!OPEN_STATUSES.includes(issue.status))
    return NextResponse.json(
      { error: `Cannot set a repair time on an issue that is '${issue.status}'.` }, { status: 409 });

  const body = await req.json().catch(() => ({}));
  const previous = etaRecord(issue);
  let detail: any, note: string;
  if (body.clear === true) {
    if (!previous)
      return NextResponse.json({ error: "No repair time is set on this issue." }, { status: 400 });
    detail = { cleared: true, by: me.name };
    note = "Authority removed the expected repair time. A new time will be announced soon.";
  } else {
    const v = validateEtaDate(body.expectedDate);
    if (!v.ok) return NextResponse.json({ error: v.error }, { status: 400 });
    const etaNote = body.note ? String(body.note).trim().slice(0, ETA_NOTE_MAX) : null;
    detail = { expectedDate: v.expectedDate, note: etaNote, by: me.name };
    const when = v.daysFromToday === 0 ? "today"
      : v.daysFromToday === 1 ? "tomorrow" : `in ${v.daysFromToday} days`;
    note = (previous
      ? `Authority updated the repair time: committed to fix by ${formatEtaDate(v.expectedDate)} (${when}).`
      : `Authority committed to fix by ${formatEtaDate(v.expectedDate)} (${when}).`) +
      (etaNote ? ` Note: ${etaNote}` : "");
  }
  await prisma.aiLog.create({ data: { issueId: issue.id, kind: "eta_commitment",
    model: "manual", status: "ok", detail: JSON.stringify(detail) } });
  await prisma.statusEvent.create({ data: { issueId: issue.id, fromStatus: issue.status,
    toStatus: issue.status, actorId: me.id,
    actorLabel: `${me.name} (authority)`, note } });
  const fresh = await prisma.issue.findUnique({ where: { id: issue.id },
    include: { ...ISSUE_INCLUDE, events: { orderBy: { createdAt: "asc" } } } });
  return NextResponse.json({ issue: publicIssue(fresh, { detail: true }) });
}
