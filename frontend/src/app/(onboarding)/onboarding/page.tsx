import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard"
import { Logo } from "@/components/brand/logo"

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
