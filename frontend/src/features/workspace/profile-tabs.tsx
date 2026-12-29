"use client"
import { useEffect, useState, type ReactNode } from "react"
import { SignOutButton } from "@clerk/nextjs"
import { DeleteAccountRow } from "./delete-account-row"
import {
  loadPrefs,
  loadProfile,
  savePrefs,
  saveProfile,
  type Prefs,
  type Profile,
} from "./profile-store"

export function Row({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children?: ReactNode
}) {
  return (
    <div className="sd-row">
      <div>
        <h3>{title}</h3>
        {hint && <p>{hint}</p>}
      </div>
      {children}
    </div>
  )
}

const STREAMS = [
  ["ENGINEERING", "Engineering"],
  ["MEDICAL", "Medical"],
  ["COMMERCE", "Commerce"],
  ["OTHER", "Other"],
]
const ZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
]

function useSaved() {
  const [state, setState] = useState<"idle" | "saving" | "saved" | string>(
    "idle"
  )
  return [
    state,
    async (run: () => Promise<void>) => {
      setState("saving")
      try {
        await run()
        setState("saved")
        setTimeout(() => setState("idle"), 2500)
      } catch (e) {
        setState(e instanceof Error ? e.message : "Could not save")
      }
    },
  ] as const
}

function Status({ state }: { state: string }) {
  if (state === "idle") return null
  return (
    <span className="sd-status" role="status">
      {state === "saving" ? "Saving…" : state === "saved" ? "Saved" : state}
    </span>
  )
}

export function AccountTab({
  name,
  preview,
}: {
  name: string
  preview: boolean
}) {
  const [p, setP] = useState<Profile | null>(null)
  const [error, setError] = useState("")
  const [status, run] = useSaved()
  useEffect(() => {
    let live = true
    loadProfile(preview, name)
      .then((v) => live && setP(v))
      .catch(() => live && setError("Could not load your profile."))
    return () => {
      live = false
    }
  }, [preview, name])
  if (error) return <p className="sd-error">{error}</p>
  if (!p) return <p className="sd-muted">Loading…</p>
  const set = (k: keyof Profile) => (v: string) => setP({ ...p, [k]: v })
  const zones = ZONES.includes(p.timezone) ? ZONES : [p.timezone, ...ZONES]
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void run(() => saveProfile(preview, p))
      }}
    >
      <h3 className="sd-title">Profile</h3>
      <Row title="Full name">
        <input
          className="sd-input"
          value={p.name}
          maxLength={100}
          required
          onChange={(e) => set("name")(e.target.value)}
        />
      </Row>
      <Row title="Email" hint="Managed by your sign-in account.">
        <span className="sd-value">
          {preview ? "Local preview" : p.email || "—"}
        </span>
      </Row>

      <h3 className="sd-title">College</h3>
      <Row title="College or university">
        <input
          className="sd-input"
          value={p.universityName}
          maxLength={200}
          placeholder="e.g. NMAM Institute of Technology"
          onChange={(e) => set("universityName")(e.target.value)}
        />
      </Row>
      <Row title="Stream">
        <select
          className="sd-input"
          value={p.stream}
          onChange={(e) => set("stream")(e.target.value)}
        >
          <option value="">Not set</option>
          {STREAMS.map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Row>
      <Row title="Course or branch">
        <input
          className="sd-input"
          value={p.branch}
          maxLength={200}
          placeholder="e.g. Computer Science"
          onChange={(e) => set("branch")(e.target.value)}
        />
      </Row>
      <Row title="Year of study">
        <select
          className="sd-input"
          value={p.year}
          onChange={(e) => set("year")(e.target.value)}
        >
          <option value="">Not set</option>
          {[1, 2, 3, 4, 5, 6].map((y) => (
            <option key={y} value={y}>
              Year {y}
            </option>
          ))}
        </select>
      </Row>
      <Row title="Batch">
        <input
          className="sd-input"
          value={p.batch}
          maxLength={50}
          placeholder="e.g. 2023–2027"
          onChange={(e) => set("batch")(e.target.value)}
        />
      </Row>
      <Row title="Roll or register number">
        <input
          className="sd-input"
          value={p.rollNumber}
          maxLength={50}
          onChange={(e) => set("rollNumber")(e.target.value)}
        />
      </Row>

      <h3 className="sd-title">Preferences</h3>
      <Row
        title="Minimum attendance"
        hint="Your college's rule. It drives the bunk calculator and the status bands."
      >
        <span className="sd-suffix">
          <input
            className="sd-input sd-narrow"
            type="number"
            min={0}
            max={100}
            step={1}
            value={p.minAttendancePct}
            onChange={(e) => set("minAttendancePct")(e.target.value)}
          />
          %
        </span>
      </Row>
      <Row
        title="Timezone"
        hint="Decides when “today” starts and when your digest arrives."
      >
        <select
          className="sd-input"
          value={p.timezone}
          onChange={(e) => set("timezone")(e.target.value)}
        >
          {zones.map((z) => (
            <option key={z} value={z}>
              {z.replace("_", " ")}
            </option>
          ))}
        </select>
      </Row>
      <div className="sd-actions">
        <button className="sd-button primary" disabled={status === "saving"}>
          Save changes
        </button>
        <Status state={status} />
      </div>

      {!preview && (
        <>
          <h3 className="sd-title">Session</h3>
          <Row title="Log out" hint="Sign out of Vespor on this device.">
            <SignOutButton redirectUrl="/sign-in">
              <button type="button" className="sd-button">
                Log out
              </button>
            </SignOutButton>
          </Row>
          <DeleteAccountRow />
        </>
      )}
    </form>
  )
}

