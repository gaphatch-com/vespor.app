import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/api-auth"
import { createServerSupabaseClient } from "@/lib/supabase-server"

const BUCKET = "scholr-files"
type Params = { params: { id: string } }

// GET /api/files/[id]/download — returns a short-lived signed URL for the owner.
export async function GET(_req: Request, { params }: Params) {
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
  return NextResponse.json({ url: data.signedUrl })
}
