import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import {
  GOOGLE_PROVIDER,
  googleCalendarEnabled,
} from "@/lib/integrations/google-calendar"
import { googleRouteUser } from "@/lib/integrations/google-calendar-route"
import { revokeGoogleCalendar } from "@/lib/integrations/google-calendar-store"

// GET — whether to show the Apps card, and whether this student connected.
// Answers when the feature is off too, so the UI knows to show nothing.
export async function GET() {
  if (!googleCalendarEnabled()) {
    return NextResponse.json({ enabled: false, connected: false })
  }
  const auth = await googleRouteUser("read")
  if ("response" in auth) return auth.response

  const row = await prisma.integration.findFirst({
    where: { userId: auth.userId, provider: GOOGLE_PROVIDER },
    select: { id: true },
  })
  return NextResponse.json({ enabled: true, connected: Boolean(row) })
}

// DELETE — disconnect. Works with the feature off so a stored token can
// always be revoked.
export async function DELETE() {
  const auth = await googleRouteUser("write", { needsFeature: false })
  if ("response" in auth) return auth.response

  // Keep the row if Google did not confirm, so the student can retry.
  if (!(await revokeGoogleCalendar({ id: auth.userId }))) {
    return NextResponse.json({ error: "revoke_failed" }, { status: 502 })
  }
  await prisma.integration.deleteMany({
    where: { userId: auth.userId, provider: GOOGLE_PROVIDER },
  })
  return NextResponse.json({ ok: true })
}
