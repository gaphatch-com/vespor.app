import { SignUp } from "@clerk/nextjs"
import { AdmitCard, TicketNote } from "@/components/auth/admit-card"
import { ClerkGate } from "@/components/auth/clerk-gate"

export default function SignUpPage() {
  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

  return (
    <AdmitCard
      kicker="Create your account"
      stamp="NEW ENROLMENT"
      serial="VSP·26·NEW"
      title={<>Start your</>}
      accent="second brain."
      subtitle="Create your free Vespor account."
    >
      {configured ? (
        <ClerkGate>
          <SignUp />
        </ClerkGate>
      ) : (
        <TicketNote>
          Authentication isn&rsquo;t configured yet. Add your Clerk keys to{" "}
          <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
            .env.local
          </code>{" "}
          to enable sign-up.
        </TicketNote>
      )}
    </AdmitCard>
  )
}
