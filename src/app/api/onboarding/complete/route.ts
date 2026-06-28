import { auth } from "@clerk/nextjs/server"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import type { UserMode } from "@prisma/client"

type Body = {
  mode?: string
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

// Persists onboarding answers to the user + student_profiles, then the client
// redirects to the dashboard. Requires auth + DB (verified once keys land).
export async function POST(req: Request) {
  if (!process.env.CLERK_SECRET_KEY || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ error: "Service not configured" }, { status: 503 })
  }

  const { userId } = await auth()
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  let body: Body
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }

  const mode = MODE_MAP[(body.mode ?? "student").toLowerCase()] ?? "STUDENT"

  const user = await prisma.user.findUnique({ where: { clerkId: userId } })
  if (!user) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  await prisma.user.update({ where: { id: user.id }, data: { mode } })

  await prisma.studentProfile.upsert({
    where: { userId: user.id },
    update: {
      universityId: body.universityId ?? null,
      branch: body.branch ?? null,
      year: body.year ?? null,
      batch: body.batch ?? null,
    },
    create: {
      userId: user.id,
      universityId: body.universityId ?? null,
      branch: body.branch ?? null,
      year: body.year ?? null,
      batch: body.batch ?? null,
    },
  })

  return NextResponse.json({ ok: true })
}
