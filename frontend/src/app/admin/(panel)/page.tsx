import Link from "next/link"
import { Download, ExternalLink, TriangleAlert } from "lucide-react"
import {
  loadProductStats,
  loadSalesStats,
  loadWaitlistStats,
} from "@/lib/admin-stats"
import {
  BreakdownBars,
  fmt,
  Section,
  WaitlistTable,
} from "@/components/admin/ui"
import { StatCard } from "@/components/shared/stat-card"

export const dynamic = "force-dynamic"

const externalLinks = [
  {
    label: "Vercel (deploys, web analytics)",
    href: "https://vercel.com/dashboard",
  },
  {
    label: "Supabase (database, storage)",
    href: "https://supabase.com/dashboard/project/jhzlyipurjooqclnlijk",
  },
  {
    label: "PostHog (product analytics, funnels)",
    href: "https://app.posthog.com",
  },
  { label: "Sentry (errors)", href: "https://sentry.io" },
  { label: "Stripe (global billing)", href: "https://dashboard.stripe.com" },
  {
    label: "Razorpay (India/UPI billing)",
    href: "https://dashboard.razorpay.com",
  },
]

export default async function AdminDashboardPage() {
  const [waitlist, product, sales] = await Promise.all([
    loadWaitlistStats(10),
    loadProductStats(),
    loadSalesStats(),
  ])

  return (
    <>
      <div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-secondary">
          Founder register · Overview
        </span>
        <h1 className="font-display text-2xl font-extrabold tracking-tight">
          Dashboard
        </h1>
        <div className="register-rule mt-3" />
      </div>

      {!waitlist.ready ? (
        <div className="flex items-center gap-3 rounded-xl border border-secondary/40 bg-secondary/10 p-4 text-sm">
          <TriangleAlert className="h-4 w-4 shrink-0 text-secondary" />
          <p>
            The <code>waitlist_entries</code> table doesn&apos;t exist yet — run{" "}
            <code>npm run db:push</code> to create it. Waitlist numbers below
            will show 0 until then.
          </p>
        </div>
      ) : null}

      <Section title="Waitlist">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Total signups" value={fmt.format(waitlist.total)} />
          <StatCard
            label="Last 24 hours"
            value={fmt.format(waitlist.last24h)}
          />
          <StatCard label="Last 7 days" value={fmt.format(waitlist.last7d)} />
          <StatCard
            label="App accounts"
            value={fmt.format(product.users)}
            hint="conversion target once sign-up opens"
          />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="mb-4 text-sm font-semibold">By stream</h3>
            <BreakdownBars rows={waitlist.byStream} />
          </div>
          <div className="rounded-2xl border border-border bg-surface p-5">
            <h3 className="mb-4 text-sm font-semibold">Top colleges</h3>
            <BreakdownBars rows={waitlist.topColleges} />
          </div>
        </div>
      </Section>

      <Section title="Product usage">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-7">
          <StatCard label="Users" value={fmt.format(product.users)} />
          <StatCard label="Subjects" value={fmt.format(product.subjects)} />
          <StatCard label="Notes" value={fmt.format(product.notes)} />
          <StatCard label="Tasks" value={fmt.format(product.tasks)} />
          <StatCard label="Files" value={fmt.format(product.files)} />
          <StatCard
            label="AI generations"
            value={fmt.format(product.aiGenerations)}
          />
          <StatCard
            label="Telegram linked"
            value={fmt.format(product.telegramLinked)}
          />
        </div>
      </Section>

      <Section title="Sales pipeline">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Active Pro" value={fmt.format(sales.activePro)} />
          <StatCard
            label="Est. MRR"
            value={`₹${fmt.format(sales.mrr)}`}
            hint="active Pro × ₹99"
          />
          <StatCard label="Trialing" value={fmt.format(sales.trialing)} />
          <StatCard label="Past due" value={fmt.format(sales.pastDue)} />
          <StatCard label="Churned" value={fmt.format(sales.churned)} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Authoritative revenue lives in Stripe/Razorpay — these are DB-side
          subscription states.
        </p>
      </Section>

      <Section
        title="Latest waitlist signups"
        action={
          <div className="flex items-center gap-3 text-sm">
            <Link
              href="/admin/waitlist"
              className="text-primary hover:underline"
            >
              View all
            </Link>
            <a
              href="/api/admin/waitlist/export"
              className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <Download className="h-4 w-4" /> CSV
            </a>
          </div>
        }
      >
        <WaitlistTable entries={waitlist.latest} />
      </Section>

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
    </>
  )
}
