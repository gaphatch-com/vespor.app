import { removeSubject, type SubjectDraft } from "../draft"
import { Field, type StepProps } from "./fields"

export function SubjectsStep({ draft, set, errors }: StepProps) {
  const edit = (id: string, next: Partial<SubjectDraft>) =>
    set({
      subjects: draft.subjects.map((s) =>
        s.id === id ? { ...s, ...next } : s
      ),
    })
  return (
    <>
      <h1>Your subjects</h1>
      {draft.subjects.map((s, i) => (
        <fieldset className="ob-card" key={s.id}>
          <legend className="ob-sr">Subject {i + 1}</legend>
          <Field
            label="Name"
            maxLength={200}
            value={s.name}
            error={errors[s.id]}
            onChange={(e) => edit(s.id, { name: e.target.value })}
          />
          <div className="ob-row">
            <Field
              label="Code"
              maxLength={50}
              value={s.code}
              onChange={(e) => edit(s.id, { code: e.target.value })}
            />
            <Field
              label="Credits"
              inputMode="numeric"
              value={s.credits}
              error={errors[`${s.id}.credits`]}
              onChange={(e) => edit(s.id, { credits: e.target.value })}
            />
          </div>
          <button
            type="button"
            className="ob-link"
            onClick={() => set(removeSubject(draft, s.id))}
          >
            Remove
          </button>
        </fieldset>
      ))}
      {draft.subjects.length < 30 && (
        <button
          type="button"
          className="ob-add"
          onClick={() =>
            set({
              subjects: [
                ...draft.subjects,
                { id: crypto.randomUUID(), name: "", code: "", credits: "" },
              ],
            })
          }
        >
          + Add subject
        </button>
      )}
      {errors.subjects && <em role="alert">{errors.subjects}</em>}
    </>
  )
}
