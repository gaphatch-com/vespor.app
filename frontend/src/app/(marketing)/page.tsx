import { HomeFeatures } from "@/features/marketing/components/home-features"
import { HomePricing } from "@/features/marketing/components/home-pricing"
import Link from "next/link"
import { IPhone } from "@/features/marketing/components/iphone"
import { Float, HeroStage } from "@/features/marketing/components/motion"
import { StackRibbon } from "@/features/marketing/components/stack-ribbon"
import { TeaserHome } from "@/features/marketing/components/teaser-home"
import { getPrimaryCta, SITE_MODE } from "@/features/marketing/marketing"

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
  const cta = getPrimaryCta()

  return (
    <>
      {/* Static first-party data only. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="bg-[rgb(var(--site-footer-bg))]">
        <div className="rounded-b-[28px] bg-m-bg sm:rounded-b-[40px]">
          <section className="mx-auto max-w-6xl overflow-hidden px-5 pb-8 pt-10 sm:px-8 sm:pb-24 sm:pt-24">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-balance text-[clamp(2.4rem,8vw,5.5rem)] font-extrabold leading-[0.98] tracking-[-0.065em] text-m-ink">
                Your whole semester, on one calm screen.
              </h1>
              <p className="mx-auto mt-5 max-w-md text-pretty text-base sm:text-lg leading-relaxed text-m-ink-muted">
                Keep track of classes, attendance, and assignments in Vespor for
                iPhone and Android.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2 sm:mt-8 sm:gap-3">
                <Link
                  href={cta.href}
                  className="inline-flex min-h-12 items-center rounded-full bg-m-ink px-4 text-sm font-bold sm:px-6 text-m-bg"
                >
                  {cta.label}
                </Link>
                <Link
                  href="#features"
                  className="inline-flex min-h-12 items-center rounded-full border border-m-ink/20 px-4 text-sm font-bold sm:px-6 text-m-ink"
                >
                  Explore features
                </Link>
              </div>
            </div>

            <div className="relative mt-7 sm:mt-10">
              <HeroStage
                center={
                  <Float distance={5} duration={7}>
                    <IPhone
                      screen="today"
                      priority
                      className="w-[min(270px,55vw)] sm:w-[310px]"
                    />
                  </Float>
                }
                left={
                  <IPhone
                    screen="subjects"
                    finish="blue"
                    className="w-[min(190px,36vw)] sm:w-[250px]"
                  />
                }
                right={
                  <IPhone
                    screen="lockscreen"
                    finish="orange"
                    className="w-[min(190px,36vw)] sm:w-[250px]"
                  />
                }
              />
            </div>

            <StackRibbon />
          </section>
          <HomeFeatures />
          <HomePricing />
        </div>
      </div>
    </>
  )
}
