import { SignIn } from "@clerk/nextjs"
import { AuthNotConfigured } from "@/components/shared/auth-not-configured"

export default function SignInPage() {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    return <AuthNotConfigured />
  }
  return (
    <div className="w-full max-w-md relative group/card">
      {/* Subtle animated glow behind the card */}
      <div className="absolute -inset-[1px] rounded-lg bg-gradient-to-r from-primary/30 via-secondary/30 to-tertiary/30 opacity-0 group-hover/card:opacity-100 transition-opacity duration-700 blur-sm -z-10" />
      <div className="rounded-lg border border-border bg-surface overflow-hidden p-6 sm:p-8 relative">
        <div className="flex items-center justify-between relative z-10">
          <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            Student login
          </span>
          <span className="font-display text-[11px] font-bold uppercase tracking-wide text-secondary">
            Welcome back
          </span>
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight relative z-10">
          Pick up where you <span className="font-serif-accent italic">left off.</span>
        </h1>
        <div className="perforation my-5 relative z-10" />
        <SignIn />
      </div>
    </div>
  )
}
