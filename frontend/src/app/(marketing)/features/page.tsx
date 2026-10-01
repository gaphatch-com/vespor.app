import type { Metadata } from "next"
import { Check } from "lucide-react"
import {
  PhoneAttendance,
  PhoneMarks,
  PhonePlan,
  PhoneStudy,
  PhoneToday,
  WidgetMock,
} from "@/features/marketing/components/phones"
import {
  Container,
  Eyebrow,
  PrimaryCta,
  Section,
  SectionHeading,
} from "@/features/marketing/components/ui"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "Features",
  description:
    "Today, attendance with bunk margins, marks and CGPA, timetable and planner, AI study tools, widgets, reminders and offline use. Everything Vespor does.",
  alternates: { canonical: "/features" },
}

type Block = {
  id: string
  eyebrow: string
  title: string
  body: string
  points: string[]
  visual: React.ReactNode
}

const BLOCKS: Block[] = [
  {
    id: "today",
    eyebrow: "Today",
    title: "Open the app, know your day.",
    body: "Your classes in order with the next one up top, the subjects that need attention, and what's due. Mark a class present or absent without leaving the screen.",
    points: [
      "Next class highlighted, with the room",
      "One-tap present or absent once class starts",
      "A catch-up list for classes you forgot to mark",
    ],
    visual: <PhoneToday />,
  },
  {
    id: "attendance",
    eyebrow: "Attendance and bunk margin",
    title: "Know exactly how many you can miss.",
    body: "Vespor turns your attendance into one sentence: how many classes you can spare, or how many in a row you need to recover. Try a what-if before you skip.",
    points: [
      "Present, late and excused count; absences count against you",
      "Unmarked and cancelled classes never count as absences",
      "Your college's requirement, set per subject",
    ],
    visual: <PhoneAttendance />,
  },
  {
    id: "marks",
    eyebrow: "Marks and CGPA",
    title: "Every mark, and the CGPA they add up to.",
    body: "Log quizzes, assignments and mid-sems as they're returned. When results are published, add your grade and Vespor works out your CGPA on your college's scale.",
    points: [
      "Internal and external marks kept apart",
      "A suggested grade from your running percentage",
      "10-point, percentage, 4.0 GPA and more",
    ],
    visual: <PhoneMarks />,
  },
  {
    id: "plan",
    eyebrow: "Plan",
    title: "A plan that fits around your classes.",
    body: "Your weekly timetable, a worklist ranked by what's overdue and what's coming up, study blocks placed in your free time, a focus timer and habits.",
    points: [
      "Add or move classes in the weekly timetable",
      "Fill a day's free gaps with study blocks",
      "Focus timer that logs your study time",
    ],
    visual: <PhonePlan />,
  },
  {
    id: "study",
    eyebrow: "Study",
    title: "AI that studies with your notes.",
    body: "Make flashcards and quizzes from your notes, get a concept explained simply, and practise with past papers. On Pro, get a day-by-day plan for exam week.",
    points: [
      "Flashcards with spaced review",
      "Quizzes and explanations from your own material",
      "Exam study plan on Student Pro",
    ],
    visual: <PhoneStudy />,
  },
  {
    id: "native",
    eyebrow: "Built for your phone",
    title: "Widgets, reminders, and no signal needed.",
    body: "Vespor is a native iPhone and Android app. Your next class sits on the home screen, reminders arrive before class and deadlines, and everything works offline.",
    points: [
      "Home-screen widgets for your next class and margin",
      "Reminders before class, deadlines and a morning briefing",
      "Offline marks and edits sync when you're back",
    ],
    visual: (
      <div className="flex items-center justify-center py-10">
        <WidgetMock className="scale-125" />
      </div>
    ),
  },
]

export default function FeaturesPage() {
  return (
    <>
      <Section className="pb-4 pt-12 sm:pt-16">
        <Container>
          <SectionHeading
            eyebrow="Features"
            title="Everything a semester throws at you."
            lead="Five tabs: Today, Plan, Subjects, Study and Me. Here's what's inside."
          />
          <nav aria-label="On this page" className="mt-8 flex flex-wrap justify-center gap-2">
            {BLOCKS.map((b) => (
              <a
                key={b.id}
                href={`#${b.id}`}
                className="rounded-full border border-m-line bg-m-surface px-4 py-2 text-sm font-bold text-m-ink hover:border-m-mint"
              >
                {b.eyebrow}
              </a>
            ))}
          </nav>
        </Container>
      </Section>

      {BLOCKS.map((b, i) => (
        <Section key={b.id} id={b.id} className={cn("scroll-mt-20", i % 2 === 1 && "bg-m-surface/60")}>
          <Container className="grid items-center gap-12 lg:grid-cols-2">
            <div className={cn(i % 2 === 1 && "lg:order-2")}>
              <Eyebrow>{b.eyebrow}</Eyebrow>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-m-ink text-balance sm:text-4xl">
                {b.title}
              </h2>
              <p className="mt-4 text-lg text-m-ink-muted">{b.body}</p>
              <ul className="mt-6 space-y-3">
                {b.points.map((p) => (
                  <li key={p} className="flex gap-3 text-m-ink">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-m-mint/15 text-m-mint-deep">
                      <Check className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="font-semibold">{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className={cn("flex justify-center", i % 2 === 1 && "lg:order-1")}>{b.visual}</div>
          </Container>
        </Section>
      ))}

      <Section>
        <Container className="text-center">
          <h2 className="text-3xl font-black text-m-ink sm:text-4xl">Ready when your semester is.</h2>
          <p className="mx-auto mt-3 max-w-xl text-lg text-m-ink-muted">
            Vespor is invite-only while we test it with students. Get on the list.
          </p>
          <div className="mt-8 flex justify-center">
            <PrimaryCta />
          </div>
        </Container>
      </Section>
    </>
  )
}
