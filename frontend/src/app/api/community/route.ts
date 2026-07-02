import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/api-auth"
import { createServerSupabaseClient } from "@/lib/supabase-server"
import { limitsFor } from "@/lib/plan-gate"

const BUCKET = "scholr-files"
// Per-file cap for community uploads (guards against abuse of the shared space).
const MAX_UPLOAD_BYTES = 50 * 1024 * 1024 // 50 MB

// GET /api/community — browse shared files. Optional ?universityId= and ?q=.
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

  const url = new URL(req.url)
  const universityId = url.searchParams.get("universityId") || undefined
  const q = url.searchParams.get("q")?.trim() || undefined

  const files = await prisma.communityFile.findMany({
    where: {
      ...(universityId ? { universityId } : {}),
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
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
  const title = (form.get("title") as string)?.trim()
  const description = (form.get("description") as string)?.trim() || null
  let universityId = (form.get("universityId") as string) || null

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

  // Default to the uploader's own university when not specified.
  if (!universityId) {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { universityId: true },
    })
    universityId = profile?.universityId ?? null
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_")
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
      title,
      description,
      bucketPath: path,
      size: BigInt(file.size),
      mimeType: file.type || null,
    },
  })

  return NextResponse.json({ id: record.id }, { status: 201 })
}
