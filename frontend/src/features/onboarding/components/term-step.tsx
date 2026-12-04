import { Chip, Field, type StepProps } from "./fields"

const RULES = [75, 80, 85, null]

export function TermStep({ draft, set, errors }: StepProps) {
  const term = (next: Partial<StepProps["draft"]["term"]>) =>
    set({ term: { ...draft.term, ...next } })
  return (
    <>
      <h1>How much can you miss?</h1>
      <div
        className="ob-ring"
        style={{ "--pct": draft.attendance ?? 0 } as React.CSSProperties}
        aria-hidden="true"
      >
        <b>{draft.attendance === null ? "Free" : `${draft.attendance}%`}</b>
      </div>
      <div className="ob-chips" role="group" aria-label="Minimum attendance">
        {RULES.map((rule) => (
          <Chip
            key={String(rule)}
            on={draft.attendance === rule}
            onClick={() => set({ attendance: rule })}
          >
            {rule === null ? "No rule" : `${rule}%`}
          </Chip>
        ))}
      </div>
      <Field
        label="Semester number"
        inputMode="numeric"
        value={draft.term.number}
        error={errors.number}
        onChange={(e) => term({ number: e.target.value })}
      />
      <div className="ob-row">
        <Field
          label="Starts"
          type="date"
          value={draft.term.startDate}
          error={errors.startDate}
          onChange={(e) => term({ startDate: e.target.value })}
        />
        <Field
          label="Ends"
          type="date"
          value={draft.term.endDate}
          error={errors.endDate}
          onChange={(e) => term({ endDate: e.target.value })}
        />
      </div>
    </>
  )
}
