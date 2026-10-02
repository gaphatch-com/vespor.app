"use client"

import Image from "next/image"
import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import {
  AlertOctagon,
  AlertTriangle,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from "lucide-react"
import { IPhone } from "@/features/marketing/components/iphone"
import { bunkDemo } from "@/features/marketing/bunk-demo"
import { cn } from "@/lib/utils"

// A playable copy of the app inside the lock-screen iPhone. Everything runs
// on made-up data in the browser; attendance uses the app's own maths.

type Subject = {
  id: string
  name: string
  held: number
  attended: number
  required: number
}
type Mark = "present" | "absent"
type Tab = "today" | "plan" | "subjects" | "study"

const SUBJECTS: Subject[] = [
  { id: "ds", name: "Data Structures", held: 28, attended: 24, required: 75 },
  { id: "os", name: "Operating Systems", held: 22, attended: 20, required: 75 },
  { id: "m3", name: "Mathematics III", held: 24, attended: 16, required: 75 },
  { id: "db", name: "DBMS", held: 20, attended: 15, required: 75 },
  { id: "cn", name: "Computer Networks", held: 21, attended: 18, required: 75 },
]

const CLASSES = [
  { id: "c1", subject: "ds", start: "09:00", end: "10:00", room: "LH-2" },
  { id: "c2", subject: "os", start: "10:30", end: "11:30", room: "LH-4" },
  { id: "c3", subject: "m3", start: "12:00", end: "13:00", room: "LH-1" },
  { id: "c4", subject: "db", start: "14:00", end: "16:00", room: "Lab 2" },
]

const BLOCKS = [
  {
    id: "b1",
    label: "Revise linked lists",
    time: "16:30–17:15",
    subject: "Data Structures",
  },
  {
    id: "b2",
    label: "Maths III tutorial sheet",
    time: "17:30–18:30",
    subject: "Mathematics III",
  },
  { id: "b3", label: "DBMS lab record", time: "19:00–19:45", subject: "DBMS" },
]

const CARDS = [
  { q: "What does a stack follow?", a: "LIFO: last in, first out." },
  {
    q: "Normal form that removes partial dependency?",
    a: "Second normal form (2NF).",
  },
  {
    q: "What does a page fault mean?",
    a: "The page isn't in memory, so the OS loads it from disk.",
  },
]

const TONE = {
  safe: {
    ring: "#2FBF87",
    text: "text-m-mint-deep",
    Icon: CheckCircle2,
    label: "On track",
  },
  caution: {
    ring: "#F5B83D",
    text: "text-[#8a5d00]",
    Icon: AlertTriangle,
    label: "Close to the limit",
  },
  critical: {
    ring: "#E2553E",
    text: "text-m-coral",
    Icon: AlertOctagon,
    label: "Below requirement",
  },
  none: {
    ring: "#B8CFC2",
    text: "text-m-ink-muted",
    Icon: CheckCircle2,
    label: "Nothing yet",
  },
} as const

export function TryPhone({ className }: { className?: string }) {
  const reduce = useReducedMotion()
  const [locked, setLocked] = useState(true)
  const [tab, setTab] = useState<Tab>("today")
  const [marks, setMarks] = useState<Record<string, Mark>>({})
  const [openSubject, setOpenSubject] = useState<string | null>(null)

  const subjects = SUBJECTS.map((s) => {
    const marked = CLASSES.filter((c) => c.subject === s.id && marks[c.id])
    const held = s.held + marked.length
    const attended =
      s.attended + marked.filter((c) => marks[c.id] === "present").length
    return { ...s, held, attended }
  })

  const app = (
    <div
      className="relative flex h-full flex-col bg-m-bg text-m-ink"
      role="region"
      aria-label="Try the Vespor app: a working demo"
    >
      <div className="flex-1 overflow-y-auto px-[6%] pb-24 pt-[16%] [scrollbar-width:none]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab + (openSubject ?? "")}
            initial={reduce ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            {tab === "today" && (
              <TodayTab
                subjects={subjects}
                marks={marks}
                onMark={(id, m) => setMarks((cur) => ({ ...cur, [id]: m }))}
                onUnmark={(id) =>
                  setMarks((cur) => {
                    const next = { ...cur }
                    delete next[id]
                    return next
                  })
                }
              />
            )}
            {tab === "subjects" &&
              (openSubject ? (
                <SubjectDetail
                  subject={subjects.find((s) => s.id === openSubject)!}
                  onBack={() => setOpenSubject(null)}
                />
              ) : (
                <SubjectsTab subjects={subjects} onOpen={setOpenSubject} />
              ))}
            {tab === "plan" && <PlanTab />}
            {tab === "study" && <StudyTab />}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* tab bar */}
      <nav
        aria-label="Demo tabs"
        className="absolute inset-x-[4%] bottom-[4.5%] flex justify-between rounded-full border border-m-line bg-white/90 p-1 shadow-lg"
      >
        {(
          [
            ["today", "Today", Sun],
            ["plan", "Plan", CalendarDays],
            ["subjects", "Subjects", BookOpen],
            ["study", "Study", Sparkles],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setTab(id)
              setOpenSubject(null)
            }}
            aria-current={tab === id ? "page" : undefined}
            className={cn(
              "flex flex-1 flex-col items-center gap-0.5 rounded-full py-1.5 text-[9px] font-bold transition",
              tab === id ? "bg-m-mint/20 text-m-mint-deep" : "text-m-ink"
            )}
          >
            <Icon className="h-4 w-4" aria-hidden />
            {label}
          </button>
        ))}
      </nav>

      {/* home indicator: tap to lock again */}
      <button
        type="button"
        onClick={() => {
          setLocked(true)
          setTab("today")
          setOpenSubject(null)
        }}
        aria-label="Lock the demo phone"
        className="absolute bottom-[0.6%] left-1/2 flex h-5 w-[40%] -translate-x-1/2 items-center justify-center"
      >
        <span className="h-[5px] w-full rounded-full bg-m-ink/70" />
      </button>
    </div>
  )

  return (
    <div className={cn("flex flex-col items-center", className)}>
      <IPhone finish="blue" className="w-[280px] sm:w-[300px]" live>
        <motion.div
          className="absolute inset-0 overflow-hidden rounded-[12.8%/5.9%]"
          initial={false}
          animate={{ scale: locked ? 0.94 : 1, opacity: locked ? 0.6 : 1 }}
          transition={{ duration: reduce ? 0 : 0.45, ease: [0.22, 1, 0.36, 1] }}
        >
          {app}
        </motion.div>
        <AnimatePresence>
          {locked && (
            <motion.div
              key="lock"
              className="absolute inset-0 z-10 cursor-grab touch-none overflow-hidden rounded-[12.8%/5.9%] active:cursor-grabbing"
              initial={reduce ? { opacity: 0 } : { y: "-100%" }}
              animate={{ y: 0, opacity: 1 }}
              exit={reduce ? { opacity: 0 } : { y: "-100%" }}
              transition={{ type: "spring", stiffness: 260, damping: 32 }}
              drag={reduce ? false : "y"}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0.9, bottom: 0.05 }}
              onDragEnd={(_, info) => {
                if (info.offset.y < -70 || info.velocity.y < -400)
                  setLocked(false)
              }}
            >
              <Image
                src="/app-screens/lockscreen.webp"
                alt="Vespor's Live Activity on the iPhone lock screen"
                fill
                sizes="300px"
                draggable={false}
                className="pointer-events-none object-cover object-top"
              />
              <button
                type="button"
                onClick={() => setLocked(false)}
                className="absolute bottom-[5%] left-1/2 flex -translate-x-1/2 flex-col items-center gap-0.5 rounded-full bg-black/25 px-4 py-2 text-[11px] font-bold text-white"
              >
                <ChevronUp
                  className="h-4 w-4 animate-bounce motion-reduce:animate-none"
                  aria-hidden
                />
                Swipe up to open
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </IPhone>
      <p className="mt-5 text-center text-sm font-bold text-m-ink-muted">
        {locked
          ? "Try it: swipe up on the phone to open the app."
          : "It works: mark a class, open a subject, flip a card. Tap the bar at the bottom to lock."}
      </p>
    </div>
  )
}

