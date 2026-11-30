import { Pause, Play, RotateCcw, Timer } from "lucide-react"
import { clock } from "./model"

export function TimeTracker({
  remaining,
  running,
  completed,
  busy,
  duration,
  onToggle,
  onReset,
  onSave,
}: {
  remaining: number
  running: boolean
  completed: boolean
  busy: boolean
  duration: number
  onToggle: () => void
  onReset: () => void
  onSave: () => void
}) {
  return (
    <section className="dw-time-tracker" aria-label="Focus time tracker">
      <header>
        <Timer size={19} />
        <h2>Time tracker</h2>
        <span>{completed ? "Complete" : running ? "Focusing" : "Ready"}</span>
      </header>
      <div className="dw-tracker-body">
        <div
          className="dw-tracker-time"
          role="timer"
          aria-label={`${clock(remaining)} remaining`}
        >
          {clock(remaining)}
        </div>
        <div className="dw-tracker-controls">
          <button
            onClick={onToggle}
            disabled={completed}
            aria-label={running ? "Pause focus session" : "Start focus session"}
          >
            {running ? <Pause size={17} /> : <Play size={17} />}
          </button>
          <button onClick={onReset} aria-label="Reset focus session">
            <RotateCcw size={17} />
          </button>
        </div>
      </div>
      {completed && (
        <button className="dw-tracker-save" disabled={busy} onClick={onSave}>
          Save {duration}-minute session
        </button>
      )}
    </section>
  )
}
