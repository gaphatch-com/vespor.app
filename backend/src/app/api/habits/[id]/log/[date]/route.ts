import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

type Params = { params: Promise<{ id: string; date: string }> }

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

// A HabitLog row IS "done" for that date — there is no boolean to flip, only
// rows to create/delete. Same materialization idiom as AttendanceRecord.
// `date` is a path segment (YYYY-MM-DD, the caller's local calendar day) so
// neither side needs to parse a body or guess a timezone.

async function authorize(req: Request, params: Awaited<Params["params"]>) {
  if (!serviceConfigured()) {
    return {
      error: NextResponse.json(
        { error: "Service not configured" },
        { status: 503 }
      ),
    }
  }
  const userId = await getCurrentUserId()
  if (!userId) {
    return {
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    }
  }
  if (!DATE_RE.test(params.date)) {
    return { error: NextResponse.json({ error: "Invalid date" }, { status: 400 }) }
  }

  const limit = checkRateLimit(
    `${userId}:habits:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return { error: rateLimitResponse(limit) }

  const owned = await prisma.habit.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return { error: NextResponse.json({ error: "Not found" }, { status: 404 }) }
  }

  return { userId }
}

// POST /api/habits/[id]/log/[date] — mark done. Idempotent: upsert rather
// than create, so double-marking the same day never 409s.
export async function POST(req: Request, { params: routeParams }: Params) {
  const params = await routeParams
  const auth = await authorize(req, params)
  if ("error" in auth) return auth.error
  const { userId } = auth

  const date = new Date(`${params.date}T00:00:00.000Z`)
  await prisma.habitLog.upsert({
    where: { userId_habitId_date: { userId, habitId: params.id, date } },
    create: { userId, habitId: params.id, date },
    update: {},
  })
  return NextResponse.json({ ok: true }, { status: 201 })
}

// DELETE /api/habits/[id]/log/[date] — unmark. Idempotent: no error if the
// day was never marked done.
export async function DELETE(req: Request, { params: routeParams }: Params) {
  const params = await routeParams
  const auth = await authorize(req, params)
  if ("error" in auth) return auth.error
  const { userId } = auth

  const date = new Date(`${params.date}T00:00:00.000Z`)
  await prisma.habitLog.deleteMany({
    where: { userId, habitId: params.id, date },
  })
  return NextResponse.json({ ok: true })
}
