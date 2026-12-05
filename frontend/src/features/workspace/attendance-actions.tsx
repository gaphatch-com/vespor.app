import { subjectName, type Slot } from "./model"
import type { Workspace } from "./use-workspace"

export function AttendanceActions({ slot, w }: { slot: Slot; w: Workspace }) {
  return (
    <div className="td-marks">
      {["PRESENT", "ABSENT", "CANCELLED"].map((status) => (
        <button
          key={status}
          className={w.marks[slot.id] === status ? "selected" : ""}
          aria-pressed={w.marks[slot.id] === status}
          disabled={w.busy}
          aria-label={`Mark ${subjectName(w.data, slot.subjectId)} ${status.toLowerCase()}`}
          onClick={() => void w.mark(slot, status)}
        >
          {status[0] + status.slice(1).toLowerCase()}
        </button>
      ))}
    </div>
  )
}
