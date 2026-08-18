import { ExternalLink } from "lucide-react"
import { loadSalesStats } from "@/lib/auth/admin-stats"
import { fmt, KpiReadout, Section } from "@/features/admin/components/ui"
import { StatusLamp } from "@/components/control/status-lamp"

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
    <div className="flex flex-col gap-6">
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">Revenue &amp; billing</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Sales pipeline
          </h1>
          <span aria-hidden className="register-rule mt-2 block" />
        </div>
        <StatusLamp tone="live" label="Live" />
      </div>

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
