import type { InputHTMLAttributes } from "react"
import type { Draft, Errors } from "../draft"

export type StepProps = {
  draft: Draft
  set: (next: Partial<Draft>) => void
  errors: Errors
}

export function Field({
  label,
  error,
  ...input
}: { label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="ob-field">
      <span>{label}</span>
      <input {...input} aria-invalid={error ? true : undefined} />
      {error && <em role="alert">{error}</em>}
    </label>
  )
}

export function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      className="ob-chip"
      aria-pressed={on}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
