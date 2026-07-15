"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import confetti from "canvas-confetti"
import { Pause, Play, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { StatusLamp } from "@/components/control/status-lamp"
import { Button } from "@/components/ui/button"
import { useSubjects } from "@/hooks/use-subjects"
import {
  useLogStudySession,
  useStudySessions,
  getTodayMinutes,
} from "@/hooks/use-study-sessions"
import { cn } from "@/lib/utils"

const PRESETS = [15, 25, 50] as const
const BREAK_MINUTES = 5
const RADIUS = 110
const STROKE = 10
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

type Mode = "work" | "break"

function formatTime(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

function fireConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
  confetti({
    particleCount: 90,
    spread: 70,
    startVelocity: 35,
    origin: { y: 0.6 },
    colors: ["#35E0C1", "#5B9DFF", "#FFB020"],
  })
}

export default function FocusPage() {
  const { data: subjects } = useSubjects()
  const { data: sessions } = useStudySessions()
  const logSession = useLogStudySession()

  const [workMinutes, setWorkMinutes] = useState<number>(25)
  const [subjectId, setSubjectId] = useState("")
  const [mode, setMode] = useState<Mode>("work")
  const [secondsLeft, setSecondsLeft] = useState(25 * 60)
  const [running, setRunning] = useState(false)

  const totalSeconds = (mode === "work" ? workMinutes : BREAK_MINUTES) * 60
  const progress = 1 - secondsLeft / totalSeconds
  const dashOffset = CIRCUMFERENCE * (1 - Math.min(1, Math.max(0, progress)))
  const todayMinutes = getTodayMinutes(sessions)

  // Guards re-entrant completion: StrictMode double-invokes effects in dev,
  // and this makes sure a single 0-tick only completes the session once.
  const completingRef = useRef(false)
  // Wall-clock target the current segment ends at. The countdown derives from
  // this rather than counting ticks, so a throttled/backgrounded tab still
  // ends on real time instead of drifting.
  const endTimeRef = useRef(0)

  const completeSession = useCallback(() => {
    if (completingRef.current) return
    completingRef.current = true

    setRunning(false)

    if (mode === "work") {
      logSession.mutate(
        { minutes: workMinutes, subjectId: subjectId || null },
        { onError: () => toast.error("Couldn't log this session. Try again.") }
      )
      toast.success(`Nice work! Logged ${workMinutes} min.`)
      fireConfetti()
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

  useEffect(() => {
    if (!running) return
    // Anchor to wall-clock at the moment the run starts (unless a mid-run
    // hand-off, e.g. work→break, already set the target), then derive the
    // remaining seconds each tick so background throttling can't slow it down.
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
    if (secondsLeft === 0) completeSession()
  }, [secondsLeft, completeSession])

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

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-5">
      {/* Boot header */}
      <div className="cr-boot flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="label-mono text-primary">DEEP WORK // TIMER</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-foreground">
            Focus
          </h1>
        </div>
        <StatusLamp
          tone={running ? (mode === "work" ? "live" : "safe") : "idle"}
          label={running ? (mode === "work" ? "FOCUSING" : "ON BREAK") : "PAUSED"}
        />
      </div>

      <Panel
        title="POMODORO // INSTRUMENT"
        scan={running}
        bodyClassName="flex flex-col items-center gap-6 p-6 sm:p-8"
      >
        <div className="grid-field relative flex h-64 w-64 items-center justify-center">
          <svg viewBox="0 0 240 240" className="h-64 w-64 -rotate-90">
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
              style={{
                filter:
                  mode === "work"
                    ? "drop-shadow(0 0 6px hsl(var(--primary) / 0.6))"
                    : "drop-shadow(0 0 6px hsl(var(--tertiary) / 0.6))",
              }}
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="readout text-glow font-display text-6xl font-bold text-foreground">
              {formatTime(secondsLeft)}
            </span>
            <span className="label-mono mt-1.5">
              {mode === "work" ? "FOCUS" : "BREAK"}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="icon"
            className="h-14 w-14 rounded-full pressable"
            onClick={toggleRunning}
            aria-label={running ? "Pause" : "Start"}
          >
            {running ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="h-6 w-6" />
            )}
          </Button>
          <Button
            size="icon"
            variant="outline"
            className="h-11 w-11 rounded-full pressable"
            onClick={reset}
            aria-label="Reset"
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex w-full flex-col gap-4 border-t border-border pt-5">
          <div className="flex flex-col gap-1.5">
            <span className="label-mono">WORK LENGTH</span>
            <div className="flex gap-2">
              {PRESETS.map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={workMinutes === m ? "default" : "secondary"}
                  disabled={running}
                  onClick={() => selectPreset(m)}
                  className="pressable"
                >
                  {m} min
                </Button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="label-mono">SUBJECT (OPTIONAL)</label>
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="">No subject</option>
              {(subjects ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Panel>

      <Panel bodyClassName="flex items-center justify-between px-5 py-4">
        <span className="label-mono">LOGGED TODAY</span>
        <span className="readout font-display text-2xl font-bold text-foreground">
          {todayMinutes} min
        </span>
      </Panel>
    </div>
  )
}
