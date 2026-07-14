import { ExternalLink } from "lucide-react"
import { loadSalesStats } from "@/lib/admin-stats"
import { fmt, Section } from "@/components/admin/ui"
import { StatCard } from "@/components/shared/stat-card"

export const dynamic = "force-dynamic"

const billingLinks = [
  {
    label: "Stripe dashboard (global cards)",
    href: "https://dashboard.stripe.com",
  },
  {
    label: "Razorpay dashboard (India / UPI)",
    href: "https://dashboard.razorpay.com",
  },
]

export default async function AdminSalesPage() {
  const sales = await loadSalesStats()

  return (
    <>
      <div>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-secondary">
          Founder register · Sales
        </span>
        <h1 className="font-display text-2xl font-extrabold">Sales pipeline</h1>
      </div>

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
      <p className="text-xs text-muted-foreground">
        These are DB-side subscription states (synced by the Stripe/Razorpay
        webhooks). Authoritative revenue, invoices, and payouts live in the
        billing dashboards below. Pricing: ₹99/mo or ₹799/yr.
      </p>

      <Section title="Billing dashboards">
        <div className="grid gap-3 sm:grid-cols-2">
          {billingLinks.map((l) => (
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
