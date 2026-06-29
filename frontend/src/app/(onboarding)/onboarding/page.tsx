import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard"

export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface p-6">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground shadow-sm">
          S
        </div>
        <span className="font-display text-xl font-extrabold tracking-tight text-foreground">
          Scholr
        </span>
      </div>
      <OnboardingWizard />
    </main>
  )
}
