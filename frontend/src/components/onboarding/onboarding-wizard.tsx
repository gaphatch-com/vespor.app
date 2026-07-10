"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { GraduationCap, Building2, School, Check, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  StreamPicker,
  type StreamValue,
} from "@/components/shared/stream-picker"
import { cn } from "@/lib/utils"

type University = {
  id: string
  name: string
  shortName: string | null
  city: string | null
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

const TOTAL_STEPS = 5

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

  const { data: universities = [] } = useQuery<University[]>({
    queryKey: ["universities"],
    queryFn: async () => {
      const res = await fetch("/api/universities")
      if (!res.ok) return []
      return res.json()
    },
  })

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return universities.slice(0, 6)
    return universities
      .filter((u) =>
        `${u.name} ${u.shortName ?? ""} ${u.city ?? ""}`
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 6)
  }, [universities, search])

  const canProceed = [
    Boolean(mode),
    stream !== null,
    Boolean(universityId) || universityName.trim().length > 0,
    branch.trim().length > 0,
    year !== null,
  ][step]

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
          universityName,
          branch,
          year,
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

        {/* Step 2 — University */}
        {step === 2 && (
          <div className="flex flex-col gap-3">
            <StepHeader
              title="Which college?"
              subtitle="Search or type your university."
            />
            <Input
              placeholder="Search universities…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setUniversityId(null)
                setUniversityName(e.target.value)
              }}
            />
            <div className="flex flex-col gap-1">
              {filtered.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setUniversityId(u.id)
                    setUniversityName(u.name)
                    setSearch(u.shortName ?? u.name)
                  }}
                  className={cn(
                    "flex items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted",
                    universityId === u.id && "bg-primary/5 text-primary"
                  )}
                >
                  <span>
                    {u.name}
                    {u.city ? (
                      <span className="text-muted-foreground"> · {u.city}</span>
                    ) : null}
                  </span>
                  {universityId === u.id && <Check className="h-4 w-4" />}
                </button>
              ))}
              {universities.length === 0 && search.trim().length > 0 && (
                <p className="px-3 py-2 text-xs text-muted-foreground">
                  We&apos;ll use &quot;{search.trim()}&quot;.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Step 3 — Branch */}
        {step === 3 && (
          <div className="flex flex-col gap-3">
            <StepHeader
              title="What do you study?"
              subtitle="Your branch or stream."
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
