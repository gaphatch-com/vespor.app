"use client"

import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import {
  useNotificationPrefs,
  useUpdateNotificationPrefs,
  type NotificationPrefs,
} from "@/hooks/use-digest"
import { cn } from "@/lib/utils"

// Digest preferences. DEC-035 specifies an hourly cron that matches each
// user's local clock, which is what makes the hour picker below meaningful.
// The deployed schedule is currently DAILY (`30 1 * * *` = 07:00 IST in
// vercel.json) because Vercel's Hobby plan refuses sub-daily crons and the
// refusal fails the whole deploy. So the picker stores a preference the
// infrastructure does not yet honour — the note under it says so rather than
// letting the UI promise a delivery time it cannot make. Restoring the hourly
// schedule on Pro makes the note removable; vercel.json is out of scope here.

const HOURS = Array.from(
  { length: 24 },
  (_, i) => `${String(i).padStart(2, "0")}:00`
)

function Toggle({
  label,
  hint,
  checked,
  disabled,
  onChange,
}: {
  label: string
  hint?: string
  checked: boolean
  disabled?: boolean
  onChange: (next: boolean) => void
}) {
  return (
    <label
      className={cn(
        "flex cursor-pointer items-start justify-between gap-4 py-2.5",
        disabled && "cursor-not-allowed opacity-60"
      )}
    >
      <span className="min-w-0">
        <span className="block text-sm text-foreground">{label}</span>
        {hint ? (
          <span className="block text-xs text-muted-foreground">{hint}</span>
        ) : null}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-[hsl(var(--primary))]"
      />
    </label>
  )
}

export function DigestPrefs() {
  const {
    data: prefs,
    isPending,
    isError,
    degraded,
    refetch,
  } = useNotificationPrefs()
  const update = useUpdateNotificationPrefs()

  async function save(patch: Partial<NotificationPrefs>) {
    try {
      await update.mutateAsync(patch)
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save")
    }
  }

  if (isPending) {
    return (
      <Panel title="Daily briefing">
        <Skeleton className="h-32 w-full rounded-md" />
      </Panel>
    )
  }

  // A failed prefs fetch must not render as "everything is switched off" —
  // that reads as a setting the student chose.
  if (isError || degraded || !prefs) {
    return (
      <Panel title="Daily briefing">
        <ErrorCard
          onRetry={() => void refetch()}
          title="Couldn't load your briefing settings"
        />
      </Panel>
    )
  }

  return (
    <Panel title="Daily briefing">
      <div className="flex flex-col divide-y divide-border">
        <Toggle
          label="Send me a daily briefing"
          hint="Today's classes, what's due, and any attendance you're close to losing."
          checked={prefs.digestEnabled}
          onChange={(v) => save({ digestEnabled: v })}
        />

        <div className="flex items-center justify-between gap-4 py-2.5">
          <span className="min-w-0">
            <span className="block text-sm text-foreground">Send at</span>
            <span className="block text-xs text-muted-foreground">
              Your local time. Briefings currently go out once each morning —
              we&rsquo;ll honour this hour when per-hour sending is switched on.
            </span>
          </span>
          <select
            aria-label="Briefing hour"
            value={prefs.digestTime}
            disabled={!prefs.digestEnabled}
            onChange={(e) => save({ digestTime: e.target.value })}
            className="h-8 rounded-md border border-border bg-card px-2 text-sm tabular-nums text-foreground outline-none focus:border-primary focus:ring-1 focus:ring-primary disabled:opacity-60"
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>

        <Toggle
          label="Push notification"
          checked={prefs.pushEnabled}
          disabled={!prefs.digestEnabled}
          onChange={(v) => save({ pushEnabled: v })}
        />
        <Toggle
          label="Email"
          hint="Off by default — push and the in-app briefing carry the same thing without filling your inbox."
          checked={prefs.emailEnabled}
          disabled={!prefs.digestEnabled}
          onChange={(v) => save({ emailEnabled: v })}
        />
      </div>

      {prefs.digestEnabled && !prefs.pushEnabled && !prefs.emailEnabled ? (
        <p className="mt-2 text-xs text-caution">
          Both channels are off, so nothing will be sent. The briefing is still
          on the Briefing page.
        </p>
      ) : null}
    </Panel>
  )
}
