import Image from "next/image"
import Link from "next/link"
import {
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  CloudOff,
  GraduationCap,
  LayoutGrid,
  ListChecks,
  Sparkles,
  Sun,
} from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import { BunkDemo } from "@/features/marketing/components/bunk-demo"
import { FlashcardDemo } from "@/features/marketing/components/flashcard-demo"
import { IPhone, SCREENS } from "@/features/marketing/components/iphone"
import { Float, HeroStage, Marquee, Reveal, Stagger, StaggerItem, TiltCard } from "@/features/marketing/components/motion"
import { OfflineMock, ScreenCrop } from "@/features/marketing/components/showcase"
import { StackRibbon } from "@/features/marketing/components/stack-ribbon"
import { WidgetImage } from "@/features/marketing/components/widget-image"
import {
  Backdrop,
  Card,
  Chip,
  Container,
  Eyebrow,
  GlassCard,
  GradientText,
  PrimaryCta,
  Section,
  SectionHeading,
  SecondaryLink,
} from "@/features/marketing/components/ui"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"
import { FAQ, FaqList } from "@/features/marketing/faq"
import { PRO_PRICE, SITE_MODE } from "@/features/marketing/marketing"
import { TeaserHome } from "@/features/marketing/components/teaser-home"

const RIBBON = [
  { icon: ListChecks, label: "Bunk calculator" },
  { icon: Sun, label: "Today at a glance" },
  { icon: CalendarDays, label: "Timetable" },
  { icon: GraduationCap, label: "Marks and CGPA" },
  { icon: Bell, label: "Class reminders" },
  { icon: LayoutGrid, label: "Home-screen widgets" },
  { icon: CloudOff, label: "Works offline" },
  { icon: Sparkles, label: "AI flashcards" },
  { icon: Clock, label: "Focus timer" },
]

const SHOWCASE: { screen: keyof typeof SCREENS; title: string; body: string }[] = [
  { screen: "today", title: "Today", body: "Classes, catch-ups and what's due, the moment you open the app." },
  { screen: "subjects", title: "Subjects", body: "Every subject's attendance in a ring, with its status in words." },
  { screen: "subject", title: "What if I skip?", body: "See where one more absence leaves you before you decide." },
  { screen: "catchup", title: "Catch up", body: "Forgot to mark a class? Fix it in one tap from the list." },
  { screen: "tasks", title: "Tasks", body: "Deadlines in order, with the subject and what's overdue." },
  { screen: "homescreen", title: "Widgets", body: "Next class and deadlines on your home screen, ticking down live." },
  { screen: "lockscreen", title: "Live Activity", body: "A countdown on the lock screen while class is on." },
]

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Vespor",
  applicationCategory: "EducationApplication",
  operatingSystem: "iOS, Android",
  description:
    "Attendance with bunk margins, timetable, marks and CGPA, and AI study tools for college students.",
  offers: [
    { "@type": "Offer", price: "0", priceCurrency: "INR", name: "Free" },
    { "@type": "Offer", price: "99", priceCurrency: "INR", name: "Student Pro (monthly)" },
  ],
}

export default function HomePage() {
  // Before launch the site keeps the product under wraps (see SITE_MODE).
  if (SITE_MODE === "teaser") return <TeaserHome />
  return <FullHome />
}

