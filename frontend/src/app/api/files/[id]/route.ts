import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { createServerSupabaseClient } from "@/lib/supabase-server"

const BUCKET = "scholr-files"
type Params = { params: { id: string } }

// DELETE /api/files/[id] — remove from storage + DB (user-scoped).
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

  const file = await prisma.storageFile.findFirst({
    where: { id: params.id, userId },
    select: { id: true, bucketPath: true },
  })
  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const supabase = createServerSupabaseClient()
  await supabase.storage.from(BUCKET).remove([file.bucketPath])
  await prisma.storageFile.delete({ where: { id: file.id } })

  return NextResponse.json({ ok: true })
}
