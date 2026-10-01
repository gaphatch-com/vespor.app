"use client"

import { SignOutButton, useUser } from "@clerk/nextjs"

const CLERK_CONFIGURED = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY)

/** Who's signed in on the waiting page, with a way out. */
export function AccountStatus() {
  if (!CLERK_CONFIGURED) return null
  return <Status />
}

function Status() {
  const { isSignedIn, user } = useUser()
  if (!isSignedIn) return null
  return (
    <p className="mt-6 text-sm text-m-ink-muted">
      Signed in as <span className="font-bold text-m-ink">{user.primaryEmailAddress?.emailAddress}</span>.{" "}
      <SignOutButton redirectUrl="/">
        <button type="button" className="font-bold text-m-mint-deep underline underline-offset-4">
          Sign out
        </button>
      </SignOutButton>
    </p>
  )
}
