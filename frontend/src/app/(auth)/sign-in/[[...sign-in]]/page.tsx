import { WorkspaceAuth } from "@/components/auth/workspace-auth"
import { webBetaEnabled } from "@/lib/auth/web-beta"
import { headers } from "next/headers"
import { auth } from "@clerk/nextjs/server"
import { redirect } from "next/navigation"
import { FirebasePreview } from "@/app/firebase-preview/preview"
import { firebaseCloudPreviewConfigured } from "@/lib/integrations/firebase-auth-preview"
import { SignIn } from "@clerk/nextjs"
import { AdmitCard, TicketNote } from "@/components/auth/admit-card"
import { ClerkGate } from "@/components/auth/clerk-gate"

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ provider?: string | string[] }>
}) {
  if (webBetaEnabled()) {
    if (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && (await auth()).userId)
      redirect("/workspace")
    return <WorkspaceAuth mode="sign-in" />
  }

  if (
    process.env.NODE_ENV === "development" &&
    firebaseCloudPreviewConfigured
  ) {
    const host = (await headers()).get("host")?.split(":")[0]
    if (
      (host === "localhost" || host === "127.0.0.1") &&
      (await searchParams).provider !== "clerk"
    ) {
      return <FirebasePreview signInPage />
    }
  }

  const configured = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

  return (
    <AdmitCard
      kicker="Welcome back"
      stamp="Returning"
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
