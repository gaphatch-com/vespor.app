import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { certStatus } from "@/features/skills/certifications"

// GET /api/certifications — the current user's certifications, soonest-expiring first.
export async function GET() {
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
    `${userId}:certifications:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const certs = await prisma.certification.findMany({
    where: { userId },
    orderBy: [{ expiryDate: "asc" }, { createdAt: "desc" }],
  })

  return NextResponse.json(
    certs.map((c) => ({ ...c, status: certStatus(c.expiryDate) }))
  )
}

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
    name: z.string().trim().min(1).max(200),
    issuer: z.string().trim().max(200).optional(),
    issueDate: z.string().trim().optional(),
    expiryDate: z.string().trim().optional(),
    credentialUrl: z
      .string()
      .trim()
      .max(2000)
      .refine(isSafeUrl, "URL must start with http:// or https://")
      .optional(),
  })
  .strict()

// POST /api/certifications — log a certification.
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

  let issueDate: Date | undefined
  let expiryDate: Date | undefined
  if (body.issueDate) {
    issueDate = new Date(body.issueDate)
    if (Number.isNaN(issueDate.getTime())) {
      return NextResponse.json({ error: "Invalid issue date" }, { status: 400 })
    }
  }
  if (body.expiryDate) {
    expiryDate = new Date(body.expiryDate)
    if (Number.isNaN(expiryDate.getTime())) {
      return NextResponse.json({ error: "Invalid expiry date" }, { status: 400 })
    }
  }
  if (issueDate && expiryDate && expiryDate < issueDate) {
    return NextResponse.json(
      { error: "Expiry date can't be before the issue date" },
      { status: 400 }
    )
  }

  const cert = await prisma.certification.create({
    data: {
      userId,
      name: body.name,
      issuer: body.issuer?.trim() || null,
      issueDate: issueDate ?? null,
      expiryDate: expiryDate ?? null,
      credentialUrl: body.credentialUrl?.trim() || null,
    },
  })
  return NextResponse.json(
    { ...cert, status: certStatus(cert.expiryDate) },
    { status: 201 }
  )
}
