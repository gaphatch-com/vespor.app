// Shared presentational pieces for the founder dashboard (server-safe).

export const fmt = new Intl.NumberFormat("en-IN")

export function StatTile({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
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
          {entries.map((e) => (
            <tr key={e.id} className="border-b border-border last:border-0">
              <td className="px-4 py-2.5 font-medium">{e.email}</td>
              <td className="px-4 py-2.5 text-muted-foreground">
                {labels[e.stream || ""] || "—"}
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
          {entries.length === 0 ? (
            <tr>
              <td
                colSpan={5}
                className="px-4 py-8 text-center text-muted-foreground"
              >
                No signups yet — share{" "}
                <span className="font-medium text-foreground">/waitlist</span>{" "}
                to get the first ones in.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  )
}
