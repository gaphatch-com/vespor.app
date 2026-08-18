import { OnboardingWizard } from "@/features/onboarding/components/onboarding-wizard"
import { Logo } from "@/components/brand/logo"

// Per-user and behind auth, so it must never be statically prerendered — the
// wizard calls useUser(), which throws at build time when Clerk isn't
// configured (e.g. in CI, which passes no keys). Rendering dynamically defers
// that to request time, where ClerkProvider is mounted.
//
// Same convention as (dashboard)/layout.tsx and admin/(panel); this route was
// the one that got missed, so it broke the build on every PR while main —
// which doesn't run the build workflow — stayed green.
export const dynamic = "force-dynamic"

export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center gap-8 bg-surface p-6 py-10 sm:py-14">
      <div className="flex flex-col items-center gap-3 text-center">
        <Logo size={36} />
        <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Set up your <em className="serif-accent">workspace</em>
        </h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          Nine quick steps. Jump back to any of them anytime, and skip what
          doesn&rsquo;t apply — you can always fill it in later.
        </p>
      </div>
      <OnboardingWizard />
    </main>
  )
}
