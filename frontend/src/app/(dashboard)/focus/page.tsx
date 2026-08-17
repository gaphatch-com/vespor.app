"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import confetti from "canvas-confetti"
import { Pause, Play, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { PageHeader } from "@/components/layout/page-header"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useSubjects } from "@/features/subjects/hooks/use-subjects"
import {
  useLogStudySession,
  useStudySessions,
  getTodayMinutes,
} from "@/features/study/hooks/use-study-sessions"
import {
  AnimatePresence,
  motion,
  tBase,
  tFast,
  useReducedMotion,
} from "@/lib/motion/motion"
import { cn } from "@/lib/utils"

const PRESETS = [15, 25, 50] as const
const BREAK_MINUTES = 5
const RADIUS = 110
const STROKE = 10
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** localStorage slot for the refresh-proof timer (per device, not per user). */
const STORAGE_KEY = "vespor.focus.v1"

type Mode = "work" | "break"

type PersistedTimer = {
  mode: Mode
  workMinutes: number
  subjectId: string
  running: boolean
  secondsLeft: number
  /** Wall-clock ms the running segment ends at; 0 when paused. */
  endTime: number
}

function formatTime(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

function fireConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  // canvas-confetti parses hex only — these mirror the light values of
  // --subject-1/2/3 (see contracts §5.1); update together if the palette moves.
  confetti({
    particleCount: 90,
    spread: 70,
    startVelocity: 35,
    origin: { y: 0.6 },
    colors: ["#C4501F", "#D98324", "#3E8E68"],
  })
}

