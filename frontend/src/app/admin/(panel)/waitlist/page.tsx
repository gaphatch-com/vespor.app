import { Download } from "lucide-react"
import { loadWaitlistStats } from "@/lib/admin-stats"
import {
  BreakdownBars,
  fmt,
  Section,
  StatTile,
  WaitlistTable,
} from "@/components/admin/ui"
import { Button } from "@/components/ui/button"

export const dynamic = "force-dynamic"

export default async function AdminWaitlistPage() {
  const waitlist = await loadWaitlistStats(200)

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold">Waitlist</h1>
        <Button asChild variant="secondary" size="sm">
          <a href="/api/admin/waitlist/export">
            <Download className="h-4 w-4" /> Export CSV
          </a>
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatTile label="Total signups" value={fmt.format(waitlist.total)} />
        <StatTile label="Last 24 hours" value={fmt.format(waitlist.last24h)} />
        <StatTile label="Last 7 days" value={fmt.format(waitlist.last7d)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <h3 className="mb-4 text-sm font-semibold">By stream</h3>
          <BreakdownBars rows={waitlist.byStream} />
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <h3 className="mb-4 text-sm font-semibold">Top colleges</h3>
          <BreakdownBars rows={waitlist.topColleges} />
        </div>
      </div>

      <Section title={`Signups (latest ${waitlist.latest.length})`}>
        <WaitlistTable entries={waitlist.latest} />
      </Section>
    </>
  )
}
