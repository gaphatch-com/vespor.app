import { STREAMS } from "../draft"
import { Chip, Field, type StepProps } from "./fields"

export function AboutStep({ draft, set, errors }: StepProps) {
  return (
    <>
      <h1>About you</h1>
      <Field
        label="College"
        placeholder="Type your college name"
        maxLength={200}
        value={draft.college}
        onChange={(e) => set({ college: e.target.value })}
      />
      <div className="ob-chips" role="group" aria-label="Stream">
        {STREAMS.map(([value, label]) => (
          <Chip
            key={value}
            on={draft.stream === value}
            onClick={() => set({ stream: draft.stream === value ? "" : value })}
          >
            {label}
          </Chip>
        ))}
      </div>
      <div className="ob-row">
        <Field
          label="Year"
          inputMode="numeric"
          value={draft.year}
          error={errors.year}
          onChange={(e) => set({ year: e.target.value })}
        />
        <Field
          label="Batch"
          placeholder="2025-29"
          maxLength={50}
          value={draft.batch}
          onChange={(e) => set({ batch: e.target.value })}
        />
      </div>
      <Field
        label="Branch"
        maxLength={200}
        value={draft.branch}
        onChange={(e) => set({ branch: e.target.value })}
      />
    </>
  )
}
