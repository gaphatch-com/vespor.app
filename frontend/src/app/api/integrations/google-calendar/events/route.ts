import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import {
  accessToken,
  decryptToken,
  GOOGLE_PROVIDER,
  listEvents,
} from "@/lib/integrations/google-calendar"
import { googleRouteUser } from "@/lib/integrations/google-calendar-route"

// A month view shows six weeks.
const MAX_RANGE_MS = 62 * 24 * 60 * 60 * 1000

const Query = z
  .object({
    from: z.string().datetime({ offset: true }),
    to: z.string().datetime({ offset: true }),
  })
  .strict()
  .refine(({ from, to }) => {
    const span = Date.parse(to) - Date.parse(from)
    return span > 0 && span <= MAX_RANGE_MS
  }, "Invalid date range")

// GET ?from&to — live from the student's primary calendar; nothing is stored.
export async function GET(req: Request) {
  const auth = await googleRouteUser("read")
  if ("response" in auth) return auth.response

  const parsed = Query.safeParse(
    Object.fromEntries(new URL(req.url).searchParams)
  )
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid date range" }, { status: 400 })
  }

  const where = { userId: auth.userId, provider: GOOGLE_PROVIDER }
  const row = await prisma.integration.findFirst({ where })
  if (!row) return NextResponse.json({ connected: false, events: [] })

  try {
    const token = await accessToken(decryptToken(row.refreshToken, auth.userId))
    if (!token) {
      // Revoked from the Google side: forget the dead token.
      await prisma.integration.deleteMany({ where })
      return NextResponse.json({ connected: false, events: [] })
    }
    const events = await listEvents(token, parsed.data.from, parsed.data.to)
    return NextResponse.json(
      { connected: true, events },
      { headers: { "Cache-Control": "private, no-store" } }
    )
  } catch (err) {
    console.error("[google-calendar] events failed:", err)
    return NextResponse.json({ error: "google_unavailable" }, { status: 502 })
  }
}
