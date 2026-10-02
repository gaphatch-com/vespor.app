import { IPhone, SCREENS } from "@/features/marketing/components/iphone"
import {
  Float,
  Reveal,
  Stagger,
  StaggerItem,
} from "@/features/marketing/components/motion"
import {
  Container,
  GradientText,
  Section,
  SectionHeading,
} from "@/features/marketing/components/ui"

/**
 * "Inside the app": a sideways-scrolling row of real screens on iPhones.
 * Taken off the home page on 2026-10-02 because the features page already
 * shows every screen; kept here so it can return with one line:
 * `<ShowcaseSection />` in `app/(marketing)/page.tsx`.
 */
const SHOWCASE: {
  screen: keyof typeof SCREENS
  title: string
  body: string
}[] = [
  {
    screen: "today",
    title: "Today",
    body: "Classes, catch-ups and what's due, the moment you open the app.",
  },
  {
    screen: "subjects",
    title: "Subjects",
    body: "Every subject's attendance in a ring, with its status in words.",
  },
  {
    screen: "subject",
    title: "What if I skip?",
    body: "See where one more absence leaves you before you decide.",
  },
  {
    screen: "catchup",
    title: "Catch up",
    body: "Forgot to mark a class? Fix it in one tap from the list.",
  },
  {
    screen: "tasks",
    title: "Tasks",
    body: "Deadlines in order, with the subject and what's overdue.",
  },
  {
    screen: "homescreen",
    title: "Widgets",
    body: "Next class and deadlines on your home screen, ticking down live.",
  },
  {
    screen: "lockscreen",
    title: "Live Activity",
    body: "A countdown on the lock screen while class is on.",
  },
]

export function ShowcaseSection() {
  return (
    <Section id="showcase" className="scroll-mt-20 overflow-hidden">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="Inside the app"
            title={
              <>
                Made for the phone <GradientText>in your pocket.</GradientText>
              </>
            }
            lead="A real iPhone and Android app, not a website in a wrapper. These are its actual screens."
          />
        </Reveal>
      </Container>
      <Stagger className="mt-14 flex snap-x snap-mandatory gap-8 overflow-x-auto px-6 pb-8 [scrollbar-width:none] sm:px-[max(1.5rem,calc((100vw-72rem)/2+1.5rem))]">
        {SHOWCASE.map((s, i) => (
          <StaggerItem
            key={s.screen}
            className="w-[250px] shrink-0 snap-center sm:w-[280px]"
          >
            <Float distance={8} duration={6 + i} delay={i * 0.4}>
              <IPhone
                screen={s.screen}
                className="w-full"
                finish={
                  i % 3 === 1 ? "blue" : i % 3 === 2 ? "orange" : "silver"
                }
              />
            </Float>
            <h3 className="mt-6 text-center text-lg font-black text-m-ink">
              {s.title}
            </h3>
            <p className="mt-1 text-center text-sm text-m-ink-muted">
              {s.body}
            </p>
          </StaggerItem>
        ))}
      </Stagger>
    </Section>
  )
}
