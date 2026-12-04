import { stepsFor, STREAMS, type Draft, type StepId } from "../draft"

function summary(d: Draft, step: StepId) {
  if (step === "about") {
    const stream = STREAMS.find(([v]) => v === d.stream)?.[1]
    return (
      [d.college, stream, d.year && `year ${d.year}`, d.branch, d.batch]
        .filter(Boolean)
        .join(", ") || "Nothing added"
    )
  }
  if (step === "term") {
    if (d.skipTerm) return "Skipped"
    const rule =
      d.attendance === null ? "no attendance rule" : `${d.attendance}% minimum`
    return `Semester ${d.term.number}, ${d.term.startDate} to ${d.term.endDate}, ${rule}`
  }
  if (step === "subjects") return d.subjects.map((s) => s.name).join(", ")
  if (d.skipTimetable || !d.slots.length) return "Add later in Plan"
  return `${d.slots.length} ${d.slots.length === 1 ? "class" : "classes"}`
}

const TITLES = {
  about: "About you",
  term: "Term and attendance",
  subjects: "Subjects",
  timetable: "Timetable",
} as const

export function ReviewStep({
  draft,
  edit,
  busy,
}: {
  draft: Draft
  edit: (step: StepId) => void
  busy: boolean
}) {
  return (
    <>
      <h1>Check and finish</h1>
      {stepsFor(draft).map((step) =>
        step === "review" ? null : (
          <section className="ob-card" key={step}>
            <header>
              <h2>{TITLES[step]}</h2>
              <button
                type="button"
                className="ob-link"
                disabled={busy}
                onClick={() => edit(step)}
              >
                Edit<span className="ob-sr"> {TITLES[step]}</span>
              </button>
            </header>
            <p>{summary(draft, step)}</p>
          </section>
        )
      )}
    </>
  )
}
