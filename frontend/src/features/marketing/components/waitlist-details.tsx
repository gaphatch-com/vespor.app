"use client"

import { UserRound } from "lucide-react"
import { useEffect, useState } from "react"

const LAUNCH_WINDOW_START = Date.parse("2027-01-01T00:00:00+05:30")

export function WaitlistDetails() {
  const [remaining, setRemaining] = useState<number | null>(null)
  const [signups, setSignups] = useState<number | null>(null)

  useEffect(() => {
    const update = () =>
      setRemaining(
        Math.max(0, Math.ceil((LAUNCH_WINDOW_START - Date.now()) / 1000))
      )
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetch("/api/waitlist", { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (Number.isSafeInteger(data?.emailSignups) && data.emailSignups > 0) {
          setSignups(data.emailSignups)
        }
      })
      .catch(() => {
        // The signup form remains available when the count cannot be loaded.
      })
    return () => controller.abort()
  }, [])

  if (remaining === 0 && signups === null) return null

  const units = [
    { label: "Days", value: Math.floor((remaining ?? 0) / 86400) },
    { label: "Hours", value: Math.floor(((remaining ?? 0) % 86400) / 3600) },
    { label: "Minutes", value: Math.floor(((remaining ?? 0) % 3600) / 60) },
  ]

  return (
    <div className="mt-7 text-m-ink-muted">
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
        <span className="inline-flex -space-x-2" aria-hidden="true">
          {["bg-blue-600", "bg-teal-700", "bg-violet-600"].map((color) => (
            <span
              key={color}
              className={`grid size-7 place-items-center rounded-full border-2 border-white text-white ${color}`}
            >
              <UserRound size={13} />
            </span>
          ))}
        </span>
        <p className="text-sm">
          {signups === null
            ? "Early access for students"
            : `${signups.toLocaleString("en-IN")} ${signups === 1 ? "email signup" : "email signups"}`}
        </p>
      </div>
      {remaining !== 0 && (
        <dl
          aria-label="Launch countdown"
          className="mt-5 grid grid-cols-3 divide-x divide-slate-300/70"
        >
          {units.map(({ label, value }) => (
            <div key={label} className="flex flex-col-reverse gap-0.5">
              <dt className="text-xs">{label}</dt>
              <dd className="text-2xl tabular-nums text-m-ink">
                {remaining === null ? "–" : String(value).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
