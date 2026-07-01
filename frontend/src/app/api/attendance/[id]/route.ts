import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"

type Params = { params: { id: string } }

// DELETE /api/attendance/[id] — remove a record the current user owns.
export async function DELETE(_req: Request, { params }: Params) {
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

  const owned = await prisma.attendanceRecord.findFirst({
    where: { id: params.id, userId },
    select: { id: true },
  })
  if (!owned) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  await prisma.attendanceRecord.delete({ where: { id: params.id } })
  return NextResponse.json({ ok: true })
}
