import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { isAdminSession } from "@/lib/auth/admin-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// The moderation queue. Admin-only, and admin here means the same Clerk email
// allowlist the rest of /admin uses — isAdminSession() only counts *verified*
// emails, so an unverified alias cannot reach this.

// GET /api/admin/reports — open reports, oldest first.
export async function GET() {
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
  // 404 rather than 403: a non-admin should not learn this route exists.
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const limit = checkRateLimit(
    `${user.id}:admin-reports:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const reports = await prisma.report.findMany({
    where: { status: "OPEN" },
    orderBy: { createdAt: "asc" },
    take: 200,
    include: {
      reporter: { select: { id: true, name: true, email: true } },
    },
  })

  // Pull the reported content alongside, so the queue is actionable without a
  // second round trip per row.
  const postIds = reports.map((r) => r.postId).filter(Boolean) as string[]
  const replyIds = reports.map((r) => r.replyId).filter(Boolean) as string[]
  const fileIds = reports.map((r) => r.fileId).filter(Boolean) as string[]

  const [posts, replies, files] = await Promise.all([
    prisma.forumPost.findMany({
      where: { id: { in: postIds } },
      select: { id: true, title: true, body: true, hiddenAt: true },
    }),
    prisma.forumReply.findMany({
      where: { id: { in: replyIds } },
      select: { id: true, body: true },
    }),
    prisma.communityFile.findMany({
      where: { id: { in: fileIds } },
      select: { id: true, title: true, verified: true },
    }),
  ])
  const postById = new Map(posts.map((p) => [p.id, p]))
  const replyById = new Map(replies.map((r) => [r.id, r]))
  const fileById = new Map(files.map((f) => [f.id, f]))

  return NextResponse.json(
    reports.map((r) => ({
      id: r.id,
      reason: r.reason,
      detail: r.detail,
      createdAt: r.createdAt,
      reporter: r.reporter?.name || r.reporter?.email || "Unknown",
      target: r.postId
        ? { kind: "post" as const, ...postById.get(r.postId) }
        : r.replyId
          ? { kind: "reply" as const, ...replyById.get(r.replyId) }
          : { kind: "file" as const, ...fileById.get(r.fileId as string) },
    }))
  )
}

const ActionBody = z
  .object({
    reportId: z.string().trim().min(1).max(100),
    action: z.enum(["hide", "dismiss", "verify"]),
  })
  .strict()

// POST /api/admin/reports — act on a report.
//   hide    → soft-delete the post (hiddenAt), which drops it from every list
//   dismiss → close the report, leave the content alone
//   verify  → mark a community file verified (finally gives that column a writer)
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
  if (!(await isAdminSession())) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const limit = checkRateLimit(
    `${user.id}:admin-reports:write`,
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
  const parsed = ActionBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const { reportId, action } = parsed.data

  const report = await prisma.report.findUnique({ where: { id: reportId } })
  if (!report) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.$transaction(async (tx) => {
    if (action === "hide") {
      // Soft delete, not a row delete: the content stays available to answer a
      // later dispute about what was removed and why.
      if (report.postId) {
        await tx.forumPost.update({
          where: { id: report.postId },
          data: { hiddenAt: new Date() },
        })
      }
      if (report.replyId) {
        await tx.forumReply.delete({ where: { id: report.replyId } })
      }
    }
    if (action === "verify" && report.fileId) {
      await tx.communityFile.update({
        where: { id: report.fileId },
        data: { verified: true },
      })
    }
    await tx.report.update({
      where: { id: reportId },
      data: {
        status: action === "dismiss" ? "DISMISSED" : "ACTIONED",
        resolvedById: user.id,
        resolvedAt: new Date(),
      },
    })
  })

  return NextResponse.json({ ok: true })
}
