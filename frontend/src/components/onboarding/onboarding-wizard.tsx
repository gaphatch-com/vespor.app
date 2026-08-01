"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import {
  GraduationCap,
  Building2,
  School,
  Check,
  Loader2,
  Plus,
  X,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { PageSkeleton } from "@/components/shared/async-states"
import {
  StreamPicker,
  type StreamValue,
} from "@/components/shared/stream-picker"
import { CollegePicker } from "@/components/onboarding/college-picker"
import {
  clearDraft,
  draftStorageKey,
  makeEmptyDraft,
  restoreDraft,
  saveDraft,
  STEPS,
  TOTAL_STEPS,
  type DraftSubject,
  type OnboardingDraft,
} from "@/components/onboarding/onboarding-draft"
import { StepRail } from "@/components/onboarding/step-rail"
import { TimetableGrid } from "@/components/onboarding/timetable-grid"
import { fetchDegradable } from "@/lib/degraded"
import {
  listItem,
  listStagger,
  motion,
  motionSafe,
  pageEnter,
  useReducedMotion,
} from "@/lib/motion"
import type { GradeScale } from "@/lib/grade-scales"
import { cn } from "@/lib/utils"

const MODES = [
  {
    id: "student",
    label: "Student",
    desc: "Notes, attendance, AI study tools",
    icon: GraduationCap,
    enabled: true,
  },
  {
    id: "teacher",
    label: "Teacher",
    desc: "Courses & assignments",
    icon: School,
    enabled: false,
  },
  {
    id: "institution",
    label: "Institution",
    desc: "Manage your college",
    icon: Building2,
    enabled: false,
  },
]

const BRANCH_SUGGESTIONS: Record<StreamValue, string[]> = {
  ENGINEERING: ["CSE", "ECE", "EEE", "Mechanical", "Civil", "IT"],
  MEDICAL: ["MBBS", "BDS", "B.Pharm", "Nursing", "Physiotherapy", "BAMS"],
  COMMERCE: ["B.Com", "BBA", "CA", "CS", "CMA"],
  OTHER: ["B.Com", "BBA", "BCA", "Arts", "Science"],
}

const YEARS = [
  { label: "1st", value: 1 },
  { label: "2nd", value: 2 },
  { label: "3rd", value: 3 },
  { label: "4th", value: 4 },
  { label: "PG", value: 5 },
]

const LABEL_TYPES = [
  { value: "semester", label: "Semester" },
  { value: "trimester", label: "Trimester" },
  { value: "quarter", label: "Quarter" },
  { value: "term", label: "Term" },
  { value: "year", label: "Year" },
]

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

