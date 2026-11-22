"use client"

import Link from "next/link"
import { useEffect, useState, type FormEvent } from "react"
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  OAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth"
import {
  firebaseCloudPreviewConfigured,
  getFirebasePreviewAuth,
} from "@/lib/integrations/firebase-auth-preview"

export function FirebasePreview({
  signInPage = false,
}: {
  signInPage?: boolean
}) {
  const [mode, setMode] = useState<"emulator" | "cloud">(
    firebaseCloudPreviewConfigured ? "cloud" : "emulator"
  )
  const [create, setCreate] = useState(false)
  const [pending, setPending] = useState(false)
  const [user, setUser] = useState<string | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    if (!signInPage) return
    return onAuthStateChanged(
      getFirebasePreviewAuth("cloud", true),
      (account) => {
        setUser(
          account
            ? (account.email ?? account.displayName ?? "Firebase account")
            : null
        )
      }
    )
  }, [signInPage])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const email = String(data.get("email")).trim()
    const password = String(data.get("password"))
    setPending(true)
    setError("")
    try {
      const auth = getFirebasePreviewAuth(mode)
      const authenticate = create
        ? createUserWithEmailAndPassword
        : signInWithEmailAndPassword
      const result = await authenticate(auth, email, password)
      setUser(result.user.email)
    } catch {
      setError(
        "Could not authenticate. Check the test credentials and the local Auth emulator."
      )
    } finally {
      setPending(false)
    }
  }

  async function signInWithProvider(provider: "Google" | "Apple") {
    setPending(true)
    setError("")
    try {
      const result = await signInWithPopup(
        getFirebasePreviewAuth("cloud", signInPage),
        provider === "Google"
          ? new GoogleAuthProvider()
          : new OAuthProvider("apple.com")
      )
      setUser(
        result.user.email ?? result.user.displayName ?? `${provider} account`
      )
    } catch {
      setError(
        `Could not continue with ${provider}. Check the provider setup or try again.`
      )
    } finally {
      setPending(false)
    }
  }

  async function signOutPreview() {
    setPending(true)
    setError("")
    try {
      await signOut(getFirebasePreviewAuth(mode, signInPage))
      setUser(null)
    } catch {
      setError("Could not sign out. Please try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-[100svh] place-items-center bg-neutral-100 px-4 py-12 text-neutral-950">
      <section
        className="w-full max-w-md space-y-6 rounded-[2rem] border border-neutral-200 bg-white p-7 shadow-sm sm:p-10"
        aria-labelledby="firebase-sign-in-title"
      >
        <Link
          href="/"
          className="inline-block text-lg font-semibold tracking-tight"
        >
          Vespor.app
        </Link>
        <div className="space-y-2">
          <h1
            id="firebase-sign-in-title"
            className="text-3xl font-semibold tracking-tight"
          >
            {user ? "You're signed in" : "Sign in to Vespor"}
          </h1>
          <p className="text-sm leading-relaxed text-neutral-600">
            {mode === "emulator"
              ? "Use a fictional email and password for local testing."
              : "Connect with your Google or Apple account."}
          </p>
        </div>
        {user ? (
          <>
            <p role="status">Signed in as {user}</p>
            <button
              type="button"
              className="underline"
              disabled={pending}
              onClick={signOutPreview}
            >
              {pending ? "Signing out…" : "Sign out"}
            </button>
          </>
        ) : mode === "cloud" ? (
          <div className="grid gap-3">
            {(["Google", "Apple"] as const).map((provider) => (
              <button
                key={provider}
                type="button"
                onClick={() => void signInWithProvider(provider)}
                disabled={pending}
                className="min-h-12 rounded-full border border-neutral-300 px-5 text-sm font-semibold transition hover:bg-neutral-100 disabled:opacity-50"
              >
                Continue with {provider}
              </button>
            ))}
          </div>
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            <label>
              Test email
              <input
                name="email"
                type="email"
                required
                className="block w-full rounded border p-2"
              />
            </label>
            <label>
              Test password
              <input
                name="password"
                type="password"
                minLength={6}
                autoComplete={create ? "new-password" : "current-password"}
                required
                className="block w-full rounded border p-2"
              />
            </label>
            <button
              type="submit"
              disabled={pending}
              className="rounded border p-2"
            >
              {pending
                ? "Working…"
                : create
                  ? "Create test account"
                  : "Sign in"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setError("")
                setCreate(!create)
              }}
              className="underline"
            >
              {create
                ? "Use an existing test account"
                : "Create a test account instead"}
            </button>
          </form>
        )}
        {!user && !signInPage && firebaseCloudPreviewConfigured && (
          <button
            type="button"
            disabled={pending}
            className="block underline"
            onClick={() => {
              setError("")
              setMode(mode === "emulator" ? "cloud" : "emulator")
            }}
          >
            {mode === "emulator"
              ? "Test Vespor’s Firebase project"
              : "Use the local emulator"}
          </button>
        )}
        {error && (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        )}
        <p className="border-t border-neutral-200 pt-4 text-xs leading-relaxed text-neutral-600">
          Firebase sign-in preview. Vespor account access is still handled by
          the{" "}
          <Link className="underline" href="/sign-in?provider=clerk">
            existing sign-in page
          </Link>
          .
        </p>
      </section>
    </main>
  )
}
