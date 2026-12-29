import { NextResponse } from "next/server"
import type { StudentStream } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { createServerSupabaseClient } from "@/lib/integrations/supabase-server"
import { limitsFor } from "@/lib/auth/plan-gate"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

const BUCKET = "scholr-files"
// Per-file cap for community uploads (guards against abuse of the shared space).
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024 // 50 MB

const STREAM_MAP: Record<string, StudentStream> = {
  ENGINEERING: "ENGINEERING",
  MEDICAL: "MEDICAL",
  COMMERCE: "COMMERCE",
  OTHER: "OTHER",
}

// GET /api/community — browse shared files. Optional ?universityId=, ?q=, ?stream=.
export async function GET(req: Request) {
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
    `${user.id}:community:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const url = new URL(req.url)
  const universityId =
    url.searchParams.get("universityId")?.slice(0, 100) || undefined
  const q = url.searchParams.get("q")?.trim().slice(0, 200) || undefined
  const streamParam = url.searchParams.get("stream") || undefined
  const stream = streamParam ? STREAM_MAP[streamParam] : undefined
  if (streamParam && !stream) {
    return NextResponse.json({ error: "Invalid stream" }, { status: 400 })
  }

  const files = await prisma.communityFile.findMany({
    where: {
      ...(universityId ? { universityId } : {}),
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
      // Pre-streams uploads (stream null) are untagged, not OTHER-only — a
      // null-stream file belongs to every stream, or ENGINEERING students
      // would see an empty library while legacy files exist (sweep finding,
      // 2026-08-17). Every concrete stream filter therefore also admits null.
      ...(stream
        ? { OR: [{ stream }, { stream: null }] }
        : {}),
    },
    orderBy: [{ verified: "desc" }, { createdAt: "desc" }],
    take: 100,
    include: {
      uploader: { select: { name: true } },
      university: { select: { shortName: true, name: true } },
    },
  })

  return NextResponse.json({
    files: files.map((f) => ({
      id: f.id,
      title: f.title,
      description: f.description,
      size: Number(f.size),
      mimeType: f.mimeType,
      verified: f.verified,
      downloads: f.downloads,
      stream: f.stream,
      createdAt: f.createdAt,
      uploader: f.uploader?.name ?? "A student",
      university: f.university?.shortName ?? f.university?.name ?? null,
      mine: f.uploaderId === user.id,
    })),
    canUpload: limitsFor(user.plan).communityUpload,
  })
}

// POST /api/community — share a file (Student Pro only). Multipart: file, title,
// optional description + universityId (defaults to the uploader's university).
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
    `${user.id}:community:upload`,
    RATE_LIMITS.upload.limit,
    RATE_LIMITS.upload.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  if (!limitsFor(user.plan).communityUpload) {
    return NextResponse.json(
      {
        error: "Uploading to the community is a Student Pro feature.",
        code: "PLAN_LIMIT",
      },
      { status: 403 }
    )
  }

  let form: FormData
  try {
    form = await req.formData()
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 })
  }

  const file = form.get("file")
  const titleRaw = form.get("title")
  const title =
    typeof titleRaw === "string" ? titleRaw.trim().slice(0, 300) : ""
  const descriptionRaw = form.get("description")
  const description =
    typeof descriptionRaw === "string"
      ? descriptionRaw.trim().slice(0, 2000) || null
      : null
  const universityIdRaw = form.get("universityId")
  let universityId =
    typeof universityIdRaw === "string"
      ? universityIdRaw.slice(0, 100) || null
      : null

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 })
  }
  if (!title) {
    return NextResponse.json({ error: "Title is required" }, { status: 400 })
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "File too large (max 50 MB)." },
      { status: 413 }
    )
  }

  // The uploader's profile supplies the university default and the stream
  // stamp (a file's stream is a property of its content at upload time).
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { universityId: true, stream: true },
  })
  if (!universityId) {
    universityId = profile?.universityId ?? null
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200)
  const path = `community/${user.id}/${Date.now()}-${safeName}`
  const buffer = Buffer.from(await file.arrayBuffer())

  const supabase = createServerSupabaseClient()
  const { error } = await supabase.storage.from(BUCKET).upload(path, buffer, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  })
  if (error) {
    return NextResponse.json({ error: "Upload failed" }, { status: 500 })
  }

  const record = await prisma.communityFile.create({
    data: {
      uploaderId: user.id,
      universityId,
      stream: profile?.stream ?? null,
      title,
      description,
      bucketPath: path,
      size: BigInt(file.size),
      mimeType: file.type || null,
    },
  })

  return NextResponse.json({ id: record.id }, { status: 201 })
}
