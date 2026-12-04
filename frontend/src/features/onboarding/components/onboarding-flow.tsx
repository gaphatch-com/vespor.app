"use client"
import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from "react"
import { useRouter } from "next/navigation"
import { api } from "@/features/workspace/use-workspace"
import {
  DRAFT_KEY,
  draftKey,
  emptyDraft,
  prefill,
  readDraft,
  stepAfter,
  stepsFor,
  toPayload,
  validateStep,
  type Draft,
  type Errors,
  type SavedProfile,
  type StepId,
} from "../draft"
import { AboutStep } from "./about-step"
import { TermStep } from "./term-step"
import { SubjectsStep } from "./subjects-step"
import { TimetableStep } from "./timetable-step"
import { ReviewStep } from "./review-step"
import "../onboarding.css"

// Without a key (the account is unknown) the draft is never written.
function store(key: string | null, draft: Draft | null) {
  if (!key) return
  try {
    if (draft) localStorage.setItem(key, JSON.stringify(draft))
    else localStorage.removeItem(key)
  } catch {
    // Storage is optional: the draft stays in memory.
  }
}

export function OnboardingFlow() {
  const router = useRouter()
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [step, setStep] = useState<StepId | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [ready, setReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState("")
  const [editing, setEditing] = useState(false)
  const sending = useRef(false)
  const storageKey = useRef<string | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const shown = useRef<StepId | null>(null)

  useEffect(() => {
    if (shown.current === step) return
    shown.current = step
    setFailure("")
    window.scrollTo(0, 0)
    const heading = form.current?.querySelector("h1")
    if (!heading) return
    heading.tabIndex = -1
    heading.focus({ preventScroll: true })
  }, [step])

  useEffect(() => {
    let live = true
    storageKey.current = null
    try {
      // Drafts saved before they were keyed by account belong to nobody.
      localStorage.removeItem(DRAFT_KEY)
    } catch {
      // Storage is unavailable: nothing to remove.
    }
    // A draft in progress wins over the saved profile.
    const restore = (userId: string, profile?: SavedProfile | null) => {
      storageKey.current = draftKey(userId)
      let saved: Draft | null = null
      try {
        saved = readDraft(localStorage.getItem(storageKey.current))
      } catch {
        // Storage is unavailable: start from the profile.
      }
      setDraft(saved ?? prefill(emptyDraft(), profile))
    }
    // Without the account id the draft stays in memory.
    const account = api<{
      id?: string
      studentProfile?: SavedProfile | null
    }>("user/me").then(
      (user) => user,
      () => undefined
    )
    const open = async (failed?: string) => {
      const user = await account
      if (!live) return
      if (user?.id) restore(user.id, user.studentProfile)
      if (failed) setFailure(failed)
      setReady(true)
    }
    // A student who is already set up must not run this again: the API would
    // overwrite their profile. If the check fails, setup stays usable.
    api<unknown[]>("subjects").then(
      (subjects) => {
        if (!live) return
        if (Array.isArray(subjects) && subjects.length)
          router.replace("/workspace")
        else void open()
      },
      (error: Error) => void open(error.message)
    )
    return () => {
      live = false
    }
  }, [router])

  const set = (next: Partial<Draft>) => {
    setDraft((old) => {
      const merged = { ...old, ...next }
      store(storageKey.current, merged)
      return merged
    })
    setErrors({})
  }

  const goAfter = (next: Draft, from: StepId) => {
    setErrors({})
    setStep(stepAfter(next, from, editing))
    setEditing(false)
  }

  const edit = (id: StepId) => {
    setEditing(true)
    setStep(id)
  }

  const finish = async () => {
    if (sending.current) return
    for (const id of stepsFor(draft)) {
      const found = validateStep(draft, id)
      if (Object.keys(found).length) {
        edit(id)
        setErrors(found)
        return
      }
    }
    sending.current = true
    setBusy(true)
    setFailure("")
    try {
      await api("onboarding/complete", "POST", toPayload(draft))
      store(storageKey.current, null)
      router.replace("/workspace")
    } catch (error) {
      setFailure((error as Error).message)
      sending.current = false
      setBusy(false)
    }
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (step === null) return setStep("about")
    if (step === "review") return void finish()
    const next = {
      ...draft,
      ...(step === "term" ? { skipTerm: false } : {}),
      ...(step === "timetable" ? { skipTimetable: false } : {}),
    }
    const found = validateStep(next, step)
    if (Object.keys(found).length) return setErrors(found)
    set(next)
    goAfter(next, step)
  }

  // The second click of a double click lands on the next screen's button.
  const repeated = (event: MouseEvent) => {
    if (event.detail > 1) event.preventDefault()
    return event.detail > 1
  }

  const skip = (event: MouseEvent) => {
    if (repeated(event)) return
    if (step !== "term" && step !== "timetable") return
    const next = {
      ...draft,
      ...(step === "term" ? { skipTerm: true } : { skipTimetable: true }),
    }
    set(next)
    goAfter(next, step)
  }

  if (!ready)
    return (
      <main className="mint ob">
        <p role="status">Loading...</p>
      </main>
    )

  const steps = stepsFor(draft)
  const numbered = steps.filter((id) => id !== "review")
  const position = step ? steps.indexOf(step) : -1
  const back = () => {
    setErrors({})
    setEditing(false)
    if (editing) return setStep("review")
    setStep(position > 0 ? steps[position - 1] : null)
  }
  const props = { draft, set, errors }

  return (
    <main className="mint ob">
      <form ref={form} className="ob-screen" onSubmit={submit} noValidate>
        {step && step !== "review" && (
          <>
            <div className="ob-bar" aria-hidden="true">
              {numbered.map((id, i) => (
                <i key={id} data-done={i <= position || undefined} />
              ))}
            </div>
            <p className="ob-count">
              Step {position + 1} of {numbered.length}
            </p>
          </>
        )}
        {step === null && (
          <>
            <h1>Set up your workspace</h1>
            <p>Takes a few minutes. You can change things later.</p>
            {(
              [
                [
                  "full",
                  "Full setup",
                  "Profile, term, attendance, subjects, timetable",
                ],
                ["quick", "Quick setup", "Profile and subjects only"],
              ] as const
            ).map(([path, title, text]) => (
              <button
                key={path}
                type="button"
                className="ob-card ob-choice"
                aria-pressed={draft.path === path}
                onClick={() => set({ path })}
              >
                <b>{title}</b>
                <span>{text}</span>
              </button>
            ))}
          </>
        )}
        {step === "about" && <AboutStep {...props} />}
        {step === "term" && <TermStep {...props} />}
        {step === "subjects" && <SubjectsStep {...props} />}
        {step === "timetable" && <TimetableStep {...props} />}
        {step === "review" && (
          <ReviewStep draft={draft} edit={edit} busy={busy} />
        )}
        <div className="ob-end">
          {failure && <em role="alert">{failure}</em>}
          <button className="ob-button" disabled={busy} onClick={repeated}>
            {step === null
              ? "Start"
              : step === "review"
                ? busy
                  ? "Saving..."
                  : "Finish setup"
                : "Continue"}
          </button>
          {(step === "term" || step === "timetable") && (
            <button type="button" className="ob-link" onClick={skip}>
              Skip for now
            </button>
          )}
          {step && (
            <button
              type="button"
              className="ob-link"
              disabled={busy}
              onClick={back}
            >
              Back
            </button>
          )}
        </div>
      </form>
    </main>
  )
}
