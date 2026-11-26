import Link from "next/link"
import { Download } from "lucide-react"
import { loadWaitlistStats, STREAM_LABELS } from "@/lib/auth/admin-stats"
import { BreakdownBars, fmt } from "@/features/admin/components/ui"

export const dynamic = "force-dynamic"

const dateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
})

export default async function AdminWaitlistPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; period?: string | string[] }>
}) {
  const params = await searchParams
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 254) : ""
  const period =
    params.period === "day" || params.period === "week" ? params.period : ""
  const waitlist = await loadWaitlistStats(200, {
    email: query,
    since: period
      ? new Date(Date.now() - (period === "day" ? 1 : 7) * 86_400_000)
      : undefined,
  })
  const metrics = [
    ["Total signups", waitlist.total],
    ["Last 24 hours", waitlist.last24h],
    ["Last 7 days", waitlist.last7d],
  ] as const

  return (
    <div className="flex min-w-0 flex-col gap-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl sm:text-5xl">Waitlist</h1>
          <p className="mt-2 text-sm text-m-ink-muted">
            Manage early access registrations.
          </p>
        </div>
        <a
          href="/api/admin/waitlist/export"
          className="inline-flex min-h-11 items-center gap-2 rounded-full bg-m-ink px-5 text-sm font-semibold text-m-bg hover:opacity-85"
        >
          <Download className="size-4" aria-hidden /> Export all CSV
        </a>
      </div>

      {!waitlist.ready && (
        <p
          role="status"
          className="rounded-xl border border-m-line bg-m-surface p-4 text-sm"
        >
          Registration data is temporarily unavailable.
        </p>
      )}

      <dl className="grid grid-cols-3 overflow-hidden rounded-2xl border border-m-line bg-m-surface">
        {metrics.map(([label, value], index) => (
          <div
            key={label}
            className={
              index ? "border-l border-m-line p-3 sm:p-6" : "p-3 sm:p-6"
            }
          >
            <dt className="text-xs text-m-ink-muted sm:text-sm">{label}</dt>
            <dd className="mt-2 text-2xl font-semibold tabular-nums tracking-tight sm:text-4xl">
              {waitlist.ready ? fmt.format(value) : "—"}
            </dd>
          </div>
        ))}
      </dl>

      <section
        aria-labelledby="registrations-heading"
        className="min-w-0 overflow-hidden rounded-2xl border border-m-line"
      >
        <div className="space-y-4 p-4 sm:p-6">
          <h2 id="registrations-heading" className="text-2xl">
            Registrations
          </h2>
          <form
            action="/admin/waitlist"
            method="get"
            className="flex flex-wrap items-end gap-3"
          >
            <label className="min-w-0 flex-1 basis-48 text-sm font-medium">
              Email
              <input
                name="q"
                type="search"
                maxLength={254}
                defaultValue={query}
                placeholder="Search by email"
                className="mt-1 block min-h-11 w-full rounded-full border border-m-line bg-m-surface px-4"
              />
            </label>
            <label className="text-sm font-medium">
              Signup date
              <select
                name="period"
                defaultValue={period}
                className="mt-1 block min-h-11 rounded-full border border-m-line bg-m-surface px-3"
              >
                <option value="">Any time</option>
                <option value="day">Last 24 hours</option>
                <option value="week">Last 7 days</option>
              </select>
            </label>
            <button
              type="submit"
              className="min-h-11 rounded-full border border-m-line px-4 text-sm font-semibold hover:bg-m-surface"
            >
              Apply
            </button>
            {(query || period) && (
              <Link
                href="/admin/waitlist"
                className="inline-flex min-h-11 items-center px-2 text-sm underline underline-offset-4"
              >
                Clear
              </Link>
            )}
          </form>
        </div>
        {waitlist.ready && waitlist.latest.length > 0 ? (
          <ul
            className="divide-y divide-m-line border-t border-m-line"
            aria-label="Recent registrations"
          >
            {waitlist.latest.map((entry) => (
              <li
                key={entry.id}
                className="grid gap-2 px-4 py-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto] md:items-center sm:px-6"
              >
                <div className="min-w-0">
                  <p className="break-all text-sm font-semibold">
                    {entry.email}
                  </p>
                  {(entry.stream || entry.college) && (
                    <p className="mt-1 break-words text-xs text-m-ink-muted">
                      {[
                        entry.stream &&
                          (STREAM_LABELS[entry.stream] ?? "Other"),
                        entry.college,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  )}
                </div>
                <p className="break-words text-xs text-m-ink-muted md:text-sm">
                  {entry.source || "Source unavailable"}
                </p>
                <time
                  dateTime={entry.createdAt.toISOString()}
                  className="text-xs tabular-nums text-m-ink-muted md:text-sm"
                >
                  {dateFormat.format(entry.createdAt)} IST
                </time>
              </li>
            ))}
          </ul>
        ) : waitlist.ready ? (
          <p className="border-t border-m-line p-6 text-sm text-m-ink-muted">
            {query || period
              ? "No registrations match these filters."
              : "No registrations yet."}
          </p>
        ) : null}
        {waitlist.latest.length === 200 && (
          <p className="border-t border-m-line px-6 py-3 text-xs text-m-ink-muted">
            Showing the latest 200 matches.
          </p>
        )}
      </section>

      {waitlist.ready && (
        <div className="grid gap-4 sm:grid-cols-2">
          {(
            [
              ["By stream", waitlist.byStream],
              ["Top colleges", waitlist.topColleges],
            ] as const
          ).map(([label, rows]) => (
            <section
              key={label}
              className="rounded-2xl border border-m-line bg-m-surface p-5"
            >
              <h2 className="mb-4 text-xl">{label}</h2>
              <BreakdownBars rows={rows} />
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
