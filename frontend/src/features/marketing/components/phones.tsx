import type { ReactNode } from "react"
import { AlertOctagon, AlertTriangle, CheckCircle2, Clock, Sparkles } from "lucide-react"
import { cn } from "@/lib/utils"

// Coded phone mockups with sample data. They stand in for app screenshots
// until the iOS build is photographed; each is one labelled image to a screen
// reader, with the drawn UI hidden from it.

export function PhoneFrame({
  label,
  children,
  className,
}: {
  label: string
  children: ReactNode
  className?: string
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "relative mx-auto w-[280px] shrink-0 rounded-[44px] border-[10px] border-m-ink bg-m-bg p-4 pt-9 shadow-2xl sm:w-[300px]",
        className
      )}
    >
      <div aria-hidden className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-m-ink" />
      <div aria-hidden className="space-y-3">
        {children}
      </div>
    </div>
  )
}

function MiniCard({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-m-line bg-m-surface p-3", className)}>{children}</div>
}

function Ring({ pct, tone, size = 56 }: { pct: number; tone: "mint" | "butter" | "coral"; size?: number }) {
  const stroke = { mint: "rgb(var(--m-mint))", butter: "rgb(var(--m-butter))", coral: "rgb(var(--m-coral))" }[tone]
  const r = 22
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 56 56" width={size} height={size}>
      <circle cx="28" cy="28" r={r} fill="none" stroke="rgb(var(--m-line))" strokeWidth="6" />
      <circle
        cx="28"
        cy="28"
        r={r}
        fill="none"
        stroke={stroke}
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * c} ${c}`}
        transform="rotate(-90 28 28)"
      />
      <text x="28" y="32" textAnchor="middle" fontSize="12" fontWeight="800" fill="rgb(var(--m-ink))">
        {pct}%
      </text>
    </svg>
  )
}

export function PhoneToday({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className} label="The Today screen: greeting, next class, attendance margins and tasks due">
      <div>
        <p className="text-[11px] text-m-ink-muted">Wednesday, 14 October</p>
        <p className="text-xl font-black text-m-ink">Good morning, Aanya</p>
      </div>
      <div className="rounded-2xl bg-m-butter p-3 text-m-on-butter">
        <div className="flex items-center justify-between text-[11px] font-extrabold">
          <span>NEXT CLASS</span>
          <span>10:00–11:00</span>
        </div>
        <p className="mt-1 text-base font-black">DBMS</p>
        <p className="text-xs">Lab 2</p>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs font-extrabold">
        <span className="rounded-full bg-m-mint py-2 text-center text-m-on-mint">✓ Present</span>
        <span className="rounded-full border border-m-line bg-m-surface py-2 text-center text-m-ink">✕ Absent</span>
      </div>
      <MiniCard>
        <p className="text-[11px] font-extrabold text-m-ink-muted">ATTENDANCE</p>
        <Margin tone="mint" subject="Data Structures" text="3 classes to spare" />
        <Margin tone="coral" subject="Maths III" text="Attend 2 in a row to recover" />
      </MiniCard>
      <MiniCard>
        <p className="text-[11px] font-extrabold text-m-ink-muted">DUE SOON</p>
        <p className="mt-1 text-sm font-bold text-m-ink">Submit lab record</p>
        <p className="text-[11px] text-m-coral">Due today, 17:00</p>
      </MiniCard>
    </PhoneFrame>
  )
}

function Margin({ tone, subject, text }: { tone: "mint" | "butter" | "coral"; subject: string; text: string }) {
  const Icon = tone === "mint" ? CheckCircle2 : tone === "butter" ? AlertTriangle : AlertOctagon
  const color = tone === "mint" ? "text-m-mint-deep" : tone === "butter" ? "text-m-ink" : "text-m-coral"
  return (
    <div className="mt-2 flex items-start gap-2">
      <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", color)} />
      <div>
        <p className="text-sm font-bold text-m-ink">{subject}</p>
        <p className="text-[11px] text-m-ink-muted">{text}</p>
      </div>
    </div>
  )
}

export function PhoneAttendance({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className} label="A subject's attendance: an 85 percent ring, 3 classes to spare, and a what-if-I-skip projection">
      <p className="text-center text-base font-black text-m-ink">Data Structures</p>
      <MiniCard className="flex flex-col items-center py-4">
        <Ring pct={85} tone="mint" size={120} />
        <p className="mt-2 flex items-center gap-1 text-sm font-extrabold text-m-mint-deep">
          <CheckCircle2 className="h-4 w-4" /> On track
        </p>
        <p className="text-xs text-m-ink">3 classes to spare</p>
        <div className="mt-3 grid w-full grid-cols-3 text-center">
          {[
            ["23/27", "attended"],
            ["75%", "required"],
            ["3", "to spare"],
          ].map(([v, l]) => (
            <div key={l}>
              <p className="text-sm font-black text-m-ink">{v}</p>
              <p className="text-[10px] text-m-ink-muted">{l}</p>
            </div>
          ))}
        </div>
      </MiniCard>
      <MiniCard>
        <p className="text-xs font-extrabold text-m-ink">What if I skip 2 more?</p>
        <p className="mt-1 flex items-center gap-1 text-[11px] text-m-ink">
          <AlertTriangle className="h-3.5 w-3.5 text-m-ink" /> You&rsquo;d be at 79.31%, right on the edge.
        </p>
      </MiniCard>
    </PhoneFrame>
  )
}

export function PhoneMarks({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className} label="Marks and CGPA: a CGPA of 8.6 and per-subject marks with suggested grades">
      <div className="rounded-2xl bg-m-mint p-4 text-m-on-mint">
        <p className="text-[11px] font-extrabold">CGPA</p>
        <p className="text-3xl font-black">8.6</p>
        <p className="text-[11px]">from 22 graded credits</p>
      </div>
      {[
        ["Data Structures", "Internal 86%", "A+"],
        ["DBMS", "Internal 78%", "A"],
        ["Maths III", "Quiz 1 · 7/10", "—"],
      ].map(([s, d, g]) => (
        <MiniCard key={s} className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-m-ink">{s}</p>
            <p className="text-[11px] text-m-ink-muted">{d}</p>
          </div>
          <span className="rounded-full bg-m-mint/15 px-2 py-1 text-xs font-black text-m-mint-deep">{g}</span>
        </MiniCard>
      ))}
    </PhoneFrame>
  )
}

export function PhonePlan({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className} label="The Plan tab: today's classes, a study block and a ranked worklist">
      <div className="flex justify-between text-center text-[11px] font-bold">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
          <span
            key={i}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full",
              i === 2 ? "bg-m-mint text-m-on-mint" : "text-m-ink-muted"
            )}
          >
            {d}
          </span>
        ))}
      </div>
      <MiniCard>
        <p className="text-[11px] font-extrabold text-m-ink-muted">CLASSES</p>
        <p className="mt-1 text-sm font-bold text-m-ink">09:00 · Data Structures</p>
        <p className="text-sm font-bold text-m-ink">10:00 · DBMS</p>
      </MiniCard>
      <MiniCard className="border-m-mint">
        <p className="flex items-center gap-1 text-[11px] font-extrabold text-m-mint-deep">
          <Clock className="h-3.5 w-3.5" /> STUDY BLOCK · 18:00–19:00
        </p>
        <p className="mt-1 text-sm font-bold text-m-ink">DBMS revision</p>
      </MiniCard>
      <MiniCard>
        <p className="text-[11px] font-extrabold text-m-ink-muted">WORKLIST</p>
        <p className="mt-1 text-sm font-bold text-m-ink">Assignment 3</p>
        <p className="text-[11px] text-m-coral">Overdue since yesterday</p>
        <p className="mt-1 text-sm font-bold text-m-ink">Mid-sem · Maths III</p>
        <p className="text-[11px] text-m-ink-muted">In 5 days</p>
      </MiniCard>
    </PhoneFrame>
  )
}

export function PhoneStudy({ className }: { className?: string }) {
  return (
    <PhoneFrame className={className} label="AI study tools: a flashcard made from your notes and a study plan for exam week">
      <MiniCard className="py-6 text-center">
        <p className="text-[11px] font-extrabold text-m-ink-muted">FLASHCARD · DBMS</p>
        <p className="mt-2 text-base font-black text-m-ink">What does normalisation remove?</p>
        <p className="mt-3 text-xs text-m-ink-muted">Tap to flip</p>
      </MiniCard>
      <div className="rounded-2xl bg-m-sky/40 p-3">
        <p className="flex items-center gap-1 text-[11px] font-extrabold text-m-ink">
          <Sparkles className="h-3.5 w-3.5" /> EXAM PLAN · PRO
        </p>
        <p className="mt-1 text-sm font-bold text-m-ink">6 days to Maths III</p>
        <p className="text-[11px] text-m-ink">Today: Unit 3 practice, 2 h</p>
      </div>
    </PhoneFrame>
  )
}

/** A home-screen widget: the next class and a margin. */
export function WidgetMock({ className }: { className?: string }) {
  return (
    <div
      role="img"
      aria-label="Home-screen widget showing the next class, DBMS at 10:00, and 3 classes to spare in Data Structures"
      className={cn("w-40 rounded-[28px] bg-m-surface p-4 shadow-xl ring-1 ring-m-line", className)}
    >
      <div aria-hidden>
        <p className="text-[10px] font-extrabold text-m-mint-deep">NEXT · 10:00</p>
        <p className="mt-1 text-lg font-black leading-tight text-m-ink">DBMS</p>
        <p className="text-[11px] text-m-ink-muted">Lab 2</p>
        <p className="mt-3 flex items-center gap-1 text-[11px] font-bold text-m-ink">
          <CheckCircle2 className="h-3.5 w-3.5 text-m-mint-deep" /> 3 to spare
        </p>
      </div>
    </div>
  )
}
