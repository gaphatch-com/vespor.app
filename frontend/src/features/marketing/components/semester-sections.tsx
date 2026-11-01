import Link from "next/link"
import { SemesterEssentials } from "./semester-essentials"
import { ArrowDown, ArrowRight, Bell, Check } from "lucide-react"
import { Container, Eyebrow, Section } from "./ui"
import { Reveal, Stagger, StaggerItem } from "./motion"
import { AttendanceArtwork, ScrollLayer } from "./story-motion"
import { BunkDemo } from "./bunk-demo"
import { TimetablePreview } from "./timetable-preview"
import { WidgetImage } from "./widget-image"
import { WaitlistForm } from "./waitlist-form"
import { FAQ, FaqList } from "../faq"
import { PRO_PRICE } from "../marketing"

function Chapter({
  number,
  children,
}: {
  number: string
  children: React.ReactNode
}) {
  return (
    <p className="mb-5 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-m-mint-deep">
      <span className="font-mono text-m-ink-muted">{number}</span>
      <span className="h-px w-8 bg-m-line" />
      {children}
    </p>
  )
}

/** The lower homepage: product-led chapters, with the phone demo intentionally paused. */
export function SemesterSections() {
  return (
    <div className="semester-story">
      <Section className="pt-0">
        <Container>
          <Reveal>
            <div className="feature-opener grid overflow-hidden border border-m-line bg-m-surface lg:grid-cols-[0.9fr_1.1fr]">
              <div className="feature-manifesto flex flex-col justify-center p-7 sm:p-12">
                <Chapter number="01">Attendance, without the guesswork</Chapter>
                <h2 className="max-w-md text-3xl leading-tight sm:text-5xl">
                  Know where you stand.
                  <br />
                  <span className="text-m-mint-deep">Before you skip.</span>
                </h2>
                <p className="mt-5 max-w-sm leading-relaxed text-m-ink-muted">
                  Your attendance, your college&rsquo;s rules, and a clear
                  answer for every subject. Catch up on unmarked classes in
                  seconds; they never count as absences.
                </p>
                <a
                  href="#bunk-demo"
                  className="mt-8 inline-flex items-center gap-2 self-start border-b border-m-mint pb-1 text-sm font-semibold text-m-mint-deep"
                >
                  Try the bunk calculator{" "}
                  <ArrowDown className="h-4 w-4" aria-hidden />
                </a>
              </div>
              <AttendanceArtwork />
            </div>
          </Reveal>
        </Container>
      </Section>

      <SemesterEssentials />
      <Section
        id="bunk-demo"
        className="scroll-mt-20 border-y border-m-line bg-m-surface"
      >
        <Container>
          <div className="grid gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
            <Reveal>
              <Chapter number="02">Run the numbers</Chapter>
              <h2 className="text-4xl leading-tight sm:text-5xl">
                One more class.
                <br />
                Or a little room
                <br className="hidden lg:block" /> to breathe.
              </h2>
              <p className="mt-5 max-w-sm leading-relaxed text-m-ink-muted">
                Put in your attendance and try skipping a class. See your margin
                change before you make the call.
              </p>
              <div className="mt-8 border-t border-m-line pt-5 text-xs leading-relaxed text-m-ink-muted">
                Unmarked classes aren&rsquo;t absences.
                <br />
                Cancelled classes don&rsquo;t count.
              </div>
            </Reveal>
            <Reveal delay={0.1} className="semester-calculator min-w-0">
              <BunkDemo />
            </Reveal>
          </div>
        </Container>
      </Section>

      <Section>
        <Container className="grid items-center gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-12">
          <Reveal>
            <Chapter number="03">Your timetable</Chapter>
            <h2 className="text-4xl leading-tight sm:text-5xl">
              See the week.
              <br />
              Plan around it.
            </h2>
            <p className="mt-5 max-w-sm leading-relaxed text-m-ink-muted">
              Keep your class times and rooms together. See the gaps between
              lectures and plan your study time around your actual schedule.
            </p>
            <ul className="mt-7 space-y-3 text-sm">
              {[
                "Your weekly class timetable",
                "Room details for every class",
                "Study blocks in your free time",
              ].map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <Check className="h-4 w-4 text-m-mint-deep" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.08} className="min-w-0">
            <TimetablePreview />
          </Reveal>
        </Container>
      </Section>

      <Section className="widget-chapter border-y border-m-line">
        <Container>
          <Reveal className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <div>
              <Chapter number="04">Widgets and Live Activities</Chapter>
              <h2 className="text-4xl leading-tight sm:text-5xl">
                Your day, before
                <br />
                you open the app.
              </h2>
            </div>
            <div className="max-w-md lg:justify-self-end">
              <p className="leading-relaxed text-m-ink-muted">
                Next class, attendance and deadlines on your home screen.
                Lock-screen widgets and Live Activities keep the current class
                in view.
              </p>
              <p className="mt-5 inline-flex items-center gap-2 text-sm text-m-mint-deep">
                <Bell className="h-4 w-4" aria-hidden /> Reminders before class
                and deadlines.
              </p>
            </div>
          </Reveal>
          <Stagger className="mt-12 grid min-w-0 items-start gap-7 md:grid-cols-3">
            <StaggerItem className="space-y-6">
              <figure>
                <WidgetImage name="next-medium" className="w-full" />
                <figcaption className="mt-3 text-xs text-m-ink-muted">
                  Next class and today&rsquo;s timetable
                </figcaption>
              </figure>
              <figure>
                <WidgetImage name="attendance-medium" className="w-full" />
                <figcaption className="mt-3 text-xs text-m-ink-muted">
                  Attendance across your subjects
                </figcaption>
              </figure>
              <figure>
                <WidgetImage name="due-medium" className="w-full" />
                <figcaption className="mt-3 text-xs text-m-ink-muted">
                  Upcoming and overdue tasks
                </figcaption>
              </figure>
            </StaggerItem>
            <StaggerItem className="space-y-6">
              <figure>
                <ScrollLayer reverse>
                  <WidgetImage name="day-large" className="w-full" />
                </ScrollLayer>
                <figcaption className="mt-3 text-xs text-m-ink-muted">
                  Your timetable, attendance and tasks together
                </figcaption>
              </figure>
              <figure>
                <WidgetImage name="lock-widgets" className="w-full" />
                <figcaption className="mt-3 text-xs text-m-ink-muted">
                  Lock-screen widgets
                </figcaption>
              </figure>
            </StaggerItem>
            <StaggerItem className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <figure>
                  <WidgetImage name="next-small" className="w-full" />
                  <figcaption className="mt-3 text-xs text-m-ink-muted">
                    Next class
                  </figcaption>
                </figure>
                <figure>
                  <WidgetImage name="attendance-small" className="w-full" />
                  <figcaption className="mt-3 text-xs text-m-ink-muted">
                    Attendance margin
                  </figcaption>
                </figure>
              </div>
              <figure className="w-[calc(50%-8px)]">
                <WidgetImage name="due-small" className="w-full" />
                <figcaption className="mt-3 text-xs text-m-ink-muted">
                  Due soon
                </figcaption>
              </figure>
              <div className="border-t border-m-line pt-5">
                <p className="text-sm font-medium">Works beyond the app.</p>
                <p className="mt-2 text-sm leading-relaxed text-m-ink-muted">
                  Choose a size for your home screen. See class progress on your
                  lock screen without opening Vespor.
                </p>
              </div>
            </StaggerItem>
          </Stagger>
        </Container>
      </Section>

      <Section>
        <Container>
          <Reveal>
            <div className="grid gap-5 border-b border-m-line pb-10 md:grid-cols-2">
              <div>
                <Chapter number="05">Room to grow</Chapter>
                <h2 className="text-4xl sm:text-5xl">
                  Free essentials.
                  <br />
                  Optional Pro.
                </h2>
              </div>
              <p className="max-w-sm self-end leading-relaxed text-m-ink-muted md:justify-self-end">
                The everyday essentials are free. Add Student Pro when you want
                more room for your subjects, files and revision.
              </p>
            </div>
          </Reveal>
          <Stagger className="mt-8 grid gap-6 md:grid-cols-2">
            {[
              {
                name: "Free",
                price: "\u20b90",
                period: "to get started",
                note: "Your everyday essentials",
                items: [
                  "Attendance and bunk calculator",
                  "Timetable, tasks, marks and CGPA",
                  "Reminders and widgets",
                  "Up to 5 subjects",
                ],
                pro: false,
              },
              {
                name: "Student Pro",
                price: PRO_PRICE,
                period: "/ month",
                note: "For a fuller semester",
                items: [
                  "Everything in Free",
                  "Unlimited subjects and AI",
                  "Exam study plan",
                  "10 GB for your files",
                ],
                pro: true,
              },
            ].map((plan) => (
              <StaggerItem key={plan.name}>
                <div
                  className={
                    plan.pro
                      ? "h-full rounded-xl border border-m-mint bg-m-mint/[0.04] p-7 sm:p-10"
                      : "h-full rounded-xl border border-m-line bg-m-surface p-7 sm:p-10"
                  }
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-2xl">{plan.name}</h3>
                    {plan.pro && (
                      <span className="font-mono text-[10px] uppercase tracking-wider text-m-mint-deep">
                        Available after launch
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-m-ink-muted">{plan.note}</p>
                  <p className="my-8 text-5xl font-semibold tracking-tight">
                    {plan.price}
                    <span className="ml-3 text-sm font-normal tracking-normal text-m-ink-muted">
                      {plan.period}
                    </span>
                  </p>
                  <ul className="space-y-4 border-t border-m-line pt-6">
                    {plan.items.map((item) => (
                      <li key={item} className="flex items-start gap-3 text-sm">
                        <Check
                          className="h-4 w-4 shrink-0 text-m-mint-deep"
                          aria-hidden
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </StaggerItem>
            ))}
          </Stagger>
          <Link
            href="/pricing"
            className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-m-mint-deep"
          >
            Compare every feature <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </Container>
      </Section>

      <Section className="border-t border-m-line pt-12">
        <Container className="grid gap-10 lg:grid-cols-[0.65fr_1.35fr] lg:gap-20">
          <Reveal>
            <Chapter number="06">Good questions</Chapter>
            <h2 className="text-4xl sm:text-5xl">Questions about Vespor.</h2>
            <Link
              href="/faq"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-m-mint-deep"
            >
              All questions <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </Reveal>
          <Reveal className="semester-faq">
            <FaqList
              items={[FAQ[0].items[0], FAQ[4].items[0], FAQ[2].items[0]]}
            />
          </Reveal>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <Reveal>
            <div className="final-invitation grid gap-8 rounded-2xl border border-m-line bg-m-line/35 p-7 sm:p-12 lg:grid-cols-2 lg:items-center lg:gap-16">
              <div>
                <Eyebrow>Early access</Eyebrow>
                <h2 className="mt-3 text-4xl sm:text-5xl">
                  Join the waitlist.
                </h2>
                <p className="mt-4 max-w-sm text-sm leading-relaxed text-m-ink-muted">
                  Join the waitlist. We&rsquo;ll send your invite when Vespor is
                  ready for you.
                </p>
              </div>
              <div className="min-w-0">
                <WaitlistForm location="home" />
                <p className="mt-4 text-xs text-m-ink-muted">
                  Coming to iPhone and Android.
                </p>
              </div>
            </div>
          </Reveal>
        </Container>
      </Section>
    </div>
  )
}
