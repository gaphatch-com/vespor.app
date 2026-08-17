import Link from "next/link"
import { Download, ExternalLink, TriangleAlert } from "lucide-react"
import {
  loadProductStats,
  loadSalesStats,
  loadWaitlistStats,
} from "@/lib/auth/admin-stats"
import {
  BreakdownBars,
  fmt,
  KpiReadout,
  Section,
  WaitlistTable,
} from "@/features/admin/components/ui"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"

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
    <div className="flex flex-col gap-8">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">Live metrics</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <span aria-hidden className="register-rule mt-2 block" />
        </div>
        <StatusLamp tone="live" label="Live" />
      </div>

      {!waitlist.ready ? (
        <div className="cr-boot panel tick-corners flex items-center gap-3 rounded-md p-4 text-sm">
          <TriangleAlert className="h-4 w-4 shrink-0 text-warning" />
          <p>
            The <code>waitlist_entries</code> table doesn&apos;t exist yet — run{" "}
            <code>npm run db:push</code> to create it. Waitlist numbers below
            will show 0 until then.
          </p>
        </div>
      ) : null}

      <Section title="Waitlist">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <KpiReadout
            label="Total signups"
            value={fmt.format(waitlist.total)}
          />
          <KpiReadout
            label="Last 24 hours"
            value={fmt.format(waitlist.last24h)}
          />
          <KpiReadout label="Last 7 days" value={fmt.format(waitlist.last7d)} />
          <KpiReadout
            label="App accounts"
            value={fmt.format(product.users)}
            hint="conversion target once sign-up opens"
          />
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Panel title="By stream">
            <BreakdownBars rows={waitlist.byStream} />
          </Panel>
          <Panel title="Top colleges">
            <BreakdownBars rows={waitlist.topColleges} />
          </Panel>
        </div>
      </Section>

      <Section title="Product usage">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-7">
          <KpiReadout label="Users" value={fmt.format(product.users)} />
          <KpiReadout label="Subjects" value={fmt.format(product.subjects)} />
          <KpiReadout label="Notes" value={fmt.format(product.notes)} />
          <KpiReadout label="Tasks" value={fmt.format(product.tasks)} />
          <KpiReadout label="Files" value={fmt.format(product.files)} />
          <KpiReadout
            label="AI generations"
            value={fmt.format(product.aiGenerations)}
          />
          <KpiReadout
            label="Telegram linked"
            value={fmt.format(product.telegramLinked)}
          />
        </div>
      </Section>

      <Section title="Sales pipeline">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <KpiReadout label="Active Pro" value={fmt.format(sales.activePro)} />
          <KpiReadout
            label="Est. MRR"
            value={`₹${fmt.format(sales.mrr)}`}
            hint="active Pro × ₹99"
          />
          <KpiReadout label="Trialing" value={fmt.format(sales.trialing)} />
          <KpiReadout label="Past due" value={fmt.format(sales.pastDue)} />
          <KpiReadout label="Churned" value={fmt.format(sales.churned)} />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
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
              className="pressable flex items-center justify-between rounded-md border border-border bg-card px-4 py-3 text-sm transition-colors hover:border-primary/40"
            >
              {l.label}
              <ExternalLink className="h-4 w-4 shrink-0 text-muted-foreground" />
            </a>
          ))}
        </div>
      </Section>
    </div>
  )
}
