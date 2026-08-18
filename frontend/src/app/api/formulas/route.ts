import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/formulas?subjectId=xxx — per-subject formula cheat sheet.
export async function GET(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:formulas:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const subjectId = new URL(req.url).searchParams.get("subjectId")
  if (!subjectId || subjectId.length > 100) {
    return NextResponse.json({ error: "subjectId required" }, { status: 400 })
  }

  const owned = await prisma.subject.findFirst({
    where: { id: subjectId, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const formulas = await prisma.formula.findMany({
    where: { userId, subjectId },
    orderBy: { order: "asc" },
  })
  return NextResponse.json(formulas)
}

// .strict() rejects any field not listed here.
const FormulaBody = z
  .object({
    subjectId: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(300),
    latex: z.string().trim().min(1).max(5000),
  })
  .strict()

// POST /api/formulas — add a formula to a subject's cheat sheet.
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${userId}:formulas:write`,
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
  const parsed = FormulaBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  const owned = await prisma.subject.findFirst({
    where: { id: body.subjectId, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Subject not found" }, { status: 404 })
  }

  const last = await prisma.formula.findFirst({
    where: { userId, subjectId: body.subjectId },
    orderBy: { order: "desc" },
    select: { order: true },
  })

  const formula = await prisma.formula.create({
    data: {
      userId,
      subjectId: body.subjectId,
      title: body.title,
      latex: body.latex,
      order: (last?.order ?? -1) + 1,
    },
  })
  return NextResponse.json(formula, { status: 201 })
}
