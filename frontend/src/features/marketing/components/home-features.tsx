import { IPhone, type ScreenName } from "@/features/marketing/components/iphone"
import { PublicPageHeading } from "@/features/marketing/components/public-page-heading"
import { FeatureStack } from "@/features/marketing/components/feature-stack"
import {
  MarksPreview,
  PlanPreview,
  StudyPreview,
} from "@/features/marketing/components/previews"
import { WidgetImage } from "@/features/marketing/components/widget-image"
import { Chip, Container, Eyebrow } from "@/features/marketing/components/ui"
import { filesAndAiEnabled } from "@/lib/beta-scope"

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
  visual: Visual
  tint: string
}

const BLOCKS: Block[] = [
  {
    id: "today",
    eyebrow: "Today",
    title: "Open the app, know your day.",
    visual: { kind: "screen", screen: "today" },
    tint: "from-m-line/40",
  },
  {
    id: "attendance",
    eyebrow: "Attendance and bunk margin",
    title: "Know exactly how many you can miss.",
    visual: { kind: "screen", screen: "subject", finish: "orange" },
    tint: "from-m-butter/30",
  },
  {
    id: "tasks",
    eyebrow: "Tasks",
    title: "Deadlines that sort themselves.",
    visual: { kind: "screen", screen: "tasks", finish: "blue" },
    tint: "from-m-sky/25",
  },
  {
    id: "plan",
    eyebrow: "Plan",
    title: "A plan that fits around your classes.",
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
    visual: { kind: "native" },
    tint: "from-m-line/40",
  },
]

const VISIBLE_BLOCKS = BLOCKS.filter(
  (b) => b.id !== "study" || filesAndAiEnabled()
)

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
        className="w-full max-w-[min(230px,62vw)] sm:max-w-[300px] lg:max-w-[min(250px,24svh)]"
      />
    )
  }
  if (visual.kind === "preview") {
    return (
      <div className="flex w-full min-w-0 flex-col items-center">
        <IPhone
          label={visual.label}
          className="w-full max-w-[min(230px,62vw)] sm:max-w-[300px] lg:max-w-[min(250px,24svh)]"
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
      <IPhone
        screen="homescreen"
        className="w-full max-w-[240px] min-w-0 lg:max-w-[min(240px,24svh)]"
      />
      <div className="hidden shrink-0 flex-col gap-4 xl:flex">
        <WidgetImage name="next-small" className="w-36" />
        <WidgetImage name="due-small" className="w-36" />
      </div>
    </div>
  )
}

export function HomeFeatures() {
  return (
    <section id="features" className="scroll-mt-24">
      <div className="pt-10 sm:pt-16">
        <Container>
          <PublicPageHeading
            as="h2"
            title={
              <>
                Your semester,
                <br />
                in detail.
              </>
            }
          />
        </Container>
      </div>

      <FeatureStack
        items={VISIBLE_BLOCKS.map((b, i) => ({
          id: b.id,
          tint: b.tint,
          copy: (
            <div className="text-center">
              <Eyebrow>{b.eyebrow}</Eyebrow>
              <h3 className="mt-2 text-balance text-3xl font-black tracking-tight text-m-ink sm:text-4xl">
                {b.title}
              </h3>
            </div>
          ),
          visual: <BlockVisual visual={b.visual} priority={i === 0} />,
        }))}
      />
    </section>
  )
}
