import type { ReactNode } from "react"
import { Clock, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

// Coded previews of screens that are not in the app yet (Plan, Marks, Study).
// They render inside <IPhone> and are labelled "Preview" wherever they appear,
// so they are never mistaken for screenshots.

function Mini({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-m-line bg-white p-3", className)}>{children}</div>
}

export function PlanPreview() {
  return (
    <>
      <p className="text-2xl font-black text-m-ink">Plan</p>
      <div className="flex justify-between text-center text-[11px] font-bold">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span
            key={i}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full",
              i === 3 ? "bg-m-mint text-m-on-mint" : "text-m-ink-muted"
            )}
          >
            {d}
          </span>
        ))}
      </div>
      <Mini>
        <p className="text-[11px] font-extrabold text-m-ink-muted">CLASSES</p>
        <p className="mt-1 text-sm font-bold text-m-ink">09:00 · Data Structures</p>
        <p className="text-sm font-bold text-m-ink">12:00 · Mathematics III</p>
      </Mini>
      <Mini className="border-m-mint">
        <p className="flex items-center gap-1 text-[11px] font-extrabold text-m-mint-deep">
          <Clock className="h-3.5 w-3.5" /> STUDY BLOCK · 18:00–19:00
        </p>
        <p className="mt-1 text-sm font-bold text-m-ink">DBMS revision</p>
      </Mini>
      <Mini>
        <p className="text-[11px] font-extrabold text-m-ink-muted">WORKLIST</p>
        <p className="mt-1 text-sm font-bold text-m-ink">Maths III tutorial sheet 4</p>
        <p className="text-[11px] text-m-coral">Overdue since yesterday</p>
        <p className="mt-2 text-sm font-bold text-m-ink">Data Structures mid-sem</p>
        <p className="text-[11px] text-m-ink-muted">In 11 days</p>
      </Mini>
    </>
  )
}

export function MarksPreview() {
  return (
    <>
      <p className="text-2xl font-black text-m-ink">Marks</p>
      <div className="rounded-2xl bg-gradient-to-br from-m-mint to-[#45d39b] p-4 text-m-on-mint">
        <p className="text-[11px] font-extrabold">CGPA</p>
        <p className="text-4xl font-black">8.6</p>
        <p className="text-[11px] font-semibold">from 22 graded credits</p>
      </div>
      {[
        ["Data Structures", "Internal 86%", "A+"],
        ["DBMS", "Internal 78%", "A"],
        ["Mathematics III", "Quiz 1 · 7/10", "—"],
      ].map(([s, d, g]) => (
        <Mini key={s} className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-m-ink">{s}</p>
            <p className="text-[11px] text-m-ink-muted">{d}</p>
          </div>
          <span className="rounded-full bg-m-mint/15 px-2 py-1 text-xs font-black text-m-mint-deep">{g}</span>
        </Mini>
      ))}
    </>
  )
}

export function StudyPreview() {
  return (
    <>
      <p className="text-2xl font-black text-m-ink">Study</p>
      <Mini className="py-6 text-center">
        <p className="text-[11px] font-extrabold text-m-ink-muted">FLASHCARD · DBMS</p>
        <p className="mt-2 text-base font-black text-m-ink">What does normalisation remove?</p>
        <p className="mt-3 text-xs text-m-ink-muted">Tap to flip</p>
      </Mini>
      <div className="rounded-2xl bg-m-sky/40 p-3">
        <p className="flex items-center gap-1 text-[11px] font-extrabold text-m-ink">
          <Sparkles className="h-3.5 w-3.5" /> EXAM PLAN · PRO
        </p>
        <p className="mt-1 text-sm font-bold text-m-ink">11 days to the DS mid-sem</p>
        <p className="text-[11px] text-m-ink">Today: trees and graphs practice, 2 h</p>
      </div>
    </>
  )
}
