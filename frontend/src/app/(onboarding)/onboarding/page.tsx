import { OnboardingWizard } from "@/components/onboarding/onboarding-wizard"
import { Logo } from "@/components/brand/logo"

export default function OnboardingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface p-6">
      <div className="flex items-center gap-2.5">
        <Logo size={36} />
      </div>
      <OnboardingWizard />
    </main>
  )
}
