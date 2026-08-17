"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  useCreateAssessment,
  type AssessmentCategory,
  type AssessmentType,
} from "@/features/marks/hooks/use-marks"

const TYPES: { value: AssessmentType; label: string }[] = [
  { value: "ASSIGNMENT", label: "Assignment" },
  { value: "QUIZ", label: "Quiz" },
  { value: "TEST", label: "Test" },
  { value: "MIDTERM", label: "Midterm" },
  { value: "FINAL_EXAM", label: "Final exam" },
  { value: "LAB", label: "Lab" },
  { value: "PROJECT", label: "Project" },
  { value: "PRESENTATION", label: "Presentation" },
]

const SELECT_CLASS =
  "h-9 rounded-md border border-border bg-card px-2 text-sm text-foreground outline-hidden focus:border-primary focus:ring-1 focus:ring-primary"

export function AddAssessmentForm({
  subjectId,
  splitEnabled,
}: {
  subjectId: string
  splitEnabled: boolean
}) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState("")
  const [type, setType] = useState<AssessmentType>("ASSIGNMENT")
  const [category, setCategory] = useState<AssessmentCategory>("INTERNAL")
  const [maxMarks, setMaxMarks] = useState("50")
  const [scored, setScored] = useState("")
  const [when, setWhen] = useState("")

  const create = useCreateAssessment()

  function reset() {
    setTitle("")
    setType("ASSIGNMENT")
    setCategory("INTERNAL")
    setMaxMarks("50")
    setScored("")
    setWhen("")
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const max = Number(maxMarks)
    if (!title.trim()) return toast.error("Give it a title")
    if (!Number.isFinite(max) || max <= 0) {
      return toast.error("Max marks must be above 0")
    }
    const obtained = scored.trim() === "" ? null : Number(scored)
    if (obtained !== null && !Number.isFinite(obtained)) {
      return toast.error("Marks scored must be a number")
    }

    try {
      await create.mutateAsync({
        subjectId,
        title: title.trim(),
        type,
        category,
        maxMarks: max,
        marksObtained: obtained,
        when: when || null,
      })
      reset()
      setOpen(false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not add that")
    }
  }

  if (!open) {
    return (
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="w-full justify-start border border-dashed border-border text-muted-foreground"
      >
        <Plus className="mr-1.5 h-4 w-4" />
        Add assessment
      </Button>
    )
  }

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-2 rounded-md border border-border p-3"
    >
      <Input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Unit test 2"
        aria-label="Assessment title"
        maxLength={200}
      />
      <div className="flex flex-wrap gap-2">
        <select
          aria-label="Type"
          value={type}
          onChange={(e) => setType(e.target.value as AssessmentType)}
          className={SELECT_CLASS}
        >
          {TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>

        {/* Only meaningful once the subject has an internal/external split. */}
        {splitEnabled ? (
          <select
            aria-label="Category"
            value={category}
            onChange={(e) => setCategory(e.target.value as AssessmentCategory)}
            className={SELECT_CLASS}
          >
            <option value="INTERNAL">Internal / CIE</option>
            <option value="EXTERNAL">External / SEE</option>
          </select>
        ) : null}

        <Input
          value={maxMarks}
          onChange={(e) => setMaxMarks(e.target.value)}
          inputMode="decimal"
          aria-label="Max marks"
          placeholder="Out of"
          className="w-24"
        />
        <Input
          value={scored}
          onChange={(e) => setScored(e.target.value)}
          inputMode="decimal"
          aria-label="Marks scored (optional)"
          placeholder="Scored"
          className="w-24"
        />
        <Input
          type="date"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          aria-label="Date (optional)"
          className="w-40"
        />
      </div>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => {
            reset()
            setOpen(false)
          }}
        >
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={create.isPending}>
          {create.isPending ? "Adding…" : "Add"}
        </Button>
      </div>
    </form>
  )
}
