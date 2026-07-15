import { Download } from "lucide-react"
import { loadWaitlistStats } from "@/lib/admin-stats"
import {
  BreakdownBars,
  fmt,
  KpiReadout,
  Section,
  WaitlistTable,
} from "@/components/admin/ui"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"

export const dynamic = "force-dynamic"

export default async function AdminWaitlistPage() {
  const waitlist = await loadWaitlistStats(200)

  return (
    <div className="flex flex-col gap-6">
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">VESPOR // FOUNDER CONSOLE</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Waitlist
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <StatusLamp tone="live" label="LIVE" />
          <Button asChild variant="secondary" size="sm" className="pressable">
            <a href="/api/admin/waitlist/export">
              <Download className="h-4 w-4" /> Export CSV
            </a>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiReadout
          label="TOTAL SIGNUPS"
          value={fmt.format(waitlist.total)}
        />
        <KpiReadout
          label="LAST 24 HOURS"
          value={fmt.format(waitlist.last24h)}
        />
        <KpiReadout label="LAST 7 DAYS" value={fmt.format(waitlist.last7d)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="BY STREAM">
          <BreakdownBars rows={waitlist.byStream} />
        </Panel>
        <Panel title="TOP COLLEGES">
          <BreakdownBars rows={waitlist.topColleges} />
        </Panel>
      </div>

      <Section title={`SIGNUPS (LATEST ${waitlist.latest.length})`}>
        <WaitlistTable entries={waitlist.latest} />
      </Section>
    </div>
  )
}