function Toggle({
  label,
  hint,
  on,
  onChange,
}: {
  label: string
  hint?: string
  on: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <Row title={label} hint={hint}>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        className={`sd-switch ${on ? "on" : ""}`}
        onClick={() => onChange(!on)}
      />
    </Row>
  )
}

export function NotificationsTab({ preview }: { preview: boolean }) {
  const [prefs, setPrefs] = useState<Prefs | null>(null)
  const [error, setError] = useState("")
  const [status, run] = useSaved()
  useEffect(() => {
    let live = true
    loadPrefs(preview)
      .then((v) => live && setPrefs(v))
      .catch(
        () => live && setError("Could not load your notification settings.")
      )
    return () => {
      live = false
    }
  }, [preview])
  if (error) return <p className="sd-error">{error}</p>
  if (!prefs) return <p className="sd-muted">Loading…</p>
  const update = (patch: Partial<Prefs>) => {
    const next = { ...prefs, ...patch }
    setPrefs(next)
    void run(() => savePrefs(preview, next))
  }
  return (
    <>
      <h3 className="sd-title">Daily digest</h3>
      <Toggle
        label="Daily briefing"
        hint="Your classes, tasks and attendance, once a day."
        on={prefs.digestEnabled}
        onChange={(v) => update({ digestEnabled: v })}
      />
      <Row title="Briefing time" hint="Local time, to the hour.">
        <select
          className="sd-input"
          value={prefs.digestTime.slice(0, 2)}
          disabled={!prefs.digestEnabled}
          onChange={(e) => update({ digestTime: `${e.target.value}:00` })}
        >
          {Array.from({ length: 24 }, (_, h) => {
            const hh = String(h).padStart(2, "0")
            return (
              <option key={hh} value={hh}>
                {hh}:00
              </option>
            )
          })}
        </select>
      </Row>
      <h3 className="sd-title">Alerts</h3>
      <Toggle
        label="Attendance alerts"
        hint="Warn me when a subject drops near the minimum."
        on={prefs.attendanceAlerts}
        onChange={(v) => update({ attendanceAlerts: v })}
      />
      <Toggle
        label="Task reminders"
        hint="Remind me before a task is due."
        on={prefs.taskReminders}
        onChange={(v) => update({ taskReminders: v })}
      />
      <Row title="Remind me before" hint="How early a task reminder arrives.">
        <select
          className="sd-input"
          value={prefs.reminderLeadMinutes}
          disabled={!prefs.taskReminders}
          onChange={(e) =>
            update({ reminderLeadMinutes: Number(e.target.value) })
          }
        >
          {[15, 30, 60, 180, 1440].map((m) => (
            <option key={m} value={m}>
              {m >= 1440
                ? "1 day"
                : m >= 60
                  ? `${m / 60} hour${m > 60 ? "s" : ""}`
                  : `${m} minutes`}
            </option>
          ))}
        </select>
      </Row>
      <h3 className="sd-title">Channels</h3>
      <Toggle
        label="Push notifications"
        on={prefs.pushEnabled}
        onChange={(v) => update({ pushEnabled: v })}
      />
      <Toggle
        label="Email"
        hint="Off by default. Email delivery is not switched on yet."
        on={prefs.emailEnabled}
        onChange={(v) => update({ emailEnabled: v })}
      />
      <div className="sd-actions">
        <Status state={status} />
      </div>
    </>
  )
}
