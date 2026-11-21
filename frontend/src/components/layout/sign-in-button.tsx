"use client"

import { useClerk } from "@clerk/nextjs"
import { publicAuthModalAppearance } from "@/lib/integrations/clerk-appearance"
import { AFTER_AUTH_URL } from "@/features/marketing/components/waitlist-form"

const CLERK_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

/** "Sign in" in the site header: Clerk's sign-in, in the Mint modal. */
export function SignInButton() {
  if (!CLERK_CONFIGURED) return null
  return <OpenSignIn />
}

function OpenSignIn() {
  const clerk = useClerk()
  return (
    <button
      type="button"
      onClick={() =>
        clerk.openSignIn({
          appearance: publicAuthModalAppearance,
          forceRedirectUrl: AFTER_AUTH_URL,
          signUpForceRedirectUrl: AFTER_AUTH_URL,
        })
      }
      className="hidden min-h-11 items-center rounded-full px-4 text-sm font-bold text-m-ink transition-colors hover:bg-m-mint/15 hover:text-m-mint-deep sm:inline-flex"
    >
      Sign in
    </button>
  )
}
