import {
  Check,
  Hammer,
  Lock,
  Rocket,
  Shield,
  Smartphone,
  Sparkles,
} from "lucide-react"
import { Mascot } from "@/components/brand/mascot"
import {
  Float,
  Reveal,
  Stagger,
  StaggerItem,
  TiltCard,
} from "@/features/marketing/components/motion"
import { StackRibbon } from "@/features/marketing/components/stack-ribbon"
import { TeaserStage } from "@/features/marketing/components/teaser-stage"
import {
  DecodeText,
  PeekCards,
} from "@/features/marketing/components/coming-soon"
import {
  FillBar,
  Magnetic,
  Parallax,
  SparkleField,
  Spotlight,
  SpotlightCard,
  WordsReveal,
} from "@/features/marketing/components/effects"
import {
  Backdrop,
  Card,
  Container,
  GRADIENT_TEXT,
  GradientText,
  Section,
  SectionHeading,
} from "@/features/marketing/components/ui"
import { WaitlistForm } from "@/features/marketing/components/waitlist-form"

const PROMISES = [
  {
    icon: Sparkles,
    title: "Made for student life",
    body: "One calm place for the parts of college that pile up. That's all we'll say for now.",
    tint: "from-[#e3f7ec] to-white",
  },
  {
    icon: Smartphone,
    title: "iPhone and Android",
    body: "A real app for the phone you already carry to class, built from scratch for both.",
    tint: "from-[#e6f6fd] to-white",
  },
  {
    icon: Shield,
    title: "Private by design",
    body: "Your data is yours. We don't sell it, and you can delete it any time.",
    tint: "from-[#f3ecff] to-white",
  },
]

const BUILD = [
  { label: "Design", state: "done" as const, note: "Done" },
  { label: "iPhone app", state: "active" as const, note: "In development" },
  { label: "Android app", state: "next" as const, note: "Up next" },
  { label: "Launch", state: "next" as const, note: "Soon" },
]

