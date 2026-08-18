"use client"

import Link from "next/link"
import { Circle, CircleCheck } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { ErrorCard } from "@/components/shared/async-states"
import {
  useResumeProfile,
  useResumeEducation,
  useResumeExperience,
  useResumeProjects,
} from "@/features/resume/hooks/use-resume"
import { useSkills } from "@/features/skills/hooks/use-skills"
import { useCertifications } from "@/features/skills/hooks/use-certifications"

const SECTIONS = [
  { key: "profile", label: "Profile", href: "#profile" },
  { key: "education", label: "Education", href: "#education" },
  { key: "experience", label: "Experience", href: "#experience" },
  { key: "projects", label: "Projects", href: "#projects" },
  { key: "skills", label: "Skills", href: "#skills" },
] as const

/**
 * The resume was a scroll of five near-identical form panels with no sense of
 * how much of it was actually done. This reads the same hooks each section
 * already mounts (TanStack Query dedupes by key — no extra network calls) and
 * turns the stack into a checklist: a fraction in the SpendHeadline voice, one
 * sentence naming what's next, and a rail of anchors that double as a table
 * of contents. It never recomputes anything a section doesn't already own.
 */
export function ResumeProgress() {
  const profile = useResumeProfile()
  const education = useResumeEducation()
  const experience = useResumeExperience()
  const projects = useResumeProjects()
  const skills = useSkills()
  const certs = useCertifications()

  const pending =
    profile.isPending ||
    education.isPending ||
    experience.isPending ||
    projects.isPending ||
    skills.isPending ||
    certs.isPending

  if (pending) {
    return <Skeleton className="h-[104px] w-full rounded-xl" />
  }

  // Every tick below is derived from a list length, so one failed feed silently
  // marks a finished section incomplete and drags the completion count down.
  // Better to admit the gap than to invent homework.
  const failed = [profile, education, experience, projects, skills, certs].some(
    (q) => q.isError || q.degraded
  )
  if (failed) {
    return (
      <ErrorCard
        onRetry={() => {
          void profile.refetch()
          void education.refetch()
          void experience.refetch()
          void projects.refetch()
          void skills.refetch()
          void certs.refetch()
        }}
        title="Couldn't load your resume progress"
        body="Nothing has been lost — this is a problem on our side."
      />
    )
  }

  const done: Record<(typeof SECTIONS)[number]["key"], boolean> = {
    profile: Boolean(profile.data?.fullName && profile.data?.email),
    education: (education.data?.length ?? 0) > 0,
    experience: (experience.data?.length ?? 0) > 0,
    projects: (projects.data?.length ?? 0) > 0,
    skills: (skills.data?.length ?? 0) > 0 || (certs.data?.length ?? 0) > 0,
  }

  const doneCount = SECTIONS.filter((s) => done[s.key]).length
  const total = SECTIONS.length
  const nextEmpty = SECTIONS.find((s) => !done[s.key])

  const sentence = !nextEmpty
    ? "Every section has something in it — ready to export."
    : doneCount === 0
      ? `Start with ${nextEmpty.label.toLowerCase()} — it's the first thing anyone reading this sees.`
      : `Add ${nextEmpty.label.toLowerCase()} next to move to ${doneCount + 1} of ${total}.`

  return (
    <div className="panel flex flex-col gap-4 rounded-xl p-5">
      <div className="flex flex-col gap-1.5">
        <p className="font-display text-5xl font-semibold tabular-nums tracking-tight text-foreground">
          {doneCount}
          <span className="text-2xl text-muted-foreground">/{total}</span>
        </p>
        <p className="text-sm text-muted-foreground">{sentence}</p>
      </div>
      <nav aria-label="Resume sections" className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => {
          const isDone = done[s.key]
          return (
            <Link
              key={s.key}
              href={s.href}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-foreground transition-colors duration-150 hover:border-primary/40 hover:bg-muted/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              {isDone ? (
                <CircleCheck
                  aria-hidden
                  className="h-3.5 w-3.5 text-tertiary"
                />
              ) : (
                <Circle
                  aria-hidden
                  className="h-3.5 w-3.5 text-muted-foreground"
                />
              )}
              {s.label}
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
