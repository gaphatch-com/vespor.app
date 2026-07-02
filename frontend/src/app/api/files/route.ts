import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/api-auth"
import { createServerSupabaseClient } from "@/lib/supabase-server"

const BUCKET = "scholr-files"
const LIMIT_BYTES = { FREE: 1_073_741_824, PRO: 10_737_418_240 } // 1 GB / 10 GB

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

  const files = await prisma.storageFile.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  })
  const used = await usedBytes(user.id)
  const limit = LIMIT_BYTES[user.plan]

  return NextResponse.json({
    files: files.map((f) => ({ ...f, size: Number(f.size) })),
    used,
    limit,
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

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 })
  }

  const file = form.get("file")
  const subjectId = (form.get("subjectId") as string) || null
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 })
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

  const limit = LIMIT_BYTES[user.plan]
  const used = await usedBytes(user.id)
  if (used + file.size > limit) {
    return NextResponse.json(
      { error: "Storage limit reached. Upgrade to Pro for more space." },
      { status: 413 }
    )
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_")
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
      name: file.name,
      bucketPath: path,
      size: BigInt(file.size),
      mimeType: file.type || null,
    },
  })

  return NextResponse.json(
    { ...record, size: Number(record.size) },
    { status: 201 }
  )
}
