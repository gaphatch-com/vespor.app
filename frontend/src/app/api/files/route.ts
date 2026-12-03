import {
  PENDING_UPLOAD_PREFIX,
  visibleStorageFile,
} from "@/lib/files/upload-reservation"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

const BUCKET = "scholr-files"
const LIMIT_BYTES = { FREE: 1_073_741_824, PRO: 10_737_418_240 } // 1 GB / 10 GB
// Hard per-upload cap, independent of the account's remaining storage quota —
// stops one oversized request from tying up memory/bandwidth.
const MAX_FILE_BYTES = 200 * 1024 * 1024 // 200 MB

export const maxDuration = 60

// Allow far longer than the request lifetime for an interrupted storage
// operation to settle before deleting its object and releasing its quota.
const RESERVATION_LIFETIME_MS = 15 * 60 * 1000

async function usedBytes(userId: string) {
  const agg = await prisma.storageFile.aggregate({
    where: { userId, ...visibleStorageFile },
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
    where: { userId: user.id, ...visibleStorageFile },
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

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200)
  const path = `${user.id}/${crypto.randomUUID()}-${safeName}`
  const pendingPath = PENDING_UPLOAD_PREFIX + path
  const bucket = createServerSupabaseClient().storage.from(BUCKET)
  const expired = await prisma.storageFile.findMany({
    where: {
      userId: user.id,
      bucketPath: { startsWith: PENDING_UPLOAD_PREFIX },
      createdAt: { lt: new Date(Date.now() - RESERVATION_LIFETIME_MS) },
    },
    take: 20,
    orderBy: { createdAt: "asc" },
    select: { id: true, bucketPath: true },
  })
  if (expired.length) {
    const { error } = await bucket.remove(
      expired.map(({ bucketPath }) =>
        bucketPath.slice(PENDING_UPLOAD_PREFIX.length)
      )
    )
    if (!error) {
      await prisma.storageFile.deleteMany({
        where: {
          userId: user.id,
          id: { in: expired.map(({ id }) => id) },
          bucketPath: { startsWith: PENDING_UPLOAD_PREFIX },
        },
      })
    }
  }

  // Reserve bytes before uploading. Serializing on the user row makes concurrent
  // requests count each other's reservations instead of all passing the quota.
  const record = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${user.id} FOR UPDATE`
    const current = await tx.user.findUnique({
      where: { id: user.id },
      select: { plan: true },
    })
    if (!current) return null
    const agg = await tx.storageFile.aggregate({
      where: { userId: user.id },
      _sum: { size: true },
    })
    if (Number(agg._sum.size ?? 0) + file.size > LIMIT_BYTES[current.plan])
      return null
    return tx.storageFile.create({
      data: {
        userId: user.id,
        subjectId,
        name: file.name.slice(0, 255),
        bucketPath: pendingPath,
        size: BigInt(file.size),
        mimeType: file.type ? file.type.slice(0, 100) : null,
      },
    })
  })
  if (!record) {
    return NextResponse.json(
      { error: "Storage limit reached. Upgrade to Pro for more space." },
      { status: 413 }
    )
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer())
    const { error } = await bucket.upload(path, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    })
    if (error) throw new Error("Storage upload failed")

    const stored = await prisma.storageFile.update({
      where: { id: record.id, userId: user.id, bucketPath: pendingPath },
      data: { bucketPath: path },
    })
    return NextResponse.json(
      { ...stored, size: Number(stored.size) },
      { status: 201 }
    )
  } catch {
    // Keep the reservation until reconciliation. A failing or interrupted
    // request can still have written the object, and a finalization error
    // can mean the database committed but the response was lost.
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }
}
