"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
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
import {
  StreamPicker,
  type StreamValue,
} from "@/components/shared/stream-picker"
import type { GradeScale } from "@/lib/grade-scales"
import { cn } from "@/lib/utils"

type University = {
  id: string
  name: string
  shortName: string | null
  city: string | null
}

type DayOfWeek = "MON" | "TUE" | "WED" | "THU" | "FRI" | "SAT" | "SUN"

type DraftSubject = { name: string; code: string; creditHours: string }
type DraftSlot = {
  subjectIndex: number
  day: DayOfWeek
  startTime: string
  endTime: string
}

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

const DAYS: { value: DayOfWeek; label: string }[] = [
  { value: "MON", label: "Mon" },
  { value: "TUE", label: "Tue" },
  { value: "WED", label: "Wed" },
  { value: "THU", label: "Thu" },
  { value: "FRI", label: "Fri" },
  { value: "SAT", label: "Sat" },
  { value: "SUN", label: "Sun" },
]

const TOTAL_STEPS = 9

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10)
}

function defaultTermDates() {
  const start = new Date()
  const end = new Date(start)
  end.setMonth(end.getMonth() + 5)
  return { start: isoDate(start), end: isoDate(end) }
}

export function OnboardingWizard() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [submitting, setSubmitting] = useState(false)

  const [mode, setMode] = useState("student")
  const [stream, setStream] = useState<StreamValue | null>(null)
  const [search, setSearch] = useState("")
  const [universityId, setUniversityId] = useState<string | null>(null)
  const [universityName, setUniversityName] = useState("")
  const [branch, setBranch] = useState("")
  const [year, setYear] = useState<number | null>(null)

  // Setup — the answers that decide whether the app is usable on arrival.
  const [gradeScaleId, setGradeScaleId] = useState<string | null>(null)
  const [minAttendancePct, setMinAttendancePct] = useState<number | null>(75)
  const termDefaults = useMemo(defaultTermDates, [])
  const [labelType, setLabelType] = useState("semester")
  const [termNumber, setTermNumber] = useState(1)
  const [termStart, setTermStart] = useState(termDefaults.start)
  const [termEnd, setTermEnd] = useState(termDefaults.end)
  const [subjects, setSubjects] = useState<DraftSubject[]>([])
  const [draft, setDraft] = useState<DraftSubject>({
    name: "",
    code: "",
    creditHours: "",
  })
  const [slots, setSlots] = useState<DraftSlot[]>([])
  const [slotDraft, setSlotDraft] = useState<DraftSlot>({
    subjectIndex: 0,
    day: "MON",
    startTime: "09:00",
    endTime: "10:00",
  })

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["universities"],
    queryFn: async () => {
      const res = await fetch("/api/universities")
      if (!res.ok) return []
      return res.json()
    },
  })

  const { data: scales = [] } = useQuery<GradeScale[]>({
    queryKey: ["grade-scales", "onboarding"],
    queryFn: async () => {
      const res = await fetch("/api/grade-scales")
      if (!res.ok) return []
      return res.json()
    },
  })

  // Colleges are whatever students have already typed in — a suggestion list,
  // never a required pick. Anyone whose college isn't listed just types it.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return []
    return universities
      .filter((u) =>
        `${u.name} ${u.shortName ?? ""} ${u.city ?? ""}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 5)
  }, [universities, search])

  const termName = `${LABEL_TYPES.find((l) => l.value === labelType)?.label ?? "Semester"} ${termNumber}`

  const canProceed = [
    Boolean(mode),
    stream !== null,
    universityName.trim().length > 0,
    branch.trim().length > 0,
    year !== null,
    true, // grading + attendance both have working defaults
    termStart.length > 0 && termEnd.length > 0 && termEnd > termStart,
    subjects.length > 0,
    true, // a timetable can wait; attendance still works without one
  ][step]

  function addSubject() {
    const name = draft.name.trim()
    if (!name) return
    setSubjects((prev) => [...prev, { ...draft, name }])
    setDraft({ name: "", code: "", creditHours: "" })
  }

  function removeSubject(index: number) {
    setSubjects((prev) => prev.filter((_, i) => i !== index))
    // Slots point at subjects by position, so re-index them rather than
    // leaving rows attached to whichever subject slid into that slot.
    setSlots((prev) =>
      prev
        .filter((s) => s.subjectIndex !== index)
        .map((s) =>
          s.subjectIndex > index
            ? { ...s, subjectIndex: s.subjectIndex - 1 }
            : s
        )
    )
  }

  function addSlot() {
    if (slotDraft.endTime <= slotDraft.startTime) {
      toast.error("The end time has to be after the start time.")
      return
    }
    setSlots((prev) => [...prev, slotDraft])
  }

  async function finish() {
    setSubmitting(true)
    try {
      const res = await fetch("/api/onboarding/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          stream,
          universityId,
          universityName: universityName.trim(),
          branch,
          year,
          gradeScaleId,
          minAttendancePct,
          term: {
            name: termName,
            number: termNumber,
            labelType,
            startDate: termStart,
            endDate: termEnd,
          },
          subjects: subjects.map((s) => ({
            name: s.name,
            code: s.code.trim() || null,
            creditHours: s.creditHours ? Number(s.creditHours) : null,
          })),
          slots,
        }),
      })
      if (res.status === 503) {
        toast.info("Saved — will sync once the database is connected.")
        router.push("/dashboard")
        return
      }
      if (!res.ok) throw new Error()
      toast.success("You're all set!")
      router.push("/dashboard")
    } catch {
      toast.error("Couldn't save. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-lg">
      <CardContent className="flex flex-col gap-6 p-6">
        {/* Progress */}
        <div className="flex items-center gap-2">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors",
                i <= step ? "bg-primary" : "bg-muted"
              )}
            />
          ))}
        </div>

        {/* Step 0 — Mode */}
        {step === 0 && (
          <div className="flex flex-col gap-3">
            <StepHeader
              title="How will you use Vespor?"
              subtitle="You can change this later."
            />
            <div className="flex flex-col gap-2">
              {MODES.map((m) => {
                const Icon = m.icon
                const selected = mode === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    disabled={!m.enabled}
                    onClick={() => m.enabled && setMode(m.id)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors",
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
                        {!m.enabled && <Badge variant="secondary">Soon</Badge>}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {m.desc}
                      </div>
                    </div>
                    {selected && <Check className="h-5 w-5 text-primary" />}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 1 — Stream */}
        {step === 1 && (
          <div className="flex flex-col gap-3">
            <StepHeader
              title="What's your stream?"
              subtitle="We tailor study tools and the library to your course."
            />
            <StreamPicker value={stream} onSelect={setStream} />
          </div>
        )}

        {/* Step 2 — College, typed by the student */}
        {step === 2 && (
          <div className="flex flex-col gap-3">
            <StepHeader
              title="Which college?"
              subtitle="Type your college exactly as you'd write it."
            />
            <Input
              placeholder="e.g. St. Joseph's College, Bengaluru"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setUniversityId(null)
                setUniversityName(e.target.value)
              }}
            />
            {filtered.length > 0 && (
              <div className="flex flex-col gap-1">
                <p className="px-1 text-xs text-muted-foreground">
                  Others have added:
                </p>
                {filtered.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      setUniversityId(u.id)
                      setUniversityName(u.name)
                      setSearch(u.name)
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                      universityId === u.id && "bg-primary/5 text-primary"
                    )}
                  >
                    <span>
                      {u.name}
                      {u.city ? (
                        <span className="text-muted-foreground">
                          {" "}
                          · {u.city}
                        </span>
                      ) : null}
                    </span>
                    {universityId === u.id && <Check className="h-4 w-4" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 3 — Branch */}
        {step === 3 && (
          <div className="flex flex-col gap-3">
            <StepHeader
              title="What do you study?"
              subtitle="Your branch or course."
            />
            <Input
              placeholder="e.g. Computer Science"
              value={branch}
              onChange={(e) => setBranch(e.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {BRANCH_SUGGESTIONS[stream ?? "OTHER"].map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBranch(b)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    branch === b
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  )}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 4 — Year */}
        {step === 4 && (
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
                  onClick={() => setYear(y.value)}
                  className={cn(
                    "rounded-xl border py-3 text-sm font-semibold transition-colors",
                    year === y.value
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
        {step === 5 && (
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
                value={gradeScaleId ?? ""}
                onChange={(e) => setGradeScaleId(e.target.value || null)}
              >
                <option value="">Pick later</option>
                {scales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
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
                    onClick={() => setMinAttendancePct(pct)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition-colors",
                      minAttendancePct === pct
                        ? "border-primary bg-primary/5 text-primary"
                        : "border-border text-muted-foreground hover:bg-muted"
                    )}
                  >
                    {pct}%
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setMinAttendancePct(null)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs transition-colors",
                    minAttendancePct === null
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-muted-foreground hover:bg-muted"
                  )}
                >
                  No rule
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                {minAttendancePct === null
                  ? "No attendance requirement — we'll still track classes."
                  : `We'll warn you before you drop below ${minAttendancePct}%.`}
              </p>
            </div>
          </div>
        )}

        {/* Step 6 — Term */}
        {step === 6 && (
          <div className="flex flex-col gap-4">
            <StepHeader
              title="Your current term"
              subtitle="Marks and subjects are grouped under it."
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-muted-foreground">
                  Called a
                </label>
                <select
                  className={fieldClass}
                  value={labelType}
                  onChange={(e) => setLabelType(e.target.value)}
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
                  value={termNumber}
                  onChange={(e) =>
                    setTermNumber(
                      Math.min(20, Math.max(1, Number(e.target.value) || 1))
                    )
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
                  value={termStart}
                  onChange={(e) => setTermStart(e.target.value)}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-xs font-medium text-muted-foreground">
                  Ends
                </label>
                <input
                  type="date"
                  className={fieldClass}
                  value={termEnd}
                  onChange={(e) => setTermEnd(e.target.value)}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              This will be saved as <strong>{termName}</strong>.
            </p>
          </div>
        )}

        {/* Step 7 — Subjects */}
        {step === 7 && (
          <div className="flex flex-col gap-4">
            <StepHeader
              title="Your subjects"
              subtitle="Add the ones you're taking this term."
            />
            <div className="grid grid-cols-[1fr_auto_auto_auto] items-end gap-2">
              <Input
                placeholder="Subject name"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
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
                value={draft.code}
                onChange={(e) => setDraft({ ...draft, code: e.target.value })}
              />
              <input
                placeholder="Cr"
                type="number"
                min={0}
                max={30}
                className={cn(fieldClass, "w-16")}
                value={draft.creditHours}
                onChange={(e) =>
                  setDraft({ ...draft, creditHours: e.target.value })
                }
              />
              <Button
                type="button"
                size="icon"
                onClick={addSubject}
                disabled={!draft.name.trim()}
                aria-label="Add subject"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {subjects.length > 0 ? (
              <ul className="flex flex-col gap-1">
                {subjects.map((s, i) => (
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
                Add at least one subject — attendance, marks and tasks all hang
                off these.
              </p>
            )}
          </div>
        )}

        {/* Step 8 — Timetable */}
        {step === 8 && (
          <div className="flex flex-col gap-4">
            <StepHeader
              title="Your weekly timetable"
              subtitle="Optional — but it's what fills your attendance automatically."
            />
            <div className="grid grid-cols-[1fr_auto] gap-2">
              <select
                className={fieldClass}
                value={slotDraft.subjectIndex}
                onChange={(e) =>
                  setSlotDraft({
                    ...slotDraft,
                    subjectIndex: Number(e.target.value),
                  })
                }
              >
                {subjects.map((s, i) => (
                  <option key={`${s.name}-${i}`} value={i}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select
                className={fieldClass}
                value={slotDraft.day}
                onChange={(e) =>
                  setSlotDraft({
                    ...slotDraft,
                    day: e.target.value as DayOfWeek,
                  })
                }
              >
                {DAYS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
              <input
                type="time"
                className={fieldClass}
                value={slotDraft.startTime}
                onChange={(e) =>
                  setSlotDraft({ ...slotDraft, startTime: e.target.value })
                }
              />
              <input
                type="time"
                className={fieldClass}
                value={slotDraft.endTime}
                onChange={(e) =>
                  setSlotDraft({ ...slotDraft, endTime: e.target.value })
                }
              />
              <Button
                type="button"
                size="icon"
                onClick={addSlot}
                aria-label="Add class"
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            {slots.length > 0 ? (
              <ul className="flex max-h-48 flex-col gap-1 overflow-y-auto">
                {slots.map((s, i) => (
                  <li
                    key={i}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm"
                  >
                    <span className="min-w-0 flex-1 truncate text-foreground">
                      {subjects[s.subjectIndex]?.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {DAYS.find((d) => d.value === s.day)?.label} ·{" "}
                      {s.startTime}–{s.endTime}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSlots((prev) => prev.filter((_, x) => x !== i))
                      }
                      aria-label="Remove class"
                      className="text-muted-foreground transition-colors hover:text-destructive"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-muted-foreground">
                No classes yet. You can skip this and add them later from the
                Timetable page.
              </p>
            )}
          </div>
        )}

        {/* Nav */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            disabled={step === 0 || submitting}
          >
            Back
          </Button>
          {step < TOTAL_STEPS - 1 ? (
            <Button
              onClick={() => setStep((s) => s + 1)}
              disabled={!canProceed}
            >
              Continue
            </Button>
          ) : (
            <Button onClick={finish} disabled={!canProceed || submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Finish
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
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
