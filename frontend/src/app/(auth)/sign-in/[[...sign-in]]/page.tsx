import { SignIn } from "@clerk/nextjs"
import { AuthNotConfigured } from "@/components/shared/auth-not-configured"

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <AuthNotConfigured />
  }
  return (
    <div className="w-full max-w-md">
      <div className="rounded-lg border border-border bg-surface overflow-hidden p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Student login
          </span>
          <span className="font-display text-[11px] font-bold uppercase tracking-wide text-secondary">
            Welcome back
          </span>
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight">
          Pick up where you <span className="font-serif-accent italic">left off.</span>
        </h1>
        <div className="perforation my-5" />
        <SignIn />
      </div>
    </div>
  )
}
