import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/api-auth"
import type { StudentStream, UserMode } from "@prisma/client"

type Body = {
  mode?: string
  stream?: string | null
  universityId?: string | null
  universityName?: string | null
  branch?: string | null
  year?: number | null
  batch?: string | null
}

const MODE_MAP: Record<string, UserMode> = {
  student: "STUDENT",
  teacher: "TEACHER",
  institution: "INSTITUTION_ADMIN",
}

const STREAM_MAP: Record<string, StudentStream> = {
  ENGINEERING: "ENGINEERING",
  MEDICAL: "MEDICAL",
  COMMERCE: "COMMERCE",
  OTHER: "OTHER",
}

// Persists onboarding answers to the user + student_profiles, then the client
// redirects to the dashboard. Requires auth + DB (verified once keys land).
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

  let body: Body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const mode = MODE_MAP[(body.mode ?? "student").toLowerCase()] ?? "STUDENT"

  const stream = body.stream ? STREAM_MAP[body.stream] : undefined
  if (body.stream && !stream) {
    return NextResponse.json({ error: "Invalid stream" }, { status: 400 })
  }

  await prisma.user.update({ where: { id: user.id }, data: { mode } })

  await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: {
      universityId: body.universityId ?? null,
      branch: body.branch ?? null,
      year: body.year ?? null,
      batch: body.batch ?? null,
      // Only overwrite stream when the client sent one — older clients omit it.
      ...(stream ? { stream } : {}),
    },
    create: {
      userId: user.id,
      universityId: body.universityId ?? null,
      branch: body.branch ?? null,
      year: body.year ?? null,
      batch: body.batch ?? null,
      stream: stream ?? null,
    },
  })

  return NextResponse.json({ ok: true })
}
