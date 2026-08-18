import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// .strict() rejects any field not listed here.
const ReportBody = z
  .object({
    postId: z.string().trim().max(100).optional(),
    replyId: z.string().trim().max(100).optional(),
    fileId: z.string().trim().max(100).optional(),
    reason: z.enum(["SPAM", "HARASSMENT", "COPYRIGHT", "OFF_TOPIC", "OTHER"]),
    detail: z.string().trim().max(1000).optional(),
  })
  .strict()
  .refine(
    (b) => [b.postId, b.replyId, b.fileId].filter(Boolean).length === 1,
    { message: "Exactly one target" }
  )

// POST /api/reports — flag a piece of content for the founder to look at.
//
// /terms §8 has always said "we may remove content or restrict accounts". Until
// this route there was no way for anyone to say what needed removing, and no
// queue for acting on it. Reporting is deliberately available to every plan:
// gating safety behind Pro would be indefensible.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:reports:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = ReportBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  // Confirm the target exists before filing, so the queue can't fill with
  // reports against ids that were never real.
  const exists = body.postId
    ? await prisma.forumPost.findUnique({
        where: { id: body.postId },
        select: { id: true },
      })
    : body.replyId
      ? await prisma.forumReply.findUnique({
          where: { id: body.replyId },
          select: { id: true },
        })
      : await prisma.communityFile.findUnique({
          where: { id: body.fileId },
          select: { id: true },
        })
  if (!exists) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  try {
    await prisma.report.create({
      data: {
        reporterId: user.id,
        postId: body.postId ?? null,
        replyId: body.replyId ?? null,
        fileId: body.fileId ?? null,
        reason: body.reason,
        detail: body.detail ?? null,
      },
    })
  } catch {
    // The unique constraints make a second report from the same person a
    // no-op. Report it as success — the user's intent is already on file, and
    // telling them "you already reported this" leaks nothing useful.
    return NextResponse.json({ ok: true })
  }

  return NextResponse.json({ ok: true }, { status: 201 })
}
