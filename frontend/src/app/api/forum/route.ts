import { NextResponse } from "next/server"
import { z } from "zod"
import { prisma } from "@/lib/prisma"
import { getOrCreateCurrentUser, serviceConfigured } from "@/lib/auth/api-auth"
import { checkRateLimit, rateLimitResponse, RATE_LIMITS } from "@/lib/auth/rate-limit"

// GET /api/forum?subjectId=&universityId= — browse Q&A posts. Defaults to the
// caller's own university (like /api/community) so a student's default view
// is their own campus, not a firehose of every university at once.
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
    `${user.id}:forum:read`,
    RATE_LIMITS.read.limit,
    RATE_LIMITS.read.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  const url = new URL(req.url)
  const subjectId = url.searchParams.get("subjectId")?.slice(0, 100) || undefined
  const topic = url.searchParams.get("topic")?.slice(0, 100) || undefined
  // QUESTION is the Q&A tab, SHOWCASE is the board. Anything else is ignored
  // rather than 400'd — an unknown value should not break the page.
  const kindParam = url.searchParams.get("kind")
  const kind = kindParam === "SHOWCASE" ? "SHOWCASE" : "QUESTION"
  let universityId =
    url.searchParams.get("universityId")?.slice(0, 100) || undefined

  if (universityId === undefined) {
    const profile = await prisma.studentProfile.findUnique({
      where: { userId: user.id },
      select: { universityId: true },
    })
    universityId = profile?.universityId ?? undefined
  }

  const posts = await prisma.forumPost.findMany({
    where: {
      kind,
      // Moderator-hidden content disappears from every list.
      hiddenAt: null,
      ...(subjectId ? { subjectId } : {}),
      ...(universityId ? { universityId } : {}),
      ...(topic ? { topics: { some: { topic: { slug: topic } } } } : {}),
    },
    // The board ranks; Q&A stays chronological, which is what you want when
    // you're looking for the newest unanswered question.
    orderBy:
      kind === "SHOWCASE"
        ? [{ score: "desc" }, { createdAt: "desc" }]
        : { createdAt: "desc" },
    take: 100,
    include: {
      author: { select: { name: true } },
      subject: { select: { name: true } },
      _count: { select: { replies: true } },
      topics: { include: { topic: { select: { slug: true, name: true } } } },
      // Only this caller's vote, so the UI can show which arrow is active
      // without leaking anyone else's ballot.
      voteRecords: {
        where: { userId: user.id },
        select: { value: true },
      },
    },
  })

  return NextResponse.json(
    posts.map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      votes: p.votes,
      kind: p.kind,
      tagline: p.tagline,
      url: p.url,
      createdAt: p.createdAt,
      author: p.author?.name ?? "A student",
      subject: p.subject?.name ?? null,
      topics: p.topics.map((t) => ({
        slug: t.topic.slug,
        name: t.topic.name,
      })),
      replyCount: p._count.replies,
      myVote: p.voteRecords[0]?.value ?? 0,
      mine: p.authorId === user.id,
    }))
  )
}

// .strict() rejects any field not listed here.
const PostBody = z
  .object({
    title: z.string().trim().min(1).max(200),
    body: z.string().trim().min(1).max(5000),
    subjectId: z.string().trim().max(100).optional(),
    kind: z.enum(["QUESTION", "SHOWCASE"]).optional(),
    tagline: z.string().trim().max(140).optional(),
    // A showcase link is rendered as an anchor, so restrict the scheme here —
    // `javascript:` in an href is the classic way this becomes XSS.
    url: z
      .string()
      .trim()
      .max(500)
      .url()
      .refine((u) => /^https?:\/\//i.test(u), { message: "http(s) only" })
      .optional(),
    topics: z.array(z.string().trim().min(1).max(40)).max(4).optional(),
  })
  .strict()

/** "Study Tools" → "study-tools". Topics are matched on slug, so two people
 *  typing the same topic differently land on the same one. */
function slugify(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
}

// POST /api/forum — ask a question. universityId auto-set from the author's profile.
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
    `${user.id}:forum:write`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!limit.allowed) return rateLimitResponse(limit)

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const parsed = PostBody.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const body = parsed.data

  if (body.subjectId) {
    const owned = await prisma.subject.findFirst({
      where: { id: body.subjectId, userId: user.id },
      select: { id: true },
    })
    if (!owned) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 })
    }
  }

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: user.id },
    select: { universityId: true },
  })

  const slugs = (body.topics ?? [])
    .map(slugify)
    .filter(Boolean)
    // A post tagged with the same topic twice would violate the PostTopic
    // composite primary key.
    .filter((s, i, arr) => arr.indexOf(s) === i)

  const post = await prisma.$transaction(async (tx) => {
    const created = await tx.forumPost.create({
      data: {
        authorId: user.id,
        title: body.title,
        body: body.body,
        kind: body.kind ?? "QUESTION",
        tagline: body.tagline || null,
        url: body.url || null,
        subjectId: body.subjectId || null,
        universityId: profile?.universityId ?? null,
      },
    })

    for (const slug of slugs) {
      const topic = await tx.topic.upsert({
        where: { slug },
        update: {},
        create: { slug, name: slug.replace(/-/g, " ") },
      })
      await tx.postTopic.create({
        data: { postId: created.id, topicId: topic.id },
      })
    }
    return created
  })

  return NextResponse.json(post, { status: 201 })
}
