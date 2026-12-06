"use client"
import { useEffect, useRef, useState } from "react"
import {
  Check,
  Clock3,
  Flame,
  Leaf,
  Pause,
  Play,
  RotateCcw,
  Wallet,
  CalendarDays,
  ReceiptText,
  Timer,
} from "lucide-react"
import { SignOutButton } from "@clerk/nextjs"
import { DeleteAccountRow } from "./delete-account-row"
import { clock, dayKey, focusRemaining, type Entity } from "./model"
import { TimeTracker } from "./time-tracker"
import { StudyCalendar } from "./study-calendar"
import { monthSpend, weekFocus } from "./dashboard"
import { FocusWeek } from "./today-cards"
import { Tiles } from "./tiles"
import { ThemeSwitch } from "./settings-menu"
import "./pages.css"
import type { Workspace } from "./use-workspace"
import { AddButton, Empty, Panel, PageTitle } from "./components"
export function FocusCard({
  w,
  expanded = false,
  compact = false,
}: {
  w: Workspace
  expanded?: boolean
  compact?: boolean
}) {
  const [duration, setDuration] = useState(25)
  const [remaining, setRemaining] = useState(25 * 60)
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [completed, setCompleted] = useState(false)
  const elapsed = useRef(0)
  useEffect(() => {
    if (!endsAt) return
    function tick() {
      const value = focusRemaining(endsAt!, Date.now())
      setRemaining(value)
      if (value === 0) {
        setEndsAt(null)
        setCompleted(true)
        elapsed.current = duration
      }
    }
    tick()
    const interval = setInterval(tick, 500)
    return () => clearInterval(interval)
  }, [endsAt, duration])
  function reset() {
    setEndsAt(null)
    setRemaining(duration * 60)
    setCompleted(false)
    elapsed.current = 0
  }
  if (compact)
    return (
      <TimeTracker
        remaining={remaining}
        running={endsAt !== null}
        completed={completed}
        busy={w.busy}
        duration={duration}
        onToggle={() => {
          if (endsAt) {
            setRemaining(focusRemaining(endsAt, Date.now()))
            setEndsAt(null)
          } else setEndsAt(Date.now() + remaining * 1000)
        }}
        onReset={reset}
        onSave={() => {
          void w.logFocus(duration).then((saved) => {
            if (saved) reset()
          })
        }}
      />
    )
  return (
    <section className={`dw-focus-card ${expanded ? "expanded" : ""}`}>
      <header>
        <span>
          <Flame size={17} /> FOCUS TIMER
        </span>
        <span className="dw-focus-dot" />
      </header>
      <h2>{expanded ? "Time to focus." : "Start a study session."}</h2>
      <p>
        {completed
          ? "You made time for yourself. Save this session below."
          : "Settle into one task, one session at a time."}
      </p>
      <div
        className="dw-timer"
        role="timer"
        aria-label={`${clock(remaining)} remaining`}
      >
        {clock(remaining)}
      </div>
      {expanded && (
        <div className="dw-duration">
          {[15, 25, 45].map((n) => (
            <button
              key={n}
              className={duration === n ? "selected" : ""}
              disabled={endsAt !== null}
              onClick={() => {
                setDuration(n)
                setRemaining(n * 60)
                setCompleted(false)
              }}
            >
              {n} min
            </button>
          ))}
        </div>
      )}
      <div className="dw-focus-controls">
        <button
          className="dw-focus-start"
          disabled={completed}
          onClick={() => {
            if (endsAt) {
              setRemaining(focusRemaining(endsAt, Date.now()))
              setEndsAt(null)
            } else setEndsAt(Date.now() + remaining * 1000)
          }}
        >
          {endsAt ? <Pause size={16} /> : <Play size={16} />}{" "}
          {endsAt ? "Pause session" : "Start focusing"}
        </button>
        <button
          className="dw-focus-reset"
          aria-label="Reset focus timer"
          onClick={reset}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      {completed && (
        <button
          className="dw-focus-save"
          disabled={w.busy}
          onClick={async () => {
            if (await w.logFocus(duration)) reset()
          }}
        >
          Save {duration}-minute session
        </button>
      )}
      <footer>
        <span className="dw-focus-line" />
        Small sessions add up.
      </footer>
    </section>
  )
}
const rupees = (n: number) =>
  `₹${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
const categoryName = (c: string) =>
  c === "BOOKS_SUPPLIES"
    ? "Stationery"
    : c[0] + c.slice(1).toLowerCase().replaceAll("_", " ")
export function HabitList({ w }: { w: Workspace }) {
  return (
    <div className="dw-habits">
      {w.data.habits.length ? (
        w.data.habits.map((h) => {
          const done = h.logDates.includes(dayKey())
          return (
            <button
              key={h.id}
              aria-pressed={done}
              disabled={w.busy}
              onClick={() => void w.habit(h.id, done)}
            >
              <span className={`dw-checkbox ${done ? "checked" : ""}`}>
                {done && <Check size={12} />}
              </span>
              <span>{h.title}</span>
              <span className="dw-habit-count">{h.logDates.length} days</span>
            </button>
          )
        })
      ) : (
        <Empty>Make space for a small daily habit.</Empty>
      )}
    </div>
  )
}
export function LifeView({
  w,
  add,
}: {
  w: Workspace
  add: (e: Entity) => void
}) {
  const spend = monthSpend(w.data.expenses)
  const habitsDone = w.data.habits.filter((h) =>
    h.logDates.includes(dayKey())
  ).length
  return (
    <>
      <PageTitle
        eyebrow="College is more than coursework"
        title="Life Track"
        description="Small habits. Everyday expenses. More space for you."
        action={<AddButton onClick={() => add("habits")}>Add habit</AddButton>}
      />
      <div className="pg-stack">
        <Tiles
          items={[
            {
              label: "Habits today",
              value: `${habitsDone} / ${w.data.habits.length}`,
              icon: Leaf,
              tone: "mint",
              fill: w.data.habits.length
                ? (habitsDone / w.data.habits.length) * 100
                : 0,
            },
            {
              label: "Spent this month",
              value: rupees(spend.total),
              icon: Wallet,
              tone: "butter",
            },
            {
              label: "Expenses this month",
              value: `${spend.count}`,
              icon: ReceiptText,
              tone: "sky",
            },
          ]}
        />
        <div className="pg-grid">
          <div className="pg-stack">
            <Panel title="Daily rituals" aside={<Leaf size={18} />}>
              <HabitList w={w} />
            </Panel>
            <Panel
              title="Your expense journal"
              aside={
                <button className="dw-link" onClick={() => add("expenses")}>
                  Log an expense +
                </button>
              }
            >
              {w.data.expenses.length ? (
                w.data.expenses.map((e) => (
                  <div className="dw-expense-row" key={e.id}>
                    <span className="dw-class-icon">
                      <Wallet size={17} />
                    </span>
                    <div>
                      <strong>{e.note || categoryName(e.category)}</strong>
                      <small>
                        {categoryName(e.category)} ·{" "}
                        {new Date(e.date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </small>
                    </div>
                    <strong className="dw-push">{rupees(e.amount)}</strong>
                  </div>
                ))
              ) : (
                <Empty>Your expenses will appear here when you log one.</Empty>
              )}
            </Panel>
          </div>
          <Panel title="Spending this month">
            {spend.categories.length ? (
              spend.categories.map((c) => (
                <div className="pg-spend" key={c.category}>
                  <span>{categoryName(c.category)}</span>
                  <strong>{rupees(c.amount)}</strong>
                  <span className="td-bar" aria-hidden="true">
                    <i style={{ width: `${c.percent}%` }} />
                  </span>
                </div>
              ))
            ) : (
              <p className="td-empty">Nothing logged this month.</p>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
export function FocusView({ w }: { w: Workspace }) {
  const total = w.data.sessions.reduce((n, s) => n + s.minutes, 0)
  const week = weekFocus(w.data.sessions)
  return (
    <>
      <PageTitle
        eyebrow="A little time, well spent"
        title="Focus"
        description="Settle into one task. Take a break. Come back a little clearer."
      />
      <div className="pg-grid pg-bento">
        <div className="pg-stack">
          <div className="pg-timer">
            <FocusCard w={w} expanded />
          </div>
          <Tiles
            items={[
              {
                label: "Minutes today",
                value: `${week.find((d) => d.key === dayKey())!.minutes} m`,
                icon: Timer,
                tone: "sky",
              },
              {
                label: "Days studied this week",
                value: `${week.filter((d) => d.minutes > 0).length} / 7`,
                icon: CalendarDays,
                tone: "butter",
              },
              {
                label: "All recorded time",
                value: `${Math.floor(total / 60)}h ${total % 60}m`,
                icon: Clock3,
                tone: "mint",
              },
            ]}
          />
          <FocusWeek w={w} />
        </div>
        <div className="pg-stack pg-rail">
          <StudyCalendar w={w} />
          <Panel title="Recent sessions">
            {w.data.sessions
              .filter((s) => s.minutes > 0)
              .slice(0, 5)
              .map((s, i) => (
                <div className="dw-session-row" key={`${s.date}-${i}`}>
                  <span>
                    <i className="dw-dot" />
                    Focused study
                  </span>
                  <small>
                    {new Date(s.date).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </small>
                  <strong>{s.minutes} min</strong>
                </div>
              ))}
          </Panel>
        </div>
      </div>
      <p className="dw-footnote">
        Keep this page open during a focus session. Background tabs use the
        clock to catch up; closing or navigating away resets an unrecorded
        session.
      </p>
    </>
  )
}
export function SettingsView({ w }: { w: Workspace }) {
  return (
    <>
      <PageTitle
        eyebrow="Make room for your kind of day"
        title="Settings"
        description="A clear view of your data and this desktop build."
      />
      <Panel title="Appearance">
        <ThemeSwitch />
      </Panel>
      <Panel title="Data & account">
        <div className="dw-settings-row">
          <div>
            <h3>
              {w.preview ? "Device-only design preview" : "Connected account"}
            </h3>
            <p>
              {w.preview
                ? "Sample academic data is stored separately in this browser. It is not synced to a student account."
                : "Workspace changes use the existing authenticated APIs. Failed saves are reported rather than shown as successful."}
            </p>
          </div>
        </div>
        <div className="dw-settings-row">
          <div>
            <h3>Your data stays yours</h3>
            <p>
              {w.preview
                ? "Preview file bytes last for the current tab only. Other preview records can persist in browser storage."
                : "Private file access is checked by the server. Registration, trial entitlements and full beta release acceptance remain separate work."}
            </p>
          </div>
        </div>
        <div className="dw-settings-row">
          <div>
            <h3>Trial &amp; academic rules</h3>
            <p>
              No new plan limits or trial benefits are claimed by this
              interface. Confirm your institution&apos;s grading and attendance
              policies.
            </p>
          </div>
        </div>
        {!w.preview && (
          <div className="dw-settings-row">
            <SignOutButton redirectUrl="/sign-in">
              <button className="dw-button secondary">Sign out</button>
            </SignOutButton>
          </div>
        )}
        {!w.preview && <DeleteAccountRow />}
      </Panel>
    </>
  )
}