export default function FocusPage() {
  const { data: subjects } = useSubjects()
  const { data: sessions } = useStudySessions()
  const logSession = useLogStudySession()
  const reduceMotion = useReducedMotion()

  const [workMinutes, setWorkMinutes] = useState<number>(25)
  const [subjectId, setSubjectId] = useState("")
  const [mode, setMode] = useState<Mode>("work")
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  // localStorage restore happens once on mount; the write-through effect is
  // gated on this so the initial render can't clobber a saved session.
  const [hydrated, setHydrated] = useState(false)

  const totalSeconds = (mode === "work" ? workMinutes : BREAK_MINUTES) * 60
  const progress = 1 - secondsLeft / totalSeconds
  const dashOffset = CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)))
  const todayMinutes = getTodayMinutes(sessions)
  const subjectName = (subjects ?? []).find((s) => s.id === subjectId)?.name

  // Guards re-entrant completion: StrictMode double-invokes effects in dev,
  // and this makes sure a single 0-tick only completes the session once.
  const completingRef = useRef(false)
  // Wall-clock target the current segment ends at. The countdown derives from
  // this rather than counting ticks, so a throttled/backgrounded tab still
  // ends on real time instead of drifting.
  const endTimeRef = useRef(0)
  // ?autostart=1 is honored exactly once per mount.
  const autostartRef = useRef(false)

  const completeSession = useCallback(() => {
    if (completingRef.current) return
    completingRef.current = true

    setRunning(false)

    if (mode === "work") {
      // Celebration fires ONLY after the POST resolves (spec §6) — a failed
      // log must never toast success or throw confetti.
      logSession.mutate(
        { minutes: workMinutes, subjectId: subjectId || null },
        {
          onSuccess: () => {
            toast.success(`Nice work! Logged ${workMinutes} min.`)
            fireConfetti()
          },
          onError: () => toast.error("Couldn't log this session. Try again."),
        }
      )
      setMode("break")
      setSecondsLeft(BREAK_MINUTES * 60)
      // Running stays true across the work→break hand-off, so the live
      // interval won't re-anchor on its own — point it at the break's end.
      endTimeRef.current = Date.now() + BREAK_MINUTES * 60 * 1000
      setRunning(true)
    } else {
      toast("Break's over — ready for another round?")
      setMode("work")
      setSecondsLeft(workMinutes * 60)
    }

    completingRef.current = false
  }, [mode, workMinutes, subjectId, logSession])

  // ── Refresh-proof timer: restore once on mount (spec §6) ───────────────
  useEffect(() => {
    let saved: PersistedTimer | null = null
    try {
      saved = JSON.parse(
        localStorage.getItem(STORAGE_KEY) ?? "null"
      ) as PersistedTimer | null
    } catch {
      saved = null
    }
    if (saved) {
      setMode(saved.mode)
      setWorkMinutes(saved.workMinutes)
      setSubjectId(saved.subjectId)
      if (saved.running && saved.endTime > Date.now()) {
        // Mid-run refresh: re-anchor to the saved wall-clock end.
        endTimeRef.current = saved.endTime
        setSecondsLeft(
          Math.max(0, Math.round((saved.endTime - Date.now()) / 1000))
        )
        setRunning(true)
      } else if (saved.running && saved.endTime <= Date.now()) {
        // The segment finished while the tab was gone — the zero-tick effect
        // below completes it (logs the work, rolls to the next segment).
        setSecondsLeft(0)
      } else {
        setSecondsLeft(saved.secondsLeft)
      }
    }
    setHydrated(true)
  }, [])

  // ── Write-through persistence ──────────────────────────────────────────
  useEffect(() => {
    if (!hydrated) return
    const snapshot: PersistedTimer = {
      mode,
      workMinutes,
      subjectId,
      running,
      secondsLeft,
      endTime: running ? endTimeRef.current : 0,
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
    } catch {
      // Storage may be full or blocked — persistence is best-effort.
    }
    // secondsLeft is deliberately NOT a dependency: while running, endTime is
    // the source of truth (persisting 4×/s adds nothing), and every pause or
    // reset flips `running`, which re-snapshots the frozen secondsLeft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, mode, workMinutes, subjectId, running])

  // ── /focus?autostart=1 (⌘K "Start focus session", Study hub CTA) ───────
  // Read via window.location so no Suspense boundary is needed; honored once,
  // after restore, so it resumes a saved segment rather than clobbering it.
  useEffect(() => {
    if (!hydrated || autostartRef.current) return
    autostartRef.current = true
    const params = new URLSearchParams(window.location.search)
    if (params.get("autostart") === "1") setRunning(true)
  }, [hydrated])

  useEffect(() => {
    if (!running) return
    // Anchor to wall-clock at the moment the run starts (unless a mid-run
    // hand-off, e.g. work→break or a restored session, already set the
    // target), then derive the remaining seconds each tick so background
    // throttling can't slow it down.
    if (endTimeRef.current <= Date.now()) {
      endTimeRef.current = Date.now() + secondsLeft * 1000
    }
    const id = setInterval(() => {
      const remaining = Math.max(
        0,
        Math.round((endTimeRef.current - Date.now()) / 1000)
      )
      setSecondsLeft(remaining)
    }, 250)
    return () => clearInterval(id)
    // secondsLeft is intentionally snapshotted only at run-start, not tracked.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running])

  useEffect(() => {
    if (hydrated && secondsLeft === 0) completeSession()
  }, [hydrated, secondsLeft, completeSession])

  function selectPreset(minutes: number) {
    if (running) return
    setWorkMinutes(minutes)
    if (mode === "work") setSecondsLeft(minutes * 60)
  }

  function toggleRunning() {
    // Pausing clears the target so resume re-anchors from the frozen seconds
    // (otherwise a paused stretch would be silently counted against the timer).
    if (running) endTimeRef.current = 0
    setRunning((r) => !r)
  }

  function reset() {
    setRunning(false)
    endTimeRef.current = 0
    setSecondsLeft(totalSeconds)
  }

  // The setup controls (work length, subject) only matter before a session
  // starts — once it's running, the page's one job is to be read at a
  // glance from across a room. Folding the form away rather than shrinking
  // it is the design move: an idle timer is a dial you configure, a running
  // timer is an instrument you glance at.
  const setup = (
    <div className="flex w-full flex-col gap-5 border-t border-border pt-6">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          Work length
        </span>
        <div className="flex gap-2">
          {PRESETS.map((m) => (
            <Button
              key={m}
              type="button"
              size="sm"
              variant={workMinutes === m ? "default" : "secondary"}
              onClick={() => selectPreset(m)}
              className="flex-1"
            >
              {m} min
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-medium text-muted-foreground">
          Subject (optional)
        </label>
        <Select
          value={subjectId || "none"}
          onValueChange={(v) => setSubjectId(v === "none" ? "" : v)}
        >
          <SelectTrigger>
            <SelectValue placeholder="No subject" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">No subject</SelectItem>
            {(subjects ?? []).map((s) => (
              <SelectItem key={s.id} value={s.id}>
                {s.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <PageHeader
        eyebrow="Study · Focus"
        title="Focus"
        accent="deeply"
        subtitle="A quiet timer for deep work — it survives a refresh."
        actions={
          <StatusLamp
            tone={running ? (mode === "work" ? "live" : "safe") : "idle"}
            label={
              running ? (mode === "work" ? "Focusing" : "On break") : "Paused"
            }
          />
        }
      />

      {/* The instrument face — no title chrome, so it reads as a dial rather
          than a form section. */}
      <Panel bodyClassName="flex flex-col items-center gap-7 p-7 sm:p-10">
        <span className="label-mono uppercase tracking-[0.14em]">
          {mode === "work" ? "Focus block" : "Short break"}
        </span>

        <div className="relative flex h-64 w-64 items-center justify-center sm:h-80 sm:w-80">
          <svg viewBox="0 0 240 240" className="h-full w-full -rotate-90">
            <circle
              cx={120}
              cy={120}
              r={RADIUS}
              strokeWidth={STROKE}
              className="fill-none stroke-border"
            />
            <circle
              cx={120}
              cy={120}
              r={RADIUS}
              strokeWidth={STROKE}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className={cn(
                "fill-none transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none",
                mode === "work" ? "stroke-primary" : "stroke-tertiary"
              )}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="readout font-display text-6xl font-semibold tracking-tight text-foreground sm:text-7xl">
              {formatTime(secondsLeft)}
            </span>
            {mode === "work" && subjectName ? (
              <span className="mt-3 rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                {subjectName}
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Button
            size="icon"
            className="h-16 w-16 rounded-full"
            onClick={toggleRunning}
            aria-label={running ? "Pause" : "Start"}
          >
            {running ? (
              <Pause className="h-7 w-7" />
            ) : (
              <Play className="h-7 w-7" />
            )}
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="h-12 w-12 rounded-full"
            onClick={reset}
            aria-label="Reset"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        {reduceMotion ? (
          !running ? (
            setup
          ) : null
        ) : (
          <AnimatePresence initial={false}>
            {!running ? (
              <motion.div
                key="setup"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto", transition: tBase }}
                exit={{ opacity: 0, height: 0, transition: tFast }}
                className="w-full overflow-hidden"
              >
                {setup}
              </motion.div>
            ) : null}
          </AnimatePresence>
        )}
      </Panel>

      <Panel bodyClassName="flex items-center justify-between px-5 py-4">
        <span className="text-xs font-medium text-muted-foreground">
          Logged today
        </span>
        <span className="readout font-display text-2xl font-semibold text-foreground">
          {todayMinutes} min
        </span>
      </Panel>
    </div>
  )
}
