// Shared presentational pieces for the founder dashboard (server-safe).

import { ClipboardList } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Panel } from "@/components/control/panel"
import { EmptyState } from "@/components/shared/empty-state"

export const fmt = new Intl.NumberFormat("en-IN")

/** A single instrument readout tile — the admin KPI unit (label + big mono
 * number + optional hint), replacing the old flat `StatCard`. */
export function KpiReadout({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div className="panel tick-corners rounded-md px-4 py-3">
      <p className="label-mono">{label}</p>
      <p className="readout mt-1 font-display text-2xl font-bold text-foreground">
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

export function BreakdownBars({
  rows,
}: {
  rows: { label: string; count: number }[]
}) {
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <div className="flex flex-col gap-2.5">
      {rows.map((r) => (
        <div
          key={r.label}
          className="grid grid-cols-[7rem_1fr_3rem] items-center gap-3 text-sm"
        >
          <span className="truncate text-muted-foreground">{r.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-primary/10">
            <span
              className="glow-primary block h-full rounded-full bg-primary"
              style={{ width: `${(r.count / max) * 100}%` }}
            />
          </span>
          <span className="readout text-right font-medium">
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

export function Section({
  title,
  action,
  children,
}: {
  title: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <p className="label-mono text-primary">{title}</p>
        {action}
      </div>
      {children}
    </section>
  )
}

export function WaitlistTable({
  entries,
}: {
  entries: {
    id: string
    email: string
    stream: string | null
    college: string | null
    source: string | null
    createdAt: Date
  }[]
}) {
  const labels: Record<string, string> = {
    ENGINEERING: "Engineering",
    MEDICAL: "Medical",
    COMMERCE: "Commerce",
    OTHER: "Other",
  }
  return (
    <Panel bodyClassName="p-0" scan={entries.length > 0}>
      <Table className="min-w-[640px]">
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Stream</TableHead>
            <TableHead>College</TableHead>
            <TableHead>Source</TableHead>
            <TableHead>When</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((e) => (
            <TableRow key={e.id}>
              <TableCell className="font-medium">{e.email}</TableCell>
              <TableCell className="text-muted-foreground">
                {labels[e.stream || ""] || "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {e.college || "—"}
              </TableCell>
              <TableCell className="text-muted-foreground">
                {e.source || "—"}
              </TableCell>
              <TableCell className="readout text-muted-foreground">
                {e.createdAt.toLocaleString("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              </TableCell>
            </TableRow>
          ))}
          {entries.length === 0 ? (
            <TableRow>
              <TableCell colSpan={5}>
                <EmptyState
                  variant="row"
                  icon={ClipboardList}
                  title="No signups yet"
                  description="Share /waitlist to get the first ones in."
                />
              </TableCell>
            </TableRow>
          ) : null}
        </TableBody>
      </Table>
    </Panel>
  )
}
