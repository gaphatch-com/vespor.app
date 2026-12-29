import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// Digest and reminder preferences. Created lazily on first read so a user who
// never opens settings still has a row for the cron to select on.

const DEFAULTS = {
  digestEnabled: true,
  digestTime: "07:00",
  // Email defaults OFF. Resend's free tier caps at 100 sends/day, which binds
  // at ~100 daily-active users regardless of pricing; push and in-app do not.
  emailEnabled: false,
  pushEnabled: true,
  attendanceAlerts: true,
  taskReminders: true,
  reminderLeadMinutes: 60,
}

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
    `${userId}:notification-prefs:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const prefs = await prisma.notificationPref.upsert({
    where: { userId },
    create: { userId, ...DEFAULTS },
    update: {},
  })
  return NextResponse.json(prefs)
}

// .strict() rejects any field not listed here.
const PatchBody = z
  .object({
    digestEnabled: z.boolean().optional(),
    // Hour granularity — the cron runs hourly, so minutes are decorative.
    digestTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM")
      .optional(),
    emailEnabled: z.boolean().optional(),
    pushEnabled: z.boolean().optional(),
    attendanceAlerts: z.boolean().optional(),
    taskReminders: z.boolean().optional(),
    reminderLeadMinutes: z.number().int().min(0).max(1440).optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
  })
  .strict()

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
    `${userId}:notification-prefs:write`,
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
  const parsed = PatchBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid body" },
      { status: 400 }
    )
  }
  const { timezone, ...prefFields } = parsed.data

  // The timezone lives on the profile, not the prefs, but it is edited from the
  // same panel — an Intl check keeps a typo from silently breaking scheduling.
  if (timezone) {
    try {
      new Intl.DateTimeFormat("en-GB", { timeZone: timezone })
    } catch {
      return NextResponse.json({ error: "Unknown timezone" }, { status: 400 })
    }
    await prisma.studentProfile.updateMany({
      where: { userId },
      data: { timezone },
    })
  }

  const prefs = await prisma.notificationPref.upsert({
    where: { userId },
    create: { userId, ...DEFAULTS, ...prefFields },
    update: prefFields,
  })
  return NextResponse.json(prefs)
}