export function OnboardingWizard() {
  const router = useRouter()
  const { user, isLoaded } = useUser()
  const reduce = useReducedMotion()

  const [draft, setDraft] = useState<OnboardingDraft>(makeEmptyDraft)
  const [hydrated, setHydrated] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [subjectDraft, setSubjectDraft] = useState<DraftSubject>({
    name: "",
    code: "",
    creditHours: "",
  })

  const storageKey = draftStorageKey(user?.id)

  // RESTORE — once Clerk resolves who this is, pick up their saved draft.
  // Refresh at step 8 no longer costs the student everything.
  useEffect(() => {
    if (!isLoaded || hydrated) return
    const restored = restoreDraft(storageKey)
    if (restored) {
      setDraft(restored)
      if (restored.step > 0) toast.info("Picked up where you left off.")
    }
    setHydrated(true)
  }, [isLoaded, hydrated, storageKey])

  // SAVE — mirror every answer into localStorage as it is given.
  useEffect(() => {
    if (!hydrated) return
    saveDraft(storageKey, draft)
  }, [hydrated, storageKey, draft])

  function patch(p: Partial<OnboardingDraft>) {
    setDraft((d) => ({ ...d, ...p }))
  }

  // Grade scales are only needed from step 5 — prefetch one step ahead.
  const { data: scalesData } = useQuery({
    queryKey: ["grade-scales", "onboarding"],
    queryFn: () => fetchDegradable<GradeScale[]>("/api/grade-scales", []),
    enabled: hydrated && draft.maxStepReached >= 4,
  })
  const scales = scalesData?.data ?? []
  const scalesDegraded = scalesData?.degraded ?? false

  const termName = `${LABEL_TYPES.find((l) => l.value === draft.labelType)?.label ?? "Semester"} ${draft.termNumber}`

  const canProceed = [
    Boolean(draft.mode),
    draft.stream !== null,
    draft.universityName.trim().length > 0,
    draft.branch.trim().length > 0,
    draft.year !== null,
    true, // grading + attendance both have working defaults
    draft.termSkipped ||
      (draft.termStart.length > 0 &&
        draft.termEnd.length > 0 &&
        draft.termEnd > draft.termStart),
    draft.subjects.length > 0,
    true, // a timetable can wait; attendance still works without one
  ][draft.step]

  function goNext() {
    const next = Math.min(TOTAL_STEPS - 1, draft.step + 1)
    patch({ step: next, maxStepReached: Math.max(draft.maxStepReached, next) })
  }

  function goBack() {
    patch({ step: Math.max(0, draft.step - 1) })
  }

  function skipStep() {
    if (draft.step === 6) {
      patch({
        termSkipped: true,
        step: 7,
        maxStepReached: Math.max(draft.maxStepReached, 7),
      })
      return
    }
    if (draft.step === TOTAL_STEPS - 1) {
      void finish()
      return
    }
    goNext()
  }

  function addSubject() {
    const name = subjectDraft.name.trim()
    if (!name) return
    patch({ subjects: [...draft.subjects, { ...subjectDraft, name }] })
    setSubjectDraft({ name: "", code: "", creditHours: "" })
  }

  function removeSubject(index: number) {
    patch({
      subjects: draft.subjects.filter((_, i) => i !== index),
      // Slots point at subjects by position, so re-index them rather than
      // leaving rows attached to whichever subject slid into that slot.
      slots: draft.slots
        .filter((s) => s.subjectIndex !== index)
        .map((s) =>
          s.subjectIndex > index
            ? { ...s, subjectIndex: s.subjectIndex - 1 }
            : s
        ),
    })
  }

  async function finish() {
    setSubmitting(true)
    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: draft.mode,
          stream: draft.stream,
          universityId: draft.universityId,
          universityName: draft.universityName.trim(),
          branch: draft.branch,
          year: draft.year,
          batch: draft.batch.trim() || null,
          gradeScaleId: draft.gradeScaleId,
          minAttendancePct: draft.minAttendancePct,
          ...(draft.termSkipped
            ? {}
            : {
                term: {
                  name: termName,
                  number: draft.termNumber,
                  labelType: draft.labelType,
                  startDate: draft.termStart,
                  endDate: draft.termEnd,
                },
              }),
          subjects: draft.subjects.map((s) => ({
            name: s.name,
            code: s.code.trim() || null,
            creditHours: s.creditHours ? Number(s.creditHours) : null,
          })),
          slots: draft.slots.map((s) => ({
            subjectIndex: s.subjectIndex,
            day: s.day,
            startTime: s.startTime,
            endTime: s.endTime,
            room: s.room.trim() || null,
          })),
        }),
      })
      if (res.status === 503) {
        // Nothing was written — claiming "Saved" here was the old bug. The
        // draft stays in localStorage, so nothing is lost by staying put.
        toast.error(
          "Nothing saved yet — the server isn't connected. Your answers are safe on this device; try again in a bit."
        )
        return
      }
      if (!res.ok) {
        // Surface whatever detail the API gave (its 400s carry real messages
        // like "endTime must be after startTime") instead of a blind retry.
        let detail = "Couldn't save. Please try again."
        try {
          const body = (await res.json()) as { error?: string }
          if (body.error) detail = body.error
        } catch {
          // Non-JSON error body — keep the generic message.
        }
        toast.error(detail)
        return
      }
      clearDraft(storageKey)
      toast.success("You're all set!")
      router.push("/dashboard")
    } catch {
      toast.error("Couldn't save — check your connection and try again.")
    } finally {
      setSubmitting(false)
    }
  }

  if (!hydrated) {
    return (
      <Card className="w-full max-w-3xl">
        <CardContent className="p-6">
          <PageSkeleton rows={3} />
        </CardContent>
      </Card>
    )
  }

  const stepMeta = STEPS[draft.step]
  const skipLabel =
    draft.step === 5
      ? "Skip — use defaults"
      : draft.step === 8
        ? "Skip — finish without it"
        : "Skip for now"
  const showSkip =
    stepMeta.optional &&
    !submitting &&
    (draft.step !== 8 || draft.slots.length === 0) &&
    (draft.step !== 6 || !draft.termSkipped)

  return (
    <div className="flex w-full max-w-3xl flex-col gap-4 md:flex-row md:items-start md:gap-6">
      <StepRail
        current={draft.step}
        maxReached={draft.maxStepReached}
        onJump={(step) => patch({ step })}
      />

      <Card className="w-full min-w-0 flex-1">
        <CardContent className="flex flex-col gap-6 p-6">
          <p className="label-mono -mb-4 hidden md:block">
            Step {draft.step + 1} of {TOTAL_STEPS}
          </p>
          <motion.div
            key={draft.step}
            {...motionSafe(reduce, {
              variants: pageEnter,
              initial: "initial",
              animate: "animate",
            })}
            className="flex flex-col gap-6"
          >
            {/* Step 0 — Mode */}
            {draft.step === 0 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="How will you use Vespor?"
                  subtitle="You can change this later."
                />
                <motion.div
                  className="flex flex-col gap-2"
                  {...motionSafe(reduce, {
                    variants: listStagger,
                    initial: "initial",
                    animate: "animate",
                  })}
                >
                  {MODES.map((m) => {
                    const Icon = m.icon
                    const selected = draft.mode === m.id
                    return (
                      <motion.button
                        key={m.id}
                        type="button"
                        disabled={!m.enabled}
                        onClick={() => m.enabled && patch({ mode: m.id })}
                        {...motionSafe(reduce, { variants: listItem })}
                        className={cn(
                          "flex items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                          selected
                            ? "border-primary bg-primary/5"
                            : "border-border hover:bg-muted",
                          !m.enabled && "cursor-not-allowed opacity-60"
                        )}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                          <Icon className="h-5 w-5 text-foreground" />
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            {m.label}
                            {!m.enabled && (
                              <Badge variant="secondary">Soon</Badge>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {m.desc}
                          </div>
                        </div>
                        {selected && <Check className="h-5 w-5 text-primary" />}
                      </motion.button>
                    )
                  })}
                </motion.div>
              </div>
            )}

            {/* Step 1 — Stream */}
            {draft.step === 1 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="What's your stream?"
                  subtitle="We tailor study tools and the library to your course."
                />
                <StreamPicker
                  value={draft.stream}
                  onSelect={(stream) => patch({ stream })}
                />
              </div>
            )}

            {/* Step 2 — College, typed by the student */}
            {draft.step === 2 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="Which college?"
                  subtitle="Type your college exactly as you'd write it."
                />
                <CollegePicker
                  search={draft.search}
                  universityId={draft.universityId}
                  enabled={hydrated && draft.maxStepReached >= 2}
                  onType={(text) =>
                    patch({
                      search: text,
                      universityId: null,
                      universityName: text,
                    })
                  }
                  onPick={(u) =>
                    patch({
                      universityId: u.id,
                      universityName: u.name,
                      search: u.name,
                    })
                  }
                />
              </div>
            )}

            {/* Step 3 — Branch + batch */}
            {draft.step === 3 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="What do you study?"
                  subtitle="Your branch or course."
                />
                <Input
                  placeholder="e.g. Computer Science"
                  value={draft.branch}
                  onChange={(e) => patch({ branch: e.target.value })}
                />
                <div className="flex flex-wrap gap-2">
                  {BRANCH_SUGGESTIONS[draft.stream ?? "OTHER"].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => patch({ branch: b })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        draft.branch === b
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <div className="flex flex-col gap-2">
                  <label
                    className="text-xs font-medium text-muted-foreground"
                    htmlFor="onboarding-batch"
                  >
                    Batch or section{" "}
                    <span className="text-muted-foreground/70">(optional)</span>
                  </label>
                  <Input
                    id="onboarding-batch"
                    placeholder="e.g. A2 or 2023–27"
                    value={draft.batch}
                    onChange={(e) => patch({ batch: e.target.value })}
                  />
                </div>
              </div>
            )}

            {/* Step 4 — Year */}
            {draft.step === 4 && (
              <div className="flex flex-col gap-3">
                <StepHeader
                  title="Which year?"
                  subtitle="Pick your current year."
                />
                <div className="grid grid-cols-5 gap-2">
                  {YEARS.map((y) => (
                    <button
                      key={y.value}
                      type="button"
                      onClick={() => patch({ year: y.value })}
                      className={cn(
                        "rounded-lg border py-3 text-sm font-semibold transition-colors",
                        draft.year === y.value
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      {y.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Step 5 — Grading + attendance rule */}
            {draft.step === 5 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="How are you graded?"
                  subtitle="Both of these drive your GPA and bunk calculator."
                />
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Grading scale
                  </label>
                  <select
                    className={fieldClass}
                    value={draft.gradeScaleId ?? ""}
                    onChange={(e) =>
                      patch({ gradeScaleId: e.target.value || null })
                    }
                  >
                    <option value="">Pick later</option>
                    {scales.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                  {scalesDegraded && (
                    <p className="text-xs text-muted-foreground">
                      Couldn&rsquo;t load grading scales right now — you can pick
                      one later in Settings.
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-medium text-muted-foreground">
                    Minimum attendance required
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[60, 70, 75, 80, 85].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => patch({ minAttendancePct: pct })}
                        className={cn(
                          "rounded-full border px-3 py-1 text-xs transition-colors",
                          draft.minAttendancePct === pct
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-border text-muted-foreground hover:bg-muted"
                        )}
                      >
                        {pct}%
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => patch({ minAttendancePct: null })}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs transition-colors",
                        draft.minAttendancePct === null
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border text-muted-foreground hover:bg-muted"
                      )}
                    >
                      No rule
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {draft.minAttendancePct === null
                      ? "No attendance requirement — we'll still track classes."
                      : `We'll warn you before you drop below ${draft.minAttendancePct}%.`}
                  </p>
                </div>
              </div>
            )}

            {/* Step 6 — Term */}
            {draft.step === 6 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="Your current term"
                  subtitle="Marks and subjects are grouped under it."
                />
                {draft.termSkipped ? (
                  <div className="flex flex-col gap-3">
                    <p className="text-sm text-muted-foreground">
                      Skipped — subjects will be created without a term. You can
                      add one later from Marks.
                    </p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="self-start"
                      onClick={() => patch({ termSkipped: false })}
                    >
                      Add a term after all
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Called a
                        </label>
                        <select
                          className={fieldClass}
                          value={draft.labelType}
                          onChange={(e) => patch({ labelType: e.target.value })}
                        >
                          {LABEL_TYPES.map((l) => (
                            <option key={l.value} value={l.value}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Number
                        </label>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          className={fieldClass}
                          value={draft.termNumber}
                          onChange={(e) =>
                            patch({
                              termNumber: Math.min(
                                20,
                                Math.max(1, Number(e.target.value) || 1)
                              ),
                            })
                          }
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Starts
                        </label>
                        <input
                          type="date"
                          className={fieldClass}
                          value={draft.termStart}
                          onChange={(e) => patch({ termStart: e.target.value })}
                        />
                      </div>
                      <div className="flex flex-col gap-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Ends
                        </label>
                        <input
                          type="date"
                          className={fieldClass}
                          value={draft.termEnd}
                          onChange={(e) => patch({ termEnd: e.target.value })}
                        />
                      </div>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      This will be saved as <strong>{termName}</strong>.
                    </p>
                  </>
                )}
              </div>
            )}

            {/* Step 7 — Subjects */}
            {draft.step === 7 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="Your subjects"
                  subtitle="Add the ones you're taking this term."
                />
                <div className="grid grid-cols-[1fr_auto_auto_auto] items-end gap-2">
                  <Input
                    placeholder="Subject name"
                    value={subjectDraft.name}
                    onChange={(e) =>
                      setSubjectDraft({ ...subjectDraft, name: e.target.value })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault()
                        addSubject()
                      }
                    }}
                  />
                  <input
                    placeholder="Code"
                    className={cn(fieldClass, "w-20")}
                    value={subjectDraft.code}
                    onChange={(e) =>
                      setSubjectDraft({ ...subjectDraft, code: e.target.value })
                    }
                  />
                  <input
                    placeholder="Cr"
                    type="number"
                    min={0}
                    max={30}
                    className={cn(fieldClass, "w-16")}
                    value={subjectDraft.creditHours}
                    onChange={(e) =>
                      setSubjectDraft({
                        ...subjectDraft,
                        creditHours: e.target.value,
                      })
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    onClick={addSubject}
                    disabled={!subjectDraft.name.trim()}
                    aria-label="Add subject"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {draft.subjects.length > 0 ? (
                  <ul className="flex flex-col gap-1">
                    {draft.subjects.map((s, i) => (
                      <li
                        key={`${s.name}-${i}`}
                        className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                      >
                        <span className="min-w-0 flex-1 truncate text-foreground">
                          {s.name}
                          {s.code ? (
                            <span className="text-muted-foreground">
                              {" "}
                              · {s.code}
                            </span>
                          ) : null}
                        </span>
                        {s.creditHours ? (
                          <span className="text-xs text-muted-foreground">
                            {s.creditHours} cr
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => removeSubject(i)}
                          aria-label={`Remove ${s.name}`}
                          className="text-muted-foreground transition-colors hover:text-destructive"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Add at least one subject — attendance, marks and tasks all
                    hang off these.
                  </p>
                )}
              </div>
            )}

            {/* Step 8 — Timetable paint grid */}
            {draft.step === 8 && (
              <div className="flex flex-col gap-4">
                <StepHeader
                  title="Your weekly timetable"
                  subtitle="Optional — but it's what fills your attendance automatically."
                />
                <TimetableGrid
                  subjects={draft.subjects}
                  slots={draft.slots}
                  onChange={(slots) => patch({ slots })}
                />
              </div>
            )}
          </motion.div>

          {/* Nav */}
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="ghost"
              onClick={goBack}
              disabled={draft.step === 0 || submitting}
            >
              Back
            </Button>
            <div className="flex items-center gap-2">
              {showSkip && (
                <Button
                  variant="ghost"
                  className="text-muted-foreground underline-offset-4 hover:underline"
                  onClick={skipStep}
                >
                  {skipLabel}
                </Button>
              )}
              {draft.step < TOTAL_STEPS - 1 ? (
                <Button onClick={goNext} disabled={!canProceed}>
                  Continue
                </Button>
              ) : (
                <Button
                  onClick={() => void finish()}
                  disabled={!canProceed || submitting}
                >
                  {submitting && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Finish
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

function StepHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <h2 className="font-display text-xl font-extrabold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  )
}
