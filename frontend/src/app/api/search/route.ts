import { visibleStorageFile } from "@/lib/files/upload-reservation"
import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { getCurrentUserId, serviceConfigured } from "@/lib/auth/api-auth"
import {
  checkRateLimit,
  rateLimitResponse,
  RATE_LIMITS,
} from "@/lib/auth/rate-limit"

// GET /api/search?q= — one query across everything the student owns.
//
// Every branch below filters by userId. There is no cross-user search and no
// "public" mode: Prisma connects as the postgres role and bypasses RLS, so
// this filter IS the authorization boundary, not a convenience.
//
// Uses `contains` rather than trigram indexes. At current scale a sequential
// scan over a few hundred rows per user is faster than the round trip, and
// adding pg_trgm is a migration away when it stops being true.

const MIN_QUERY = 2
const PER_KIND = 5

export type SearchHit = {
  kind: "subject" | "task" | "note" | "assessment" | "file"
  id: string
  title: string
  subtitle: string | null
  href: string
}

export async function GET(req: Request) {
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
    `${userId}:search:read`,
    RATE_LIMITS.sync.limit,
    RATE_LIMITS.sync.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 100)
  if (q.length < MIN_QUERY) return NextResponse.json([])

  const like = { contains: q, mode: "insensitive" as const }

  const [subjects, tasks, notes, assessments, files] = await Promise.all([
    prisma.subject.findMany({
      where: { userId, OR: [{ name: like }, { code: like }] },
      take: PER_KIND,
      select: { id: true, name: true, code: true },
    }),
    prisma.task.findMany({
      where: { userId, title: like },
      take: PER_KIND,
      orderBy: { dueAt: "asc" },
      select: { id: true, title: true, completed: true },
    }),
    prisma.note.findMany({
      where: { userId, title: like },
      take: PER_KIND,
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, subject: { select: { name: true } } },
    }),
    prisma.assessment.findMany({
      where: { userId, title: like },
      take: PER_KIND,
      select: { id: true, title: true, subject: { select: { name: true } } },
    }),
    prisma.storageFile.findMany({
      where: { userId, name: like, ...visibleStorageFile },
      take: PER_KIND,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true },
    }),
  ])

  const hits: SearchHit[] = [
    ...subjects.map((s) => ({
      kind: "subject" as const,
      id: s.id,
      title: s.name,
      subtitle: s.code,
      href: `/subjects/${s.id}`,
    })),
    ...tasks.map((t) => ({
      kind: "task" as const,
      id: t.id,
      title: t.title,
      subtitle: t.completed ? "Done" : "Open",
      href: "/tasks",
    })),
    ...notes.map((n) => ({
      kind: "note" as const,
      id: n.id,
      title: n.title,
      subtitle: n.subject?.name ?? null,
      href: `/notes/${n.id}`,
    })),
    ...assessments.map((a) => ({
      kind: "assessment" as const,
      id: a.id,
      title: a.title,
      subtitle: a.subject.name,
      href: "/marks",
    })),
    ...files.map((f) => ({
      kind: "file" as const,
      id: f.id,
      title: f.name,
      subtitle: null,
      href: "/files",
    })),
  ]

  return NextResponse.json(hits, {
    headers: { "Cache-Control": "private, max-age=10" },
  })
}
