import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const BUCKET = "scholr-files"
type Params = { params: Promise<{ id: string }> }

// GET /api/community/[id]/download — signed URL for a shared file (any signed-in
// user). Increments the download counter.
export async function GET(_req: Request, { params: routeParams }: Params) {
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
    `${userId}:community:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const file = await prisma.communityFile.findUnique({
    where: { id: params.id },
    select: { bucketPath: true },
  })
  if (!file) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const supabase = createServerSupabaseClient()
  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(file.bucketPath, 60 * 60) // 1 hour
  if (error || !data) {
    return NextResponse.json(
      { error: "Could not create link" },
      { status: 500 }
    )
  }

  // Best-effort counter bump; don't fail the download if it errors.
  await prisma.communityFile
    .update({ where: { id: params.id }, data: { downloads: { increment: 1 } } })
    .catch(() => {})

  return NextResponse.json({ url: data.signedUrl })
}
