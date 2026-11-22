import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { certStatus } from "@/features/skills/certifications"

type Params = { params: Promise<{ id: string }> }

function isSafeUrl(value: string) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === "http:" || parsed.protocol === "https:"
  } catch {
    return false
  }
}

// .strict() rejects any field not listed here.
const CertBody = z
  .object({
    name: z.string().trim().min(1).max(200).optional(),
    issuer: z.string().trim().max(200).nullable().optional(),
    issueDate: z.string().trim().nullable().optional(),
    expiryDate: z.string().trim().nullable().optional(),
    credentialUrl: z
      .string()
      .trim()
      .max(2000)
      .refine(isSafeUrl, "URL must start with http:// or https://")
      .nullable()
      .optional(),
  })
  .strict()

// PATCH /api/certifications/[id] — update a certification the current user owns.
export async function PATCH(req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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
    `${userId}:certifications:write`,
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
  const parsed = CertBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const body = parsed.data

  function parseNullableDate(value: string | null | undefined) {
    if (value === undefined) return undefined
    if (value === null) return null
    const parsed = new Date(value)
    return Number.isNaN(parsed.getTime()) ? "invalid" : parsed
  }

  const issueDate = parseNullableDate(body.issueDate)
  const expiryDate = parseNullableDate(body.expiryDate)
  if (issueDate === "invalid" || expiryDate === "invalid") {
    return NextResponse.json({ error: "Invalid date" }, { status: 400 })
  }

  // Atomic ownership check + update via compound where clause.
  const { count } = await prisma.certification.updateMany({
    where: { id: params.id, userId },
    data: {
      name: body.name?.trim() || undefined,
      issuer: body.issuer === undefined ? undefined : body.issuer?.trim() || null,
      issueDate,
      expiryDate,
      credentialUrl:
        body.credentialUrl === undefined
          ? undefined
          : body.credentialUrl?.trim() || null,
    },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  const cert = await prisma.certification.findUnique({ where: { id: params.id } })
  if (!cert) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ...cert, status: certStatus(cert.expiryDate) })
}

// DELETE /api/certifications/[id]
export async function DELETE(_req: Request, { params: routeParams }: Params) {
  const params = await routeParams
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
    `${userId}:certifications:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.certification.deleteMany({
    where: { id: params.id, userId },
  })
  if (count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }
  return NextResponse.json({ ok: true })
}
