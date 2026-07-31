"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { useUser } from "@clerk/nextjs"
import { GraduationCap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { fetchDegradable } from "@/lib/degraded"
import { useSubjects } from "@/hooks/use-subjects"

type Semester = { id: string }

const DISMISS_KEY = "vespor:setup-invite-dismissed"

/**
 * Abandon recovery. Mounted unconditionally on /dashboard (by Plan 02): when
 * the account has zero subjects AND no semester, onboarding was abandoned —
 * the only other way into /onboarding is Clerk's after-sign-up redirect, so
 * this full-screen invite is the way back. Renders null in every other case,
 * including loading/degraded (an outage must never nag a set-up user).
 */
export function FinishSetupInvite() {
  const { user } = useUser()
  const subjectsQuery = useSubjects()
  const semestersQuery = useQuery({
    queryKey: ["semesters", user?.id],
    queryFn: () => fetchDegradable<Semester[]>("/api/semesters", []),
    staleTime: 60 * 1000,
  })
  // Start dismissed so the overlay can never flash before sessionStorage
  // has been read (it is unreachable during SSR).
  const [dismissed, setDismissed] = useState(true)

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === "1")
    } catch {
      setDismissed(false)
    }
  }, [])

  const subjects = subjectsQuery.data
  const semesters = semestersQuery.data?.data
  const settled =
    subjects !== undefined &&
    semestersQuery.data !== undefined &&
    !subjectsQuery.isError &&
    !semestersQuery.isError &&
    !subjectsQuery.degraded &&
    !semestersQuery.data.degraded

  if (dismissed || !settled) return null
  if (subjects.length > 0 || (semesters?.length ?? 0) > 0) return null

  function dismiss() {
    try {
      sessionStorage.setItem(DISMISS_KEY, "1")
    } catch {
      // Storage unavailable — dismissal lasts this render tree only.
    }
    setDismissed(true)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="finish-setup-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-6 backdrop-blur-sm"
    >
      <div className="panel flex w-full max-w-md flex-col items-center gap-4 rounded-xl px-6 py-10 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
          <GraduationCap aria-hidden className="h-6 w-6 text-primary" />
        </div>
        <h2
          id="finish-setup-title"
          className="font-display text-2xl font-semibold tracking-tight text-foreground"
        >
          Finish setting up
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          Your account has no subjects yet, so there&rsquo;s nothing to track.
          Two minutes of setup gives you attendance, marks and a timetable.
        </p>
        <Button asChild className="mt-1">
          <Link href="/onboarding">Finish setup</Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={dismiss}
        >
          Explore the app first
        </Button>
      </div>
    </div>
  )
}
