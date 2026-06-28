import Link from "next/link"
import { redirect } from "next/navigation"
import { auth } from "@clerk/nextjs/server"
import { Button } from "@/components/ui/button"

// Auth-aware entry point. Signed-in users go to the dashboard; everyone else sees
// the landing with sign-in / get-started CTAs. The marketing page replaces this on
// Day 29. auth() only runs once Clerk keys are configured (keeps offline builds green).
export default async function Home() {
  if (process.env.CLERK_SECRET_KEY) {
    const { userId } = await auth()
    if (userId) redirect("/dashboard")
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-surface p-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-2xl font-extrabold text-primary-foreground shadow-lg">
          S
        </div>
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl">
          Scholr
        </h1>
        <p className="max-w-md font-sans text-muted-foreground">
          Your academic second brain. Notes, attendance, AI study tools, and a
          WhatsApp bot — all in one place.
        </p>
      </div>

      <div className="flex gap-3">
        <Button asChild>
          <Link href="/sign-up">Get started</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href="/sign-in">Sign in</Link>
        </Button>
      </div>
    </main>
  )
}
