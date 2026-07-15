import { SignIn } from "@clerk/nextjs"
import { AdmitCard, TicketNote } from "@/components/auth/admit-card"
import { ClerkGate } from "@/components/auth/clerk-gate"

export default function SignInPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

  return (
    <AdmitCard
      kicker="ACCESS TERMINAL"
      stamp="RETURNING"
      serial="VSP·26·ENTRY"
      title={<>Pick up where you</>}
      accent="left off."
      subtitle="Sign in to your Vespor account."
    >
      {configured ? (
        <ClerkGate>
          <SignIn />
        </ClerkGate>
      ) : (
        <TicketNote>
          Authentication isn&rsquo;t configured yet. Add your Clerk keys to{" "}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
            .env.local
          </code>{" "}
          to enable sign-in.
        </TicketNote>
      )}
    </AdmitCard>
  )
}