// ── Pieces ─────────────────────────────────────────────────────────────────

function Ring({
  value,
  color,
  size = 40,
}: {
  value: number | null
  color: string
  size?: number
}) {
  const r = 15.5
  const c = 2 * Math.PI * r
  return (
    <svg viewBox="0 0 36 36" width={size} height={size} aria-hidden>
      <circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke="rgba(18,38,30,0.08)"
        strokeWidth="3.5"
      />
      <motion.circle
        cx="18"
        cy="18"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
        transform="rotate(-90 18 18)"
        strokeDasharray={c}
        initial={{ strokeDashoffset: c }}
        animate={{
          strokeDashoffset: c * (1 - Math.min(value ?? 0, 100) / 100),
        }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
      />
      <text
        x="18"
        y="21"
        textAnchor="middle"
        fontSize="8.5"
        fontWeight="800"
        fill="#12261E"
      >
        {value === null ? "—" : `${Math.round(value)}%`}
      </text>
    </svg>
  )
}

function attendance(s: Subject) {
  return bunkDemo({ held: s.held, attended: s.attended, required: s.required })
}

/** The margin sentence without a leading state label shown beside it. */
function say(r: { state: keyof typeof TONE; sentence: string }) {
  const label = TONE[r.state].label
  if (!r.sentence.startsWith(label)) return r.sentence
  const rest = r.sentence.slice(label.length).replace(/^[\s—–-]+/, "")
  return rest.charAt(0).toUpperCase() + rest.slice(1)
}

function TodayTab({
  subjects,
  marks,
  onMark,
  onUnmark,
}: {
  subjects: Subject[]
  marks: Record<string, Mark>
  onMark: (id: string, m: Mark) => void
  onUnmark: (id: string) => void
}) {
  const left = CLASSES.filter((c) => !marks[c.id]).length
  const needs = subjects
    .map((s) => ({ s, r: attendance(s) }))
    .filter(({ r }) => r.state !== "safe")
  return (
    <div className="space-y-3">
      <div>
        <p className="text-[10px] text-m-ink-muted">Thursday, 1 October</p>
        <p className="text-[19px] font-black leading-tight">
          Good afternoon, Arsheya
        </p>
      </div>
      {left > 0 && (
        <div className="rounded-2xl bg-m-butter px-3 py-2 text-[10px] font-bold text-m-on-butter">
          {left} {left === 1 ? "class" : "classes"} to mark today
        </div>
      )}
      <p className="text-[12px] font-black">Classes</p>
      {CLASSES.map((c) => {
        const subject = subjects.find((s) => s.id === c.subject)!
        const mark = marks[c.id]
        return (
          <div
            key={c.id}
            className="rounded-2xl border border-m-line bg-white p-2.5"
          >
            <div className="flex items-baseline gap-3">
              <span className="w-9 text-[11px] font-black tabular-nums">
                {c.start}
              </span>
              <span className="flex-1 text-[11px] font-bold">
                {subject.name}
              </span>
              <span className="text-[9px] text-m-ink-muted">{c.room}</span>
            </div>
            <div className="mt-2 flex gap-1.5">
              {mark ? (
                <button
                  type="button"
                  onClick={() => onUnmark(c.id)}
                  className={cn(
                    "flex flex-1 items-center justify-center gap-1 rounded-full py-1.5 text-[10px] font-bold",
                    mark === "present"
                      ? "bg-m-mint text-m-on-mint"
                      : "bg-m-coral-tint text-m-coral"
                  )}
                  aria-label={`Marked ${mark}. Tap to undo.`}
                >
                  {mark === "present" ? (
                    <Check className="h-3 w-3" aria-hidden />
                  ) : (
                    <X className="h-3 w-3" aria-hidden />
                  )}
                  {mark === "present" ? "Present" : "Absent"}
                  <RotateCcw
                    className="ml-1 h-2.5 w-2.5 opacity-60"
                    aria-hidden
                  />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onMark(c.id, "present")}
                    className="flex flex-1 items-center justify-center gap-1 rounded-full border border-m-line py-1.5 text-[10px] font-bold transition hover:border-m-mint active:scale-95"
                  >
                    <Check className="h-3 w-3" aria-hidden /> Present
                  </button>
                  <button
                    type="button"
                    onClick={() => onMark(c.id, "absent")}
                    className="flex flex-1 items-center justify-center gap-1 rounded-full border border-m-line py-1.5 text-[10px] font-bold transition hover:border-m-coral active:scale-95"
                  >
                    <X className="h-3 w-3" aria-hidden /> Absent
                  </button>
                </>
              )}
            </div>
          </div>
        )
      })}
      {needs.length > 0 && (
        <>
          <p className="pt-1 text-[12px] font-black">Needs you</p>
          <div className="space-y-2 rounded-2xl border border-m-line bg-white p-2.5">
            {needs.map(({ s, r }) => {
              const t = TONE[r.state]
              return (
                <div key={s.id} className="flex gap-2">
                  <t.Icon
                    className={cn("mt-0.5 h-3.5 w-3.5 shrink-0", t.text)}
                    aria-hidden
                  />
                  <div>
                    <p className="text-[10.5px] font-bold">{s.name}</p>
                    <p className="text-[9.5px] text-m-ink-muted">{say(r)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function SubjectsTab({
  subjects,
  onOpen,
}: {
  subjects: Subject[]
  onOpen: (id: string) => void
}) {
  return (
    <div className="space-y-2">
      <p className="text-[19px] font-black">Subjects</p>
      {subjects.map((s) => {
        const r = attendance(s)
        const t = TONE[r.state]
        return (
          <button
            key={s.id}
            type="button"
            onClick={() => onOpen(s.id)}
            className="flex w-full items-center gap-2.5 rounded-2xl border border-m-line bg-white p-2 text-left transition active:scale-[0.98]"
          >
            <Ring value={r.percentage} color={t.ring} />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold">{s.name}</p>
              <p
                className={cn(
                  "flex items-center gap-1 text-[9px] font-bold",
                  t.text
                )}
              >
                <t.Icon className="h-2.5 w-2.5" aria-hidden /> {t.label}
              </p>
              <p className="truncate text-[9px] text-m-ink-muted">{say(r)}</p>
            </div>
            <ChevronRight
              className="h-3.5 w-3.5 text-m-ink-muted"
              aria-hidden
            />
          </button>
        )
      })}
    </div>
  )
}

function SubjectDetail({
  subject,
  onBack,
}: {
  subject: Subject
  onBack: () => void
}) {
  const [skip, setSkip] = useState(1)
  const now = attendance(subject)
  const after = bunkDemo({
    held: subject.held + skip,
    attended: subject.attended,
    required: subject.required,
  })
  const t = TONE[now.state]
  const ta = TONE[after.state]
  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={onBack}
        className="-ml-1 flex items-center text-[11px] font-bold text-m-mint-deep"
      >
        <ChevronLeft className="h-4 w-4" aria-hidden /> Subjects
      </button>
      <p className="text-[16px] font-black">{subject.name}</p>
      <div className="flex flex-col items-center rounded-2xl border border-m-line bg-white p-3">
        <Ring value={now.percentage} color={t.ring} size={92} />
        <p
          className={cn(
            "mt-1 flex items-center gap-1 text-[10px] font-bold",
            t.text
          )}
        >
          <t.Icon className="h-3 w-3" aria-hidden /> {t.label}
        </p>
        <p className="mt-0.5 text-center text-[10px]">{say(now)}</p>
        <p className="mt-1 text-[9px] text-m-ink-muted">
          {subject.attended} of {subject.held} attended · {subject.required}%
          required
        </p>
      </div>
      <p className="text-[12px] font-black">What if I skip?</p>
      <div className="rounded-2xl border border-m-line bg-white p-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[10.5px] font-bold">
            Skip {skip} more {skip === 1 ? "class" : "classes"}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Skip one fewer"
              onClick={() => setSkip((n) => Math.max(1, n - 1))}
              className="rounded-full border border-m-line p-1"
            >
              <Minus className="h-3 w-3" aria-hidden />
            </button>
            <button
              type="button"
              aria-label="Skip one more"
              onClick={() => setSkip((n) => Math.min(10, n + 1))}
              className="rounded-full border border-m-line p-1"
            >
              <Plus className="h-3 w-3" aria-hidden />
            </button>
          </div>
        </div>
        <p
          className={cn(
            "mt-1.5 flex items-start gap-1 text-[9.5px] font-semibold",
            ta.text
          )}
        >
          <ta.Icon className="mt-px h-3 w-3 shrink-0" aria-hidden />
          You&rsquo;d be at {after.percentage?.toFixed(1)}%. {say(after)}
        </p>
      </div>
    </div>
  )
}

function PlanTab() {
  const [done, setDone] = useState<Record<string, boolean>>({})
  const days = ["Thu", "Fri", "Sat", "Sun", "Mon"]
  return (
    <div className="space-y-3">
      <p className="text-[19px] font-black">Plan</p>
      <div className="flex gap-1.5">
        {days.map((d, i) => (
          <span
            key={d}
            className={cn(
              "flex flex-1 flex-col items-center rounded-xl border py-1 text-[9px] font-bold",
              i === 0
                ? "border-transparent bg-m-mint text-m-on-mint"
                : "border-m-line bg-white"
            )}
          >
            {i === 0 ? "Today" : d}
            <span className="text-[13px] font-black">{i + 1}</span>
          </span>
        ))}
      </div>
      <p className="text-[12px] font-black">Study blocks</p>
      {BLOCKS.map((b) => (
        <button
          key={b.id}
          type="button"
          onClick={() => setDone((cur) => ({ ...cur, [b.id]: !cur[b.id] }))}
          aria-pressed={!!done[b.id]}
          className="flex w-full items-center gap-2.5 rounded-2xl border border-m-line bg-white p-2.5 text-left"
        >
          <span
            className={cn(
              "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
              done[b.id]
                ? "border-m-mint bg-m-mint text-m-on-mint"
                : "border-m-ink-muted"
            )}
          >
            {done[b.id] && <Check className="h-3 w-3" aria-hidden />}
          </span>
          <span className="min-w-0">
            <span
              className={cn(
                "block text-[10.5px] font-bold",
                done[b.id] && "text-m-ink-muted line-through"
              )}
            >
              {b.label}
            </span>
            <span className="block text-[9px] text-m-ink-muted">
              {b.time} · {b.subject}
            </span>
          </span>
        </button>
      ))}
      <p className="text-center text-[9.5px] font-bold text-m-ink-muted">
        {Object.values(done).filter(Boolean).length} of {BLOCKS.length} done
        today
      </p>
    </div>
  )
}

function StudyTab() {
  const reduce = useReducedMotion()
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const card = CARDS[i]
  return (
    <div className="space-y-3">
      <p className="text-[19px] font-black">Study</p>
      <p className="text-[10px] text-m-ink-muted">
        Flashcards made from your Data Structures notes.
      </p>
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        className="relative block h-40 w-full [perspective:800px]"
        aria-label={
          flipped
            ? `Answer: ${card.a} Tap to see the question.`
            : `Question: ${card.q} Tap to see the answer.`
        }
      >
        <motion.span
          className="absolute inset-0 block [transform-style:preserve-3d]"
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ duration: reduce ? 0 : 0.45 }}
        >
          <span className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-m-line bg-white p-3 text-center [backface-visibility:hidden]">
            <span className="text-[9px] font-bold uppercase tracking-wide text-m-mint-deep">
              Question
            </span>
            <span className="mt-1 text-[12px] font-black">{card.q}</span>
            <span className="mt-2 text-[9px] text-m-ink-muted">
              Tap to flip
            </span>
          </span>
          <span className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#45d39b] to-m-mint p-3 text-center text-m-on-mint [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="text-[9px] font-bold uppercase tracking-wide">
              Answer
            </span>
            <span className="mt-1 text-[12px] font-black">{card.a}</span>
          </span>
        </motion.span>
      </button>
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => {
            setFlipped(false)
            setI((n) => (n + 1) % CARDS.length)
          }}
          className="flex-1 rounded-full border border-m-line bg-white py-1.5 text-[10px] font-bold"
        >
          Still learning
        </button>
        <button
          type="button"
          onClick={() => {
            setFlipped(false)
            setI((n) => (n + 1) % CARDS.length)
          }}
          className="flex-1 rounded-full bg-m-mint py-1.5 text-[10px] font-bold text-m-on-mint"
        >
          Got it
        </button>
      </div>
      <p className="text-center text-[9.5px] text-m-ink-muted">
        Card {i + 1} of {CARDS.length}
      </p>
    </div>
  )
}
