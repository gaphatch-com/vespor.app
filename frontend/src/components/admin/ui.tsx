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
import { EmptyState } from "@/components/shared/empty-state"

export const fmt = new Intl.NumberFormat("en-IN")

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
        <h2 className="font-display text-lg font-bold">{title}</h2>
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
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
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
              <TableCell className="text-muted-foreground">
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
    </div>
  )
}