function FullHome() {
  return (
    <>
      {/* Static first-party data only: safe to inline as JSON-LD. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden pb-10 pt-12 sm:pt-20">
        <Backdrop />
        <Container className="text-center">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/70 py-1.5 pl-1.5 pr-4 text-sm font-bold text-m-ink shadow-sm backdrop-blur">
              <Mascot size={26} /> Built for college students
            </span>
          </Reveal>
          <Reveal delay={0.05}>
            <h1 className="mx-auto mt-6 max-w-4xl text-5xl font-black leading-[1.02] tracking-tight text-m-ink text-balance sm:text-7xl">
              Your whole semester, on <GradientText>one calm screen.</GradientText>
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-m-ink-muted text-pretty sm:text-xl">
              Attendance you can trust, a timetable that reminds you, marks and CGPA in one place, and an AI study
              buddy. On iPhone and Android.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
              <PrimaryCta className="min-h-14 px-8 text-lg" />
              <SecondaryLink href="#showcase" className="min-h-14 px-8 text-lg">
                See the app
              </SecondaryLink>
            </div>
            <ul className="mt-7 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-bold text-m-ink-muted">
              {["Free to start", "Works offline", "Your data stays yours"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-m-mint-deep" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </Container>

        <div className="relative mt-10">
          <HeroStage
            center={<IPhone screen="today" priority className="w-[270px] sm:w-[310px]" />}
            left={<IPhone screen="subjects" finish="blue" className="w-[250px]" />}
            right={<IPhone screen="lockscreen" finish="orange" className="w-[250px]" />}
            chips={
              <>
                <Float className="absolute left-[4%] top-[18%] z-20 hidden lg:block" delay={0.5}>
                  <GlassCard className="flex items-center gap-3 px-4 py-3">
                    <CheckCircle2 className="h-6 w-6 text-m-mint-deep" aria-hidden />
                    <div className="text-left">
                      <p className="text-sm font-black text-m-ink">Marked present</p>
                      <p className="text-xs text-m-ink-muted">Data Structures · 09:00</p>
                    </div>
                  </GlassCard>
                </Float>
                <Float className="absolute right-[3%] top-[30%] z-20 hidden lg:block" delay={1.2} distance={12}>
                  <GlassCard className="px-4 py-3 text-left">
                    <p className="text-xs font-black tracking-wide text-m-ink-muted">NEXT CLASS</p>
                    <p className="text-sm font-black text-m-ink">Mathematics III · 12:00</p>
                  </GlassCard>
                </Float>
                <Float className="absolute bottom-[14%] left-[10%] z-20 hidden lg:block" delay={2} distance={8}>
                  <GlassCard className="flex items-center gap-2 bg-m-butter/90 px-4 py-3 text-m-on-butter">
                    <span className="text-2xl font-black">1</span>
                    <span className="text-left text-xs font-bold leading-tight">
                      class to spare
                      <br />
                      in Data Structures
                    </span>
                  </GlassCard>
                </Float>
              </>
            }
          />
          <p className="mt-2 text-center text-xs text-m-ink-muted">Real screens from the Vespor iPhone app.</p>
        </div>
      </section>

      <StackRibbon />

      {/* ── Bento ────────────────────────────────────────────────────── */}
      <Section className="relative isolate">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Everything in one app"
              title={
                <>
                  Five tabs. <GradientText>Your whole college life.</GradientText>
                </>
              }
              lead="Today, Plan, Subjects, Study and Me: the things you used to keep in three apps, a notebook and your head."
            />
          </Reveal>

          <Stagger className="mt-14 grid auto-rows-[minmax(220px,auto)] gap-4 md:grid-cols-3">
            <StaggerItem className="md:col-span-2 md:row-span-2">
              <TiltCard className="h-full">
                <div className="relative flex h-full flex-col overflow-hidden rounded-[32px] bg-gradient-to-br from-[#e3f7ec] via-white to-[#e1f2fb] p-7 ring-1 ring-m-line sm:p-9">
                  <Chip>Attendance</Chip>
                  <h3 className="mt-4 max-w-md text-3xl font-black tracking-tight text-m-ink sm:text-4xl">
                    Know exactly how many classes you can miss.
                  </h3>
                  <p className="mt-3 max-w-md text-m-ink-muted">
                    One sentence per subject: classes to spare, or how many in a row to recover. Unmarked classes
                    never count as absences.
                  </p>
                  <div className="mt-8 grid flex-1 grid-cols-2 items-end gap-4">
                    <ScreenCrop screen="subjects" className="aspect-[4/5]" />
                    <ScreenCrop screen="subject" className="aspect-[4/5]" />
                  </div>
                </div>
              </TiltCard>
            </StaggerItem>

            <StaggerItem>
              <TiltCard className="h-full">
                <div className="flex h-full flex-col overflow-hidden rounded-[32px] bg-m-butter p-7 text-m-on-butter">
                  <h3 className="text-2xl font-black">Catch up in seconds</h3>
                  <p className="mt-2 text-sm font-semibold opacity-80">Forgot to mark a class? It waits for you.</p>
                  <ScreenCrop screen="catchup" className="mt-6 aspect-[5/4] flex-1" position="center" />
                </div>
              </TiltCard>
            </StaggerItem>

            <StaggerItem>
              <TiltCard className="h-full">
                <Card className="flex h-full flex-col overflow-hidden">
                  <Chip tone="coral">Tasks</Chip>
                  <h3 className="mt-3 text-2xl font-black text-m-ink">Deadlines, in order</h3>
                  <p className="mt-2 text-sm text-m-ink-muted">Overdue first, then today, then what&rsquo;s next.</p>
                  <ScreenCrop screen="tasks" className="mt-6 aspect-[5/4] flex-1" />
                </Card>
              </TiltCard>
            </StaggerItem>

            <StaggerItem>
              <TiltCard className="h-full">
                <div className="flex h-full flex-col justify-between overflow-hidden rounded-[32px] bg-gradient-to-br from-m-sky/60 to-[#d8f0fb] p-7">
                  <div>
                    <h3 className="text-2xl font-black text-m-ink">On your home screen</h3>
                    <p className="mt-2 text-sm text-m-ink">Next class and your margin, without unlocking.</p>
                  </div>
                  <Float distance={6} duration={5}>
                    <WidgetImage name="next-small" className="mx-auto mt-6 w-40" />
                  </Float>
                </div>
              </TiltCard>
            </StaggerItem>

            <StaggerItem>
              <TiltCard className="h-full">
                <div className="flex h-full flex-col justify-between rounded-[32px] bg-gradient-to-br from-[#eef0ff] to-[#f6f2ff] p-7 text-m-ink ring-1 ring-m-line">
                  <div>
                    <h3 className="text-2xl font-black">Basement lab? Fine.</h3>
                    <p className="mt-2 text-sm text-m-ink-muted">
                      Mark attendance and tick tasks offline. Everything syncs when you&rsquo;re back.
                    </p>
                  </div>
                  <div className="mt-6">
                    <OfflineMock />
                  </div>
                </div>
              </TiltCard>
            </StaggerItem>

            <StaggerItem>
              <TiltCard className="h-full">
                <Card className="flex h-full flex-col justify-between">
                  <div>
                    <Chip tone="neutral">Marks and CGPA</Chip>
                    <h3 className="mt-3 text-2xl font-black text-m-ink">Your CGPA, worked out</h3>
                    <p className="mt-2 text-sm text-m-ink-muted">
                      Log quizzes and mid-sems; add published grades on your college&rsquo;s scale.
                    </p>
                  </div>
                  <div className="mt-6 flex items-end gap-2" aria-hidden>
                    {[46, 62, 54, 78, 70, 90].map((h, i) => (
                      <span
                        key={i}
                        className="flex-1 rounded-t-xl bg-gradient-to-t from-m-mint-deep to-m-mint"
                        style={{ height: `${h}px` }}
                      />
                    ))}
                  </div>
                </Card>
              </TiltCard>
            </StaggerItem>
          </Stagger>
        </Container>
      </Section>

      {/* ── Ribbon ───────────────────────────────────────────────────── */}
      <div className="border-y border-m-line/70 bg-white/60 py-5">
        <Marquee>
          {RIBBON.map((r) => (
            <span
              key={r.label}
              className="inline-flex items-center gap-2 rounded-full border border-m-line bg-white px-4 py-2 text-sm font-bold text-m-ink shadow-sm"
            >
              <r.icon className="h-4 w-4 text-m-mint-deep" aria-hidden /> {r.label}
            </span>
          ))}
        </Marquee>
      </div>

      {/* ── Widgets and Live Activity ───────────────────────────────── */}
      <Section className="relative isolate overflow-hidden">
        <Backdrop className="opacity-80" />
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Widgets and Live Activities"
              title={
                <>
                  Your day, <GradientText>before you unlock.</GradientText>
                </>
              }
              lead="A live countdown on the lock screen and in the Dynamic Island while class is on, and widgets that keep moving through the day, even offline."
            />
          </Reveal>
          <div className="mt-14 grid items-center gap-10 lg:grid-cols-[1fr_auto_1fr]">
            <Stagger className="flex flex-col items-center gap-5 lg:items-end">
              <StaggerItem>
                <TiltCard>
                  <WidgetImage name="next-medium" className="w-[340px] max-w-full" />
                </TiltCard>
              </StaggerItem>
              <StaggerItem>
                <TiltCard>
                  <WidgetImage name="attendance-medium" className="w-[340px] max-w-full" />
                </TiltCard>
              </StaggerItem>
              <StaggerItem className="flex gap-5">
                <TiltCard>
                  <WidgetImage name="due-small" className="w-[160px]" />
                </TiltCard>
                <TiltCard>
                  <WidgetImage name="attendance-small" className="w-[160px]" />
                </TiltCard>
              </StaggerItem>
            </Stagger>
            <Reveal delay={0.1} className="flex justify-center">
              <Float distance={10} duration={7}>
                <IPhone screen="lockscreen" finish="blue" className="w-[280px] sm:w-[300px]" />
              </Float>
            </Reveal>
            <Stagger className="flex flex-col items-center gap-5 lg:items-start">
              <StaggerItem>
                <TiltCard>
                  <WidgetImage name="day-large" className="w-[300px] max-w-full" />
                </TiltCard>
              </StaggerItem>
              <StaggerItem>
                <WidgetImage name="lock-widgets" className="w-[300px] max-w-full" />
              </StaggerItem>
            </Stagger>
          </div>
          <p className="mt-6 text-center text-xs text-m-ink-muted">Real widgets from the Vespor iPhone app.</p>
        </Container>
      </Section>

      {/* ── Bunk demo ────────────────────────────────────────────────── */}
      <Section id="bunk-demo" className="relative isolate scroll-mt-20 overflow-hidden">
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-[#e6f6ee] to-transparent" />
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Try it"
              title={
                <>
                  Can I skip <GradientText>the next class?</GradientText>
                </>
              }
              lead="Put in your numbers. Vespor answers with the same maths as the app, in plain words."
            />
          </Reveal>
          <Reveal delay={0.1} className="mt-12">
            <BunkDemo />
          </Reveal>
          <p className="mt-4 text-center text-sm text-m-ink-muted">
            Unmarked classes never count as absences. Cancelled ones don&rsquo;t count at all.
          </p>
        </Container>
      </Section>

      {/* ── Showcase ─────────────────────────────────────────────────── */}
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
            <StaggerItem key={s.screen} className="w-[250px] shrink-0 snap-center sm:w-[280px]">
              <Float distance={8} duration={6 + i} delay={i * 0.4}>
                <IPhone screen={s.screen} className="w-full" finish={i % 3 === 1 ? "blue" : i % 3 === 2 ? "orange" : "silver"} />
              </Float>
              <h3 className="mt-6 text-center text-lg font-black text-m-ink">{s.title}</h3>
              <p className="mt-1 text-center text-sm text-m-ink-muted">{s.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </Section>

      {/* ── AI study ─────────────────────────────────────────────────── */}
      <Section className="relative isolate overflow-hidden">
        <Backdrop className="opacity-60" />
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="AI study tools"
              title={
                <>
                  Revise with cards made from <GradientText>your own notes.</GradientText>
                </>
              }
              lead="Turn a chapter into flashcards and a quick quiz, get a concept explained simply, and on Pro, a day-by-day plan for exam week."
            />
            <div className="mt-8 flex items-center gap-4">
              <Float distance={10} duration={4}>
                <Mascot pose="celebrating" size={88} />
              </Float>
              <p className="max-w-xs text-sm font-semibold text-m-ink-muted">
                Free includes 3 AI generations a day. Pro makes them unlimited.
              </p>
            </div>
          </Reveal>
          <Reveal delay={0.1}>
            <GlassCard className="p-6 sm:p-8">
              <FlashcardDemo />
            </GlassCard>
          </Reveal>
        </Container>
      </Section>

      {/* ── Native strip ─────────────────────────────────────────────── */}
      <Section>
        <Container>
          <Stagger className="grid gap-4 md:grid-cols-3">
            {[
              { icon: Bell, title: "Reminders that help", body: "A nudge before class and before deadlines, and a short morning briefing.", tone: "bg-m-butter text-m-on-butter" },
              { icon: LayoutGrid, title: "Widgets", body: "Your next class and margin on the home screen.", tone: "bg-m-sky/60 text-m-ink" },
              { icon: CloudOff, title: "Offline first", body: "Everything opens from the phone and syncs later.", tone: "bg-m-mint/25 text-m-ink" },
            ].map((n) => (
              <StaggerItem key={n.title}>
                <TiltCard>
                  <Card className="h-full">
                    <span className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${n.tone}`}>
                      <n.icon className="h-6 w-6" aria-hidden />
                    </span>
                    <h3 className="mt-4 text-xl font-black text-m-ink">{n.title}</h3>
                    <p className="mt-1 text-m-ink-muted">{n.body}</p>
                  </Card>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </Section>

      {/* ── Pricing teaser ───────────────────────────────────────────── */}
      <Section className="pt-0">
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="Pricing"
              title={
                <>
                  Free for the everyday. <GradientText>Pro for exam season.</GradientText>
                </>
              }
            />
          </Reveal>
          <Stagger className="mx-auto mt-12 grid max-w-4xl gap-5 md:grid-cols-2">
            <StaggerItem>
              <TiltCard className="h-full">
                <Card className="h-full p-8">
                  <h3 className="text-xl font-black text-m-ink">Free</h3>
                  <p className="mt-2 text-5xl font-black text-m-ink">₹0</p>
                  <p className="mt-4 text-m-ink-muted">
                    Attendance, timetable, tasks, marks and CGPA, reminders and widgets. Up to 5 subjects.
                  </p>
                </Card>
              </TiltCard>
            </StaggerItem>
            <StaggerItem>
              <TiltCard className="h-full">
                <div className="relative h-full overflow-hidden rounded-[28px] bg-gradient-to-br from-[#d6f5e6] via-[#eefbf4] to-[#e3f4fc] p-8 text-m-ink shadow-[0_24px_48px_-28px_rgba(47,191,135,0.7)] ring-2 ring-m-mint">
                  <div aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-m-mint/30 blur-2xl" />
                  <div className="relative flex items-center justify-between gap-2">
                    <h3 className="text-xl font-black">Student Pro</h3>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-m-mint-deep shadow-sm">
                      After launch
                    </span>
                  </div>
                  <p className="relative mt-2 text-5xl font-black">
                    {PRO_PRICE}
                    <span className="text-lg font-bold text-m-ink-muted"> / month</span>
                  </p>
                  <p className="relative mt-4 text-m-ink-muted">
                    Everything in Free, plus the exam study plan, unlimited subjects and AI, and 10 GB for files.
                  </p>
                </div>
              </TiltCard>
            </StaggerItem>
          </Stagger>
          <p className="mt-6 text-center">
            <Link href="/pricing" className="font-extrabold text-m-mint-deep underline-offset-4 hover:underline">
              Compare plans
            </Link>
          </p>
        </Container>
      </Section>

      {/* ── FAQ and final CTA ────────────────────────────────────────── */}
      <Section className="pt-0">
        <Container className="grid gap-10 lg:grid-cols-2">
          <Reveal>
            <Eyebrow>Questions</Eyebrow>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-m-ink sm:text-4xl">Quick answers</h2>
            <div className="mt-8">
              <FaqList items={[FAQ[0].items[0], FAQ[4].items[0], FAQ[2].items[0]]} />
            </div>
            <p className="mt-4">
              <Link href="/faq" className="font-extrabold text-m-mint-deep underline-offset-4 hover:underline">
                All questions
              </Link>
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="relative isolate overflow-hidden rounded-[32px] bg-gradient-to-br from-[#d9f5e7] via-white to-[#fff3cc] p-8 ring-1 ring-m-line sm:p-10">
              <Float className="absolute -right-4 -top-4" distance={10} duration={5}>
                <Mascot pose="waving" size={120} />
              </Float>
              <h2 className="max-w-xs text-3xl font-black tracking-tight text-m-ink">Be the first in.</h2>
              <p className="mt-3 max-w-sm text-m-ink-muted">
                Vespor is invite-only while we test it with students. Leave your email and we&rsquo;ll send your
                invite.
              </p>
              <div className="mt-8">
                <WaitlistForm compact location="home" />
              </div>
              <Image
                src="/app-screens/today.webp"
                alt=""
                width={440}
                height={956}
                aria-hidden
                className="pointer-events-none absolute -bottom-40 -right-10 -z-10 hidden w-48 rotate-12 rounded-[28px] opacity-25 sm:block"
              />
            </div>
          </Reveal>
        </Container>
      </Section>
    </>
  )
}
