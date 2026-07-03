import Link from "next/link"
import { redirect } from "next/navigation"
import {
  Download,
  ExternalLink,
  LogOut,
  TriangleAlert,
} from "lucide-react"
import { prisma } from "@/lib/prisma"
import { adminConfigured, isAdminSession } from "@/lib/admin-auth"
import { Button } from "@/components/ui/button"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "Scholr Admin",
  robots: { index: false, follow: false },
}

const fmt = new Intl.NumberFormat("en-IN")

const STREAM_LABELS: Record<string, string> = {
  ENGINEERING: "Engineering",
  MEDICAL: "Medical",
  COMMERCE: "Commerce",
  OTHER: "Other",
}

// Run a query, fall back on error (e.g. table not pushed yet) without
// taking the whole dashboard down.
async function safe<T>(fallback: T, fn: () => Promise<T>): Promise<T> {
  try {
    return await fn()
  } catch {
    return fallback
  }
}

async function loadStats() {
  const now = Date.now()
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000)
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000)

  let waitlistReady = true
  const waitlistTotal = await safe(-1, () => prisma.waitlistEntry.count())
  if (waitlistTotal === -1) waitlistReady = false

  const [
    waitlist24h,
    waitlist7d,
    streamAndCollege,
    latest,
    users,
    subjects,
    notes,
    tasks,
    files,
    aiGenerations,
    whatsappLinked,
    subsByStatus,
  ] = await Promise.all([
    safe(0, () =>
      prisma.waitlistEntry.count({ where: { createdAt: { gte: dayAgo } } })
    ),
    safe(0, () =>
      prisma.waitlistEntry.count({ where: { createdAt: { gte: weekAgo } } })
    ),
    safe([] as { stream: string | null; college: string | null }[], () =>
      prisma.waitlistEntry.findMany({
        select: { stream: true, college: true },
      })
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
          orderBy: { createdAt: "desc" },
          take: 50,
        })
    ),
    safe(0, () => prisma.user.count()),
    safe(0, () => prisma.subject.count()),
    safe(0, () => prisma.note.count()),
    safe(0, () => prisma.task.count()),
    safe(0, () => prisma.storageFile.count()),
    safe(0, () => prisma.aiUsageLog.count()),
    safe(0, () => prisma.whatsappAccount.count({ where: { verified: true } })),
    safe([] as { status: string; plan: string }[], () =>
      prisma.subscription.findMany({ select: { status: true, plan: true } })
    ),
  ])

  const tally = (keys: (string | null)[]) => {
    const counts = new Map<string, number>()
    for (const k of keys) {
      if (k === null) continue
      counts.set(k, (counts.get(k) || 0) + 1)
    }
    return Array.from(counts, ([label, count]) => ({ label, count })).sort(
      (a, b) => b.count - a.count
    )
  }
  const byStream = tally(
    streamAndCollege.map((e) => e.stream ?? "__unset__")
  ).map((r) => ({
    label: STREAM_LABELS[r.label] || "Not set",
    count: r.count,
  }))
  const topColleges = tally(streamAndCollege.map((e) => e.college)).slice(0, 5)

  const activePro = subsByStatus.filter(
    (s) => s.plan === "PRO" && s.status === "ACTIVE"
  ).length
  const trialing = subsByStatus.filter((s) => s.status === "TRIALING").length
  const pastDue = subsByStatus.filter((s) => s.status === "PAST_DUE").length
  const churned = subsByStatus.filter(
    (s) => s.status === "CANCELED" || s.status === "EXPIRED"
  ).length

  return {
    waitlistReady,
    waitlist: {
      total: Math.max(waitlistTotal, 0),
      last24h: waitlist24h,
      last7d: waitlist7d,
      byStream,
      topColleges,
      latest,
    },
    product: {
      users,
      subjects,
      notes,
      tasks,
      files,
      aiGenerations,
      whatsappLinked,
    },
    sales: { activePro, trialing, pastDue, churned, mrr: activePro * 99 },
  }
}

function StatTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-extrabold tabular-nums">
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

