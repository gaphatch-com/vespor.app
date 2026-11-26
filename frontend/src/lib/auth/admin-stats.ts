import { prisma } from "@/lib/prisma"

// Query helpers for the founder dashboard. Every query is individually
// guarded so a missing table (pre-db:push) or empty DB degrades to zeros
// instead of taking the page down.

export const STREAM_LABELS: Record<string, string> = {
  ENGINEERING: "Engineering",
  MEDICAL: "Medical",
  COMMERCE: "Commerce",
  OTHER: "Other",
}

async function safe<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch {
    return fallback
  }
}

/**
 * True only when the table genuinely doesn't exist (Prisma P2021).
 * Any other failure (a transient connection drop on cold start, a timeout) must
 * NOT be reported as "run db:push" — that message sent us chasing a missing
 * table that was actually there.
 */
function isMissingTable(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "code" in e &&
    (e as { code?: string }).code === "P2021"
  )
}

function tally(keys: (string | null)[]) {
  const counts = new Map<string, number>()
  for (const k of keys) {
    if (k === null) continue
    counts.set(k, (counts.get(k) || 0) + 1)
  }
  return Array.from(counts, ([label, count]) => ({ label, count })).sort(
    (a, b) => b.count - a.count
  )
}

export async function loadWaitlistStats(
  latestCount = 50,
  filters?: { email: string; since?: Date }
) {
  const now = Date.now()
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000)
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000)

  // `ready` gates the "table doesn't exist" banner, so only a genuine P2021
  // may clear it — a transient error still shows zeros, but no false banner.
  let total = 0
  let ready = true
  try {
    total = await prisma.waitlistEntry.count()
  } catch (e) {
    if (isMissingTable(e)) ready = false
  }

  const [last24h, last7d, streamAndCollege, latest] = await Promise.all([
    safe(0, () =>
      prisma.waitlistEntry.count({ where: { createdAt: { gte: dayAgo } } })
    ),
    safe(0, () =>
      prisma.waitlistEntry.count({ where: { createdAt: { gte: weekAgo } } })
    ),
    safe([] as { stream: string | null; college: string | null }[], () =>
      prisma.waitlistEntry.findMany({ select: { stream: true, college: true } })
    ),
    safe(
      [] as {
        id: string
        email: string
        stream: string | null
        college: string | null
        source: string | null
        createdAt: Date
      }[],
      () =>
        prisma.waitlistEntry.findMany({
          where: filters && {
            email: filters.email
              ? { contains: filters.email, mode: "insensitive" }
              : undefined,
            createdAt: filters.since ? { gte: filters.since } : undefined,
          },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          take: latestCount,
        })
    ),
  ])

  const byStream = tally(
    streamAndCollege.map((e) => e.stream ?? "__unset__")
  ).map((r) => ({
    label: STREAM_LABELS[r.label] || "Not set",
    count: r.count,
  }))
  const topColleges = tally(streamAndCollege.map((e) => e.college)).slice(0, 5)

  return {
    ready,
    total: Math.max(total, 0),
    last24h,
    last7d,
    byStream,
    topColleges,
    latest,
  }
}

export async function loadProductStats() {
  const [users, subjects, notes, tasks, files, aiGenerations, telegramLinked] =
    await Promise.all([
      safe(0, () => prisma.user.count()),
      safe(0, () => prisma.subject.count()),
      safe(0, () => prisma.note.count()),
      safe(0, () => prisma.task.count()),
      safe(0, () => prisma.storageFile.count()),
      safe(0, () => prisma.aiUsageLog.count()),
      safe(0, () =>
        prisma.telegramAccount.count({ where: { verified: true } })
      ),
    ])
  return { users, subjects, notes, tasks, files, aiGenerations, telegramLinked }
}

export async function loadSalesStats() {
  const subs = await safe([] as { status: string; plan: string }[], () =>
    prisma.subscription.findMany({ select: { status: true, plan: true } })
  )
  // Every counter is scoped to PRO, not just `activePro`. Filtering the others
  // on status alone counted a FREE-plan subscription row as pipeline revenue —
  // the same defect fixed in the bridge as BUG-025, which lived on here because
  // that fix deliberately didn't reuse these loaders.
  const isPro = (s: { plan: string }) => s.plan === "PRO"
  const activePro = subs.filter((s) => isPro(s) && s.status === "ACTIVE").length
  const trialing = subs.filter(
    (s) => isPro(s) && s.status === "TRIALING"
  ).length
  const pastDue = subs.filter((s) => isPro(s) && s.status === "PAST_DUE").length
  const churned = subs.filter(
    (s) => isPro(s) && (s.status === "CANCELED" || s.status === "EXPIRED")
  ).length
  return { activePro, trialing, pastDue, churned, mrr: activePro * 99 }
}
