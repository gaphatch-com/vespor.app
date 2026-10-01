import Link from "next/link"
import {
  Bell,
  CalendarDays,
  Check,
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
import { PhoneAttendance, PhoneToday, WidgetMock } from "@/features/marketing/components/phones"
import {
  Card,
  Chip,
  Container,
  Eyebrow,
  PrimaryCta,
  Section,
  SectionHeading,
  SecondaryLink,
} from "@/features/marketing/components/ui"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"
import { FAQ, FaqList } from "@/features/marketing/faq"
import { PRO_PRICE } from "@/features/marketing/marketing"

const FEATURES = [
  {
    icon: Sun,
    title: "Today",
    body: "Your classes, what's due and where your attendance stands, the moment you open the app.",
    href: "/features#today",
  },
  {
    icon: ListChecks,
    title: "Attendance",
    body: "Mark a class in one tap. See exactly how many you can miss, in words, not guesswork.",
    href: "/features#attendance",
  },
  {
    icon: GraduationCap,
    title: "Marks and CGPA",
    body: "Quizzes, mid-sems and final grades in one place, with your CGPA worked out for you.",
    href: "/features#marks",
  },
  {
    icon: CalendarDays,
    title: "Plan",
    body: "Timetable, a worklist ranked by what's urgent, study blocks, a focus timer and habits.",
    href: "/features#plan",
  },
  {
    icon: Sparkles,
    title: "Study",
    body: "Flashcards and quizzes from your notes, explanations when you're stuck, and an exam plan.",
    href: "/features#study",
  },
]

const NATIVE = [
  { icon: LayoutGrid, title: "Widgets", body: "Your next class and margin on the home screen, no unlocking needed." },
  { icon: Bell, title: "Reminders", body: "A nudge before class and before deadlines, and a short morning briefing." },
  { icon: CloudOff, title: "Works offline", body: "Mark attendance in a basement lab. It syncs when you're back online." },
]

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "Vespor",
  applicationCategory: "EducationApplication",
  operatingSystem: "iOS, Android",
  description:
    "Attendance with bunk margins, timetable, marks and CGPA, and AI study tools for college students in India.",
  offers: [
    { "@type": "Offer", price: "0", priceCurrency: "INR", name: "Free" },
    { "@type": "Offer", price: "99", priceCurrency: "INR", name: "Student Pro (monthly)" },
  ],
}

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* 1. Hero */}
      <Section className="overflow-hidden pt-10 sm:pt-16">
        <Container className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <Eyebrow>Built for Indian college students</Eyebrow>
            <h1 className="mt-3 text-4xl font-black leading-[1.05] tracking-tight text-m-ink text-balance sm:text-6xl">
              Your whole semester, on one calm screen.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-m-ink-muted text-pretty sm:text-xl">
              Attendance you can trust, a timetable that reminds you, marks and CGPA in one place, and an AI study
              buddy. On iPhone and Android.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryCta />
              <SecondaryLink href="#bunk-demo">See how it works</SecondaryLink>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm font-bold text-m-ink-muted">
              {["Free to start", "Works offline", "Your data stays yours"].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-m-mint-deep" aria-hidden /> {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative flex justify-center">
            <div aria-hidden className="absolute inset-x-8 top-10 bottom-10 rounded-full bg-m-mint/20 blur-3xl" />
            <PhoneToday />
            <Mascot pose="waving" size={96} className="absolute -bottom-2 left-2 hidden sm:block lg:-left-6" />
          </div>
        </Container>
      </Section>

      {/* 2. Bunk margin demo */}
      <Section id="bunk-demo" className="scroll-mt-20 bg-m-surface/60">
        <Container>
          <SectionHeading
            eyebrow="Try it"
            title="Can I skip the next class?"
            lead="Put in your numbers. Vespor answers the way the app does, with the same maths, in plain words."
          />
          <div className="mt-10">
            <BunkDemo />
          </div>
          <p className="mt-4 text-center text-sm text-m-ink-muted">
            Unmarked classes never count as absences. Cancelled ones don&rsquo;t count at all.
          </p>
        </Container>
      </Section>

      {/* 3. Feature grid */}
      <Section>
        <Container>
          <SectionHeading eyebrow="Everything in one app" title="Five tabs. Your whole college life." />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {FEATURES.map((f) => (
              <Link
                key={f.title}
                href={f.href}
                className="group rounded-3xl border border-m-line bg-m-surface p-6 transition-colors hover:border-m-mint"
              >
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-m-mint/15 text-m-mint-deep">
                  <f.icon className="h-6 w-6" aria-hidden />
                </span>
                <h3 className="mt-4 text-lg font-black text-m-ink">{f.title}</h3>
                <p className="mt-1 text-sm text-m-ink-muted">{f.body}</p>
              </Link>
            ))}
          </div>
        </Container>
      </Section>

      {/* 4. Native strip */}
      <Section className="bg-m-surface/60">
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading
              align="left"
              eyebrow="Made for your phone"
              title="It's there before you open it."
              lead="Vespor is a real iPhone and Android app, not a website in a wrapper."
            />
            <div className="mt-8 space-y-5">
              {NATIVE.map((n) => (
                <div key={n.title} className="flex gap-4">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-m-butter text-m-on-butter">
                    <n.icon className="h-5 w-5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-black text-m-ink">{n.title}</h3>
                    <p className="text-m-ink-muted">{n.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-6 sm:flex-row-reverse">
            <PhoneAttendance className="hidden sm:block" />
            <WidgetMock />
          </div>
        </Container>
      </Section>

      {/* 5. AI study */}
      <Section>
        <Container className="grid items-center gap-12 lg:grid-cols-2">
          <SectionHeading
            align="left"
            eyebrow="AI study tools"
            title="Revise with cards made from your own notes."
            lead="Turn a chapter into flashcards and a quick quiz, get a concept explained simply, and on Pro, a day-by-day plan for exam week."
          />
          <FlashcardDemo />
        </Container>
      </Section>

      {/* 6. Free vs Pro teaser */}
      <Section className="bg-m-surface/60">
        <Container>
          <SectionHeading eyebrow="Pricing" title="Free for the everyday. Pro for exam season." />
          <div className="mx-auto mt-10 grid max-w-3xl gap-4 md:grid-cols-2">
            <Card>
              <h3 className="text-xl font-black text-m-ink">Free</h3>
              <p className="mt-1 text-3xl font-black text-m-ink">₹0</p>
              <p className="mt-3 text-m-ink-muted">
                Attendance, timetable, tasks, marks and CGPA, reminders and widgets. Up to 5 subjects.
              </p>
            </Card>
            <Card className="border-2 border-m-mint">
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-black text-m-ink">Student Pro</h3>
                <Chip>After launch</Chip>
              </div>
              <p className="mt-1 text-3xl font-black text-m-ink">
                {PRO_PRICE}
                <span className="text-base font-bold text-m-ink-muted"> / month</span>
              </p>
              <p className="mt-3 text-m-ink-muted">
                Everything in Free, plus the exam study plan, unlimited subjects and AI, and 10 GB for files.
              </p>
            </Card>
          </div>
          <p className="mt-6 text-center">
            <Link href="/pricing" className="font-extrabold text-m-mint-deep underline-offset-4 hover:underline">
              Compare plans
            </Link>
          </p>
        </Container>
      </Section>

      {/* 7. FAQ teaser and final CTA */}
      <Section>
        <Container className="grid gap-12 lg:grid-cols-2">
          <div>
            <SectionHeading align="left" eyebrow="Questions" title="Quick answers" />
            <div className="mt-8">
              <FaqList items={[FAQ[0].items[0], FAQ[4].items[0], FAQ[2].items[0]]} />
            </div>
            <p className="mt-4">
              <Link href="/faq" className="font-extrabold text-m-mint-deep underline-offset-4 hover:underline">
                All questions
              </Link>
            </p>
          </div>
          <Card className="self-start p-8 sm:p-10">
            <Mascot pose="celebrating" size={88} />
            <h2 className="mt-4 text-3xl font-black text-m-ink">Be first in your college.</h2>
            <p className="mt-2 text-m-ink-muted">
              Vespor is invite-only while we test it with students. Leave your email and we&rsquo;ll send your
              invite.
            </p>
            <div className="mt-6">
              <WaitlistForm compact location="home" />
            </div>
          </Card>
        </Container>
      </Section>
    </>
  )
}