function BreakdownBars({
  rows,
}: {
  rows: { label: string; count: number }[]
}) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <div key={r.label} className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground">{r.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-primary/10">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${(r.count / max) * 100}%` }}
            />
          </span>
          <span className="text-right font-medium tabular-nums">
            {fmt.format(r.count)}
          </span>
        </div>
      ))}
      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No data yet.</p>
      ) : null}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

const externalLinks = [
  { label: "Vercel (deploys, web analytics)", href: "https://vercel.com/dashboard" },
  { label: "Supabase (database, storage)", href: "https://supabase.com/dashboard/project/jhzlyipurjooqclnlijk" },
  { label: "PostHog (product analytics, funnels)", href: "https://app.posthog.com" },
  { label: "Sentry (errors)", href: "https://sentry.io" },
  { label: "Stripe (global billing)", href: "https://dashboard.stripe.com" },
  { label: "Razorpay (India/UPI billing)", href: "https://dashboard.razorpay.com" },
]

export default async function AdminPage() {
  if (!adminConfigured()) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-surface px-4 text-foreground">
        <p className="max-w-md text-center text-sm text-muted-foreground">
          Admin access is not configured. Set <code>ADMIN_SECRET</code> in the
          environment to enable this dashboard.
        </p>
      </main>
    )
  }
  if (!isAdminSession()) redirect("/admin/login")

  const stats = await loadStats()
  const streams = stats.waitlist.byStream
  const colleges = stats.waitlist.topColleges

  return (
    <main className="min-h-screen bg-surface text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground">
              S
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">
              Admin
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm">
              <Link href="/">View site</Link>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <a href="/api/admin/waitlist/export">
                <Download className="h-4 w-4" /> Export CSV
              </a>
            </Button>
            <form action="/api/admin/logout" method="post">
              <Button variant="ghost" size="sm" type="submit">
                <LogOut className="h-4 w-4" /> Sign out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
        {!stats.waitlistReady ? (
          <div className="flex items-center gap-3 rounded-xl border border-secondary/40 bg-secondary/10 p-4 text-sm">
            <TriangleAlert className="h-4 w-4 shrink-0 text-secondary" />
            <p>
              The <code>waitlist_entries</code> table doesn&apos;t exist yet —
              run <code>npm run db:push</code> to create it. Waitlist numbers
              below will show 0 until then.
            </p>
          </div>
        ) : null}

        {/* Waitlist */}
        <Section title="Waitlist">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              label="Total signups"
              value={fmt.format(stats.waitlist.total)}
            />
            <StatTile
              label="Last 24 hours"
              value={fmt.format(stats.waitlist.last24h)}
            />
            <StatTile
              label="Last 7 days"
              value={fmt.format(stats.waitlist.last7d)}
            />
            <StatTile
              label="App accounts"
              value={fmt.format(stats.product.users)}
              hint="conversion target once sign-up opens"
            />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="mb-4 text-sm font-semibold">By stream</h3>
              <BreakdownBars rows={streams} />
            </div>
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="mb-4 text-sm font-semibold">Top colleges</h3>
              <BreakdownBars rows={colleges} />
            </div>
          </div>
        </Section>

        {/* Product usage */}
        <Section title="Product usage">
          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-7">
            <StatTile label="Users" value={fmt.format(stats.product.users)} />
            <StatTile
              label="Subjects"
              value={fmt.format(stats.product.subjects)}
            />
            <StatTile label="Notes" value={fmt.format(stats.product.notes)} />
            <StatTile label="Tasks" value={fmt.format(stats.product.tasks)} />
            <StatTile label="Files" value={fmt.format(stats.product.files)} />
            <StatTile
              label="AI generations"
              value={fmt.format(stats.product.aiGenerations)}
            />
            <StatTile
              label="WhatsApp linked"
              value={fmt.format(stats.product.whatsappLinked)}
            />
          </div>
        </Section>

        {/* Sales pipeline */}
        <Section title="Sales pipeline">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatTile
              label="Active Pro"
              value={fmt.format(stats.sales.activePro)}
            />
            <StatTile
              label="Est. MRR"
              value={`₹${fmt.format(stats.sales.mrr)}`}
              hint="active Pro × ₹99"
            />
            <StatTile
              label="Trialing"
              value={fmt.format(stats.sales.trialing)}
            />
            <StatTile
              label="Past due"
              value={fmt.format(stats.sales.pastDue)}
            />
            <StatTile
              label="Churned"
              value={fmt.format(stats.sales.churned)}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Authoritative revenue lives in Stripe/Razorpay — these are DB-side
            subscription states.
          </p>
        </Section>

        {/* Latest signups */}
        <Section title="Latest waitlist signups">
          <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Stream</th>
                  <th className="px-4 py-3 font-medium">College</th>
                  <th className="px-4 py-3 font-medium">Source</th>
                  <th className="px-4 py-3 font-medium">When</th>
                </tr>
              </thead>
              <tbody>
                {stats.waitlist.latest.map((e) => (
                  <tr key={e.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-2.5 font-medium">{e.email}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {STREAM_LABELS[e.stream || ""] || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {e.college || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {e.source || "—"}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">
                      {e.createdAt.toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </td>
                  </tr>
                ))}
                {stats.waitlist.latest.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-muted-foreground"
                    >
                      No signups yet — share {" "}
                      <span className="font-medium text-foreground">
                        /waitlist
                      </span>{" "}
                      to get the first ones in.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </Section>

        {/* External dashboards */}
        <Section title="Deep analytics">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {externalLinks.map((l) => (
              <a
                key={l.href}
                href={l.href}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm transition hover:border-primary/40"
              >
                {l.label}
                <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
              </a>
            ))}
          </div>
        </Section>
      </div>
    </main>
  )
}
