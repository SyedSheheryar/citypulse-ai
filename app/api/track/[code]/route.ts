export const dynamic = "force-dynamic";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { publicIssue, ISSUE_INCLUDE } from "@/lib/issues";
import { checkRateLimit, rateLimitResponse } from "@/lib/ratelimit";
export async function GET(req: Request, { params }: { params: { code: string } }) {
  const rl = checkRateLimit(req, "track");
  if (!rl.allowed) return NextResponse.json(rateLimitResponse(rl), { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } });
  const code = decodeURIComponent(params.code).toUpperCase().trim();
  const issue = await prisma.issue.findUnique({ where: { trackingCode: code },
    include: { ...ISSUE_INCLUDE, events: { orderBy: { createdAt: "asc" } } } });
  if (!issue) return NextResponse.json({ error: "No issue found for that tracking code." }, { status: 404 });
  return NextResponse.json({ issue: publicIssue(issue, { detail: true }) });
}
