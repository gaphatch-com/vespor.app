import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const BUCKET = "scholr-files"
const LIMIT_BYTES = { FREE: 1_073_741_824, PRO: 10_737_418_240 } // 1 GB / 10 GB
// Hard per-upload cap, independent of the account's remaining storage quota —
// stops one oversized request from tying up memory/bandwidth.
const MAX_FILE_BYTES = 200 * 1024 * 1024 // 200 MB

async function usedBytes(userId: string) {
  const agg = await prisma.storageFile.aggregate({
    where: { userId },
    _sum: { size: true },
  })
  return Number(agg._sum.size ?? 0)
}

// GET /api/files — the user's files + storage usage.
export async function GET() {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:files:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const files = await prisma.storageFile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  })
  const used = await usedBytes(user.id)
  const byteLimit = LIMIT_BYTES[user.plan]

  return NextResponse.json({
    files: files.map((f) => ({ ...f, size: Number(f.size) })),
    used,
    limit: byteLimit,
  })
}

// POST /api/files — upload a file (multipart form: file, optional subjectId).
export async function POST(req: Request) {
  if (!serviceConfigured()) {
    return NextResponse.json(
      { error: "Service not configured" },
      { status: 503 }
    )
  }
  const user = await getOrCreateCurrentUser()
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const limit = checkRateLimit(
    `${user.id}:files:upload`,
    RATE_LIMITS.upload.limit,
    RATE_LIMITS.upload.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 })
  }

  const file = form.get("file")
  const subjectIdRaw = form.get("subjectId")
  const subjectId =
    typeof subjectIdRaw === "string" && subjectIdRaw.length <= 100
      ? subjectIdRaw
      : null
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 })
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "File is too large (200 MB max per upload)." },
      { status: 413 }
    )
  }

  // A file may only be attached to one of the uploader's own subjects.
  if (subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: subjectId, userId: user.id },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  const byteLimit = LIMIT_BYTES[user.plan]
  const used = await usedBytes(user.id)
  if (used + file.size > byteLimit) {
    return NextResponse.json(
      { error: "Storage limit reached. Upgrade to Pro for more space." },
      { status: 413 }
    )
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200)
  const path = `${user.id}/${Date.now()}-${safeName}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const supabase = createServerSupabaseClient()
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  })
  if (error) {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }

  const record = await prisma.storageFile.create({
    data: {
      userId: user.id,
      subjectId,
      name: file.name.slice(0, 255),
      bucketPath: path,
      size: BigInt(file.size),
      mimeType: file.type ? file.type.slice(0, 100) : null,
    },
  })

  return NextResponse.json(
    { ...record, size: Number(record.size) },
    { status: 201 }
  )
}
