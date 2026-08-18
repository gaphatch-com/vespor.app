import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"
import { mergeLayout, DASHBOARD_WIDGET_KEYS } from "@/lib/dashboard-widgets"

// GET /api/dashboard-layout — the current user's widget order/visibility,
// merged with defaults for any widget they've never touched.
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
    `${userId}:dashboard-layout:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const rows = await prisma.dashboardWidget.findMany({
    where: { userId },
    select: { key: true, order: true, visible: true },
  })
  return NextResponse.json(mergeLayout(rows))
}

// .strict() rejects any field not listed here.
const LayoutBody = z
  .object({
    widgets: z
      .array(
        z
          .object({
            key: z.enum(DASHBOARD_WIDGET_KEYS),
            order: z.number().int().min(0).max(999),
            visible: z.boolean(),
          })
          .strict()
      )
      .min(1)
      .max(DASHBOARD_WIDGET_KEYS.length),
  })
  .strict()

// PUT /api/dashboard-layout — save the full widget order/visibility list
// (a "reset to default" is just this endpoint called with the default
// layout, so there's no separate reset route).
export async function PUT(req: Request) {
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
    `${userId}:dashboard-layout:write`,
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
  const parsed = LayoutBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }

  await prisma.$transaction(
    parsed.data.widgets.map((w) =>
      prisma.dashboardWidget.upsert({
        where: { userId_key: { userId, key: w.key } },
        update: { order: w.order, visible: w.visible },
        create: { userId, key: w.key, order: w.order, visible: w.visible },
      })
    )
  )

  const rows = await prisma.dashboardWidget.findMany({
    where: { userId },
    select: { key: true, order: true, visible: true },
  })
  return NextResponse.json(mergeLayout(rows))
}
