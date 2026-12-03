import { visibleStorageFile } from "@/lib/files/upload-reservation"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

const BUCKET = "scholr-files"
type Params = { params: Promise<{ id: string }> }

// DELETE /api/files/[id] — remove from storage + DB (user-scoped).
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
    `${userId}:files:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const file = await prisma.storageFile.findFirst({
    where: { id: params.id, userId, ...visibleStorageFile },
    select: { id: true, bucketPath: true },
  })
  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const supabase = createServerSupabaseClient()
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove([file.bucketPath])
  if (error) {
    return NextResponse.json(
      { error: "Storage deletion failed" },
      { status: 502 }
    )
  }

  // Atomic ownership check + delete via compound where clause.
  const { count } = await prisma.storageFile.deleteMany({
    where: { id: file.id, userId },
  })
  if (count === 0) {
    // Should not happen since we verified ownership above, but be safe.
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  return NextResponse.json({ ok: true })
}