/** The pre-launch home page: curiosity, not a feature list. */
export function TeaserHome() {
  return (
    <>
      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden pb-6 pt-12 sm:pt-20">
        <Backdrop />
        <SparkleField count={22} />
        <Spotlight>
          <Container className="text-center">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/75 px-4 py-1.5 text-sm font-extrabold text-m-ink shadow-sm backdrop-blur">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-m-mint opacity-75 motion-reduce:animate-none" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-m-mint-deep" />
                </span>
                Currently under development
              </span>
            </Reveal>
            <Reveal delay={0.05}>
              <h1 className="mx-auto mt-6 max-w-4xl text-5xl font-black leading-[1.02] tracking-tight text-m-ink text-balance sm:text-7xl">
                <WordsReveal text="Something calmer is" />{" "}
                <WordsReveal text="coming." delay={0.32} wordClassName={GRADIENT_TEXT} />
              </h1>
            </Reveal>
            <Reveal delay={0.1}>
              <p className="mx-auto mt-6 max-w-2xl text-lg text-m-ink-muted text-pretty sm:text-xl">
                Vespor is a new app for students, being built right now for
                iPhone and Android. We&rsquo;re keeping it under wraps until
                launch. Join the waitlist to be first in.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <Magnetic
                strength={0.12}
                className="mx-auto mt-9 max-w-md text-left"
              >
                <WaitlistForm compact location="teaser-hero" />
              </Magnetic>
              <p className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-m-ink-muted">
                <Rocket className="h-4 w-4 text-m-mint-deep" aria-hidden />{" "}
                Launching soon
              </p>
            </Reveal>
          </Container>
          <Parallax distance={40} className="relative mt-4">
            <TeaserStage />
          </Parallax>
        </Spotlight>
      </section>

      <StackRibbon />

      {/* ── What we can say ─────────────────────────────────────────── */}
      <Section>
        <Container>
          <Reveal>
            <SectionHeading
              eyebrow="What we can say"
              title={
                <>
                  Not everything. <GradientText>Just enough.</GradientText>
                </>
              }
            />
          </Reveal>
          <Stagger className="mt-12 grid gap-5 md:grid-cols-3">
            {PROMISES.map((p) => (
              <StaggerItem key={p.title}>
                <TiltCard className="h-full">
                  <SpotlightCard className="h-full shadow-[0_18px_40px_-26px_rgba(18,38,30,0.4)]">
                    <div className={`h-full bg-gradient-to-br ${p.tint} p-7`}>
                      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white shadow-sm">
                        <p.icon
                          className="h-6 w-6 text-m-mint-deep"
                          aria-hidden
                        />
                      </span>
                      <h3 className="mt-5 text-xl font-black text-m-ink">
                        {p.title}
                      </h3>
                      <p className="mt-2 text-m-ink-muted">{p.body}</p>
                    </div>
                  </SpotlightCard>
                </TiltCard>
              </StaggerItem>
            ))}
          </Stagger>
        </Container>
      </Section>

      {/* ── Coming soon ──────────────────────────────────────────────── */}
      <Section className="relative isolate overflow-hidden pt-0">
        <Container className="text-center">
          <Reveal>
            <p className="text-sm font-extrabold tracking-[0.3em] text-m-mint-deep">
              STAY TUNED
            </p>
            <h2 className="mt-3 font-black tracking-tight text-m-ink">
              <DecodeText
                text="COMING SOON"
                className="block bg-gradient-to-r from-[#13a06c] via-[#289a8a] to-[#2a95c4] bg-clip-text text-6xl text-transparent sm:text-8xl"
              />
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-lg text-m-ink-muted">
              Three locked cards. One hint each. Go on, take a peek.
            </p>
          </Reveal>
          <div className="mx-auto mt-10 max-w-4xl">
            <PeekCards />
          </div>
        </Container>
      </Section>

      {/* ── Build status ─────────────────────────────────────────────── */}
      <Section className="pt-0">
        <Container className="grid items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <SectionHeading
              align="left"
              eyebrow="Build log"
              title={
                <>
                  Being built, <GradientText>right now.</GradientText>
                </>
              }
              lead="We're a small team making something students actually want to open every day. Here's where things stand."
            />
          </Reveal>
          <Reveal delay={0.1}>
            <Card className="p-7 sm:p-8">
              <ol className="space-y-5">
                {BUILD.map((step) => (
                  <li key={step.label} className="flex items-center gap-4">
                    <span
                      className={
                        step.state === "done"
                          ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-m-mint text-m-on-mint"
                          : step.state === "active"
                            ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-m-butter text-m-on-butter"
                            : "flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-m-line text-m-ink-muted"
                      }
                    >
                      {step.state === "done" ? (
                        <Check className="h-5 w-5" aria-hidden />
                      ) : step.state === "active" ? (
                        <Hammer
                          className="h-5 w-5 animate-[wiggle_1.6s_ease-in-out_infinite] motion-reduce:animate-none"
                          aria-hidden
                        />
                      ) : (
                        <Lock className="h-4 w-4" aria-hidden />
                      )}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="font-black text-m-ink">{step.label}</p>
                        <p className="text-sm font-bold text-m-ink-muted">
                          {step.note}
                        </p>
                      </div>
                      <FillBar
                        className="mt-2"
                        value={
                          step.state === "done"
                            ? 1
                            : step.state === "active"
                              ? 0.66
                              : 0
                        }
                        barClassName={
                          step.state === "done"
                            ? "bg-m-mint"
                            : "bg-gradient-to-r from-m-butter to-[#ffb84d] bg-[length:200%_100%] animate-[shimmer_2.4s_linear_infinite] motion-reduce:animate-none"
                        }
                      />
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </Reveal>
        </Container>
      </Section>

      {/* ── Waitlist ─────────────────────────────────────────────────── */}
      <Section className="pt-0">
        <Container>
          <Reveal>
            <div className="relative isolate overflow-hidden rounded-[40px] bg-gradient-to-br from-[#d9f5e7] via-white to-[#fff3cc] px-6 py-14 text-center ring-1 ring-m-line sm:px-12">
              <Backdrop className="opacity-60" />
              <Float className="mx-auto w-fit" distance={10} duration={4}>
                <Mascot pose="waving" size={110} />
              </Float>
              <h2 className="mx-auto mt-4 max-w-xl text-3xl font-black tracking-tight text-m-ink sm:text-5xl">
                Be the first to <GradientText>see it.</GradientText>
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-lg text-m-ink-muted">
                Waitlist members get the first invites. One email when
                it&rsquo;s your turn.
              </p>
              <div className="mx-auto mt-8 max-w-md text-left">
                <WaitlistForm compact location="teaser-footer" />
              </div>
            </div>
          </Reveal>
        </Container>
      </Section>
    </>
  )
}
