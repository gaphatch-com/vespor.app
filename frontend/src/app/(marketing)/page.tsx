import { Check, CheckCircle2 } from "lucide-react"
import { IPhone } from "@/features/marketing/components/iphone"
import {
  Float,
  HeroStage,
  Reveal,
} from "@/features/marketing/components/motion"
import { StackRibbon } from "@/features/marketing/components/stack-ribbon"
import {
  Backdrop,
  Container,
  GlassCard,
  GradientText,
  Section,
  SectionHeading,
} from "@/features/marketing/components/ui"
import { SITE_MODE } from "@/features/marketing/marketing"
import { TeaserHome } from "@/features/marketing/components/teaser-home"
import { SemesterSections } from "@/features/marketing/components/semester-sections"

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
    {
      "@type": "Offer",
      price: "99",
      priceCurrency: "INR",
      name: "Student Pro (monthly)",
    },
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
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden pb-10 pt-12 sm:pt-20">
        <Backdrop fade />
        <Container className="text-center">
          <Reveal delay={0.05}>
            <h1 className="mx-auto max-w-4xl text-5xl font-black leading-[1.02] tracking-tight text-m-ink text-balance sm:text-7xl">
              Your whole semester, on{" "}
              <GradientText>one calm screen.</GradientText>
            </h1>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-m-ink-muted text-pretty sm:text-xl">
              Attendance you can trust, a timetable that reminds you, marks and
              CGPA in one place, and AI study tools. On iPhone and Android.
            </p>
          </Reveal>
          <Reveal delay={0.15}>
            <ul className="mt-9 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm font-bold text-m-ink-muted">
              {["Free to start", "Works offline", "Your data stays yours"].map(
                (t) => (
                  <li key={t} className="flex items-center gap-1.5">
                    <Check className="h-4 w-4 text-m-mint-deep" aria-hidden />{" "}
                    {t}
                  </li>
                )
              )}
            </ul>
          </Reveal>
        </Container>

        <div className="relative mt-10">
          <HeroStage
            center={
              <Float distance={5} duration={7}>
                <IPhone
                  screen="today"
                  priority
                  className="w-[270px] sm:w-[310px]"
                />
              </Float>
            }
            left={
              <IPhone screen="subjects" finish="blue" className="w-[250px]" />
            }
            right={
              <IPhone
                screen="lockscreen"
                finish="orange"
                className="w-[250px]"
              />
            }
            chips={
              <>
                <Float
                  className="absolute left-[4%] top-[18%] z-20 hidden lg:block"
                  delay={0.5}
                >
                  <GlassCard className="flex items-center gap-3 px-4 py-3">
                    <CheckCircle2
                      className="h-6 w-6 text-m-mint-deep"
                      aria-hidden
                    />
                    <div className="text-left">
                      <p className="text-sm font-black text-m-ink">
                        Marked present
                      </p>
                      <p className="text-xs text-m-ink-muted">
                        Data Structures · 09:00
                      </p>
                    </div>
                  </GlassCard>
                </Float>
                <Float
                  className="absolute right-[3%] top-[30%] z-20 hidden lg:block"
                  delay={1.2}
                  distance={12}
                >
                  <GlassCard className="px-4 py-3 text-left">
                    <p className="text-xs font-black tracking-wide text-m-ink-muted">
                      NEXT CLASS
                    </p>
                    <p className="text-sm font-black text-m-ink">
                      Mathematics III · 12:00
                    </p>
                  </GlassCard>
                </Float>
                <Float
                  className="absolute bottom-[14%] left-[10%] z-20 hidden lg:block"
                  delay={2}
                  distance={8}
                >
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
                  One workspace.{" "}
                  <GradientText>Built around your semester.</GradientText>
                </>
              }
              lead="Today, Plan, Subjects, Study and Me: the things you used to keep in three apps, a notebook and your head."
            />
          </Reveal>
        </Container>
      </Section>
      <SemesterSections />
    </>
  )
}
