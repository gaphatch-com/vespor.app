"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Panel } from "@/components/control/panel"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { MarginMeter } from "@/features/attendance/components/margin-meter"
import { useUpdateSubject, type Subject } from "@/features/subjects/hooks/use-subjects"
import { useAttendanceSummary } from "@/features/attendance/hooks/use-attendance"
import { useMarks } from "@/features/marks/hooks/use-marks"
import {
  SUBJECT_BG,
  SUBJECT_COLOR_KEYS,
  subjectColorKey,
  type SubjectColorKey,
} from "@/lib/subject-colors"
import { cn } from "@/lib/utils"

/**
 * The subject's front page: headline numbers plus identity editing in place.
 * This is SubjectDialog's form ported out of the modal — same fields, same
 * mutation — except color now stores a token key, never hex (contracts §5.3).
 */
export function SubjectOverviewTab({ subject }: { subject: Subject }) {
  const update = useUpdateSubject()
  const { data: summary } = useAttendanceSummary()
  const { data: marks } = useMarks()

  const [name, setName] = useState(subject.name)
  const [code, setCode] = useState(subject.code ?? "")
  const [creditHours, setCreditHours] = useState(
    subject.creditHours != null ? String(subject.creditHours) : ""
  )
  const [color, setColor] = useState<SubjectColorKey>(
    subjectColorKey(subject.color)
  )

  // Re-sync when a save lands — the subjects query refetch hands us fresh
  // props, and stale drafts must not shadow what the server now holds.
  useEffect(() => {
    setName(subject.name)
    setCode(subject.code ?? "")
    setCreditHours(
      subject.creditHours != null ? String(subject.creditHours) : ""
    )
    setColor(subjectColorKey(subject.color))
  }, [subject])

  const parsedCredits = creditHours ? Number(creditHours) : null
  const creditsValid =
    parsedCredits === null ||
    (Number.isFinite(parsedCredits) && parsedCredits >= 0)
  const dirty =
    name.trim() !== subject.name ||
    (code.trim() || null) !== subject.code ||
    parsedCredits !== subject.creditHours ||
    color !== subjectColorKey(subject.color)

  async function onSave() {
    if (!name.trim()) {
      toast.error("Subject name is required")
      return
    }
    if (!creditsValid) {
      toast.error("Credit hours must be a non-negative number")
      return
    }
    try {
      await update.mutateAsync({
        id: subject.id,
        name: name.trim(),
        code: code.trim() || null,
        color,
        creditHours: parsedCredits,
      })
      toast.success("Subject updated")
    } catch {
      toast.error("Couldn't save. Try again.")
    }
  }

  const attRow = summary?.find((r) => r.subjectId === subject.id)
  const marksRow = marks?.subjects.find((r) => r.subject.id === subject.id)
  const graded =
    marksRow?.assessments.filter((a) => a.marksObtained !== null).length ?? 0

  return (
    <div className="flex flex-col gap-4">
      {/* Headline stats — real numbers only, words beside every colour. */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Panel bodyClassName="p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Attendance
          </p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">
            {attRow?.percentage != null
              ? `${Math.round(attRow.percentage)}%`
              : "—"}
          </p>
          <MarginMeter
            percentage={attRow?.percentage ?? null}
            threshold={attRow?.threshold ?? null}
            state={attRow?.state ?? "none"}
            size="sm"
            className="mt-2.5"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">
            {attRow?.margin ?? "No classes counted yet."}
          </p>
        </Panel>
        <Panel bodyClassName="p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Final grade
          </p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">
            {marksRow?.result?.gradeLetter ?? "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {graded} of {marksRow?.assessments.length ?? 0} assessments graded
          </p>
        </Panel>
        <Panel bodyClassName="p-4">
          <p className="text-xs font-medium text-muted-foreground">Credits</p>
          <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-foreground">
            {subject.creditHours ?? "—"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Frozen into GPA at grade entry.
          </p>
        </Panel>
      </div>

      {/* Identity — the dialog's form, living where the subject lives. */}
      <Panel title="Identity" bodyClassName="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="subject-name"
            className="text-xs font-medium text-muted-foreground"
          >
            Name
          </label>
          <Input
            id="subject-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Data Structures"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="subject-code"
              className="text-xs font-medium text-muted-foreground"
            >
              Code
            </label>
            <Input
              id="subject-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CS201"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="subject-credits"
              className="text-xs font-medium text-muted-foreground"
            >
              Credit hours
            </label>
            <Input
              id="subject-credits"
              type="number"
              min="0"
              value={creditHours}
              onChange={(e) => setCreditHours(e.target.value)}
              placeholder="4"
              className="readout"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Color
          </span>
          <div className="flex flex-wrap gap-2.5">
            {SUBJECT_COLOR_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setColor(key)}
                aria-label={`Choose color ${key}`}
                aria-pressed={color === key}
                className={cn(
                  "h-7 w-7 rounded-full transition-shadow",
                  SUBJECT_BG[key],
                  color === key &&
                    "ring-2 ring-ring ring-offset-2 ring-offset-card"
                )}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end border-t border-border pt-3">
          <Button
            size="sm"
            onClick={onSave}
            disabled={!dirty}
            loading={update.isPending}
          >
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </Panel>
    </div>
  )
}
