import type { Metadata } from "next"
import { Check } from "lucide-react"
import { IPhone, type ScreenName } from "@/features/marketing/components/iphone"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
import { FeatureStack } from "@/features/marketing/components/feature-stack"
import { Reveal } from "@/features/marketing/components/motion"
import {
  MarksPreview,
  PlanPreview,
  StudyPreview,
} from "@/features/marketing/components/previews"
import { WidgetImage } from "@/features/marketing/components/widget-image"
import {
  Chip,
  Container,
  Eyebrow,
  GradientText,
  PrimaryCta,
  Section,
} from "@/features/marketing/components/ui"

export const metadata: Metadata = {
  title: "Features",
  description:
    "Today, attendance with bunk margins, tasks, timetable and planner, marks and CGPA, AI study tools, widgets, reminders and offline use. Everything Vespor does.",
  alternates: { canonical: "/features" },
}

type Visual =
  | {
      kind: "screen"
      screen: ScreenName
      finish?: "silver" | "orange" | "blue"
    }
  | { kind: "preview"; preview: "plan" | "marks" | "study"; label: string }
  | { kind: "native" }

type Block = {
  id: string
  eyebrow: string
  title: string
  body: string
  points: string[]
  visual: Visual
  tint: string
}

const BLOCKS: Block[] = [
  {
    id: "today",
    eyebrow: "Today",
    title: "Open the app, know your day.",
    body: "Your classes in order with the next one highlighted, a catch-up card for anything you forgot to mark, the subjects that need attention, and what's due.",
    points: [
      "Next class highlighted, with the room",
      "Present or absent in one tap once class starts",
      "Catch up on unmarked classes from one list",
    ],
    visual: { kind: "screen", screen: "today" },
    tint: "from-m-line/40",
  },
  {
    id: "attendance",
    eyebrow: "Attendance and bunk margin",
    title: "Know exactly how many you can miss.",
    body: "Each subject gets one sentence: how many classes you can spare, or how many in a row to recover. Try a what-if before you skip.",
    points: [
      "Present, late and excused count; absences count against you",
      "Unmarked and cancelled classes never count as absences",
      "Your college's requirement, set per subject",
    ],
    visual: { kind: "screen", screen: "subject", finish: "orange" },
    tint: "from-m-butter/30",
  },
  {
    id: "tasks",
    eyebrow: "Tasks",
    title: "Deadlines that sort themselves.",
    body: "Overdue first, then what's due today, then the rest, each with its subject. Add, edit and tick off tasks, online or not.",
    points: [
      "Due dates, subjects and priority",
      "Overdue work stands out in words and colour",
      "Changes sync when you're back online",
    ],
    visual: { kind: "screen", screen: "tasks", finish: "blue" },
    tint: "from-m-sky/25",
  },
  {
    id: "plan",
    eyebrow: "Plan",
    title: "A plan that fits around your classes.",
    body: "Your weekly timetable, a worklist ranked by what's overdue and coming up, study blocks placed in your free time, a focus timer and habits.",
    points: [
      "Edit your weekly timetable",
      "Fill a day's free gaps with study blocks",
      "A focus timer that logs your study time",
    ],
    visual: {
      kind: "preview",
      preview: "plan",
      label:
        "Preview of the Plan tab: the week strip, today's classes, a study block and a ranked worklist",
    },
    tint: "from-m-line/40",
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
    visual: {
      kind: "preview",
      preview: "marks",
      label:
        "Preview of Marks: a CGPA of 8.6 and marks per subject with suggested grades",
    },
    tint: "from-m-butter/30",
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
    visual: {
      kind: "preview",
      preview: "study",
      label: "Preview of Study: a flashcard and an exam plan",
    },
    tint: "from-m-sky/25",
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
    visual: { kind: "native" },
    tint: "from-m-line/40",
  },
]

function BlockVisual({
  visual,
  priority = false,
}: {
  visual: Visual
  priority?: boolean
}) {
  if (visual.kind === "screen") {
    return (
      <IPhone
        screen={visual.screen}
        finish={visual.finish}
        priority={priority}
        className="w-full max-w-[270px] sm:max-w-[300px] lg:max-w-[250px]"
      />
    )
  }
  if (visual.kind === "preview") {
    return (
      <div className="flex w-full min-w-0 flex-col items-center">
        <IPhone
          label={visual.label}
          className="w-full max-w-[270px] sm:max-w-[300px] lg:max-w-[250px]"
        >
          {visual.preview === "plan" ? (
            <PlanPreview />
          ) : visual.preview === "marks" ? (
            <MarksPreview />
          ) : (
            <StudyPreview />
          )}
        </IPhone>
        <Chip tone="neutral" className="mt-5 max-w-full text-center">
          Preview: arriving in the next app release
        </Chip>
      </div>
    )
  }
  return (
    <div className="flex w-full min-w-0 items-center justify-center gap-4">
      <IPhone screen="homescreen" className="w-full max-w-[240px] min-w-0" />
      <div className="hidden shrink-0 flex-col gap-4 xl:flex">
        <WidgetImage name="next-small" className="w-36" />
        <WidgetImage name="due-small" className="w-36" />
      </div>
    </div>
  )
}

export default function FeaturesPage() {
  return (
    <>
      <section className="pb-8 pt-12 sm:pt-16">
        <Container>
          <PublicPageHeading
            label="Features"
            title={
              <>
                Your semester,
                <br />
                in detail.
              </>
            }
            description="Attendance, classes, deadlines, marks and study tools. Here's what each part of Vespor does."
          />
        </Container>
      </section>

      <FeatureStack
        items={BLOCKS.map((b, i) => ({
          id: b.id,
          tint: b.tint,
          flip: i % 2 === 1,
          copy: (
            <>
              <Eyebrow>{b.eyebrow}</Eyebrow>
              <h2 className="mt-2 text-3xl font-black tracking-tight text-m-ink text-balance sm:text-4xl">
                {b.title}
              </h2>
              <p className="mt-4 text-lg text-m-ink-muted">{b.body}</p>
              <ul className="mt-6 space-y-3">
                {b.points.map((p) => (
                  <li key={p} className="flex gap-3 text-m-ink">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-m-mint/10 text-m-mint-deep">
                      <Check className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="font-semibold">{p}</span>
                  </li>
                ))}
              </ul>
            </>
          ),
          visual: <BlockVisual visual={b.visual} priority={i === 0} />,
        }))}
      />
      <div className="h-16" aria-hidden />

      <Section className="pt-0">
        <Container className="text-center">
          <Reveal>
            <h2 className="text-3xl font-black text-m-ink sm:text-5xl">
              Ready when <GradientText>your semester is.</GradientText>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-m-ink-muted">
              Vespor is invite-only while we test it with students. Get on the
              list.
            </p>
            <div className="mt-8 flex justify-center">
              <PrimaryCta className="min-h-14 px-8 text-lg" />
            </div>
          </Reveal>
        </Container>
      </Section>
    </>
  )
}
