"use client"

import { useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  Cog,
  GraduationCap,
  Loader2,
  Stethoscope,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

const STREAMS = [
  { id: "ENGINEERING", label: "Engineering", icon: Cog },
  { id: "MEDICAL", label: "Medical", icon: Stethoscope },
  { id: "COMMERCE", label: "Commerce", icon: BriefcaseBusiness },
  { id: "OTHER", label: "Other", icon: GraduationCap },
]

const perks = [
  "Early access before public launch",
  "Free Student Pro during the beta",
  "Your college's community library, seeded first",
]

export default function WaitlistPage() {
  const [email, setEmail] = useState("")
  const [stream, setStream] = useState<string | null>(null)
  const [college, setCollege] = useState("")
  const [website, setWebsite] = useState("") // honeypot
  const [submitting, setSubmitting] = useState(false)
  const [done, setDone] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (submitting) return
    setSubmitting(true)
    try {
      const source =
        new URLSearchParams(window.location.search).get("ref") || undefined
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, stream, college, source, website }),
      })
      if (res.ok) {
        setDone(true)
        toast.success("You're on the waitlist!")
      } else {
        const data = await res.json().catch(() => null)
        toast.error(data?.error || "Something went wrong. Please try again.")
      }
    } catch {
      toast.error("Network error. Please try again.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex min-h-screen flex-col bg-surface text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground">
              V
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">
              Vespor
            </span>
          </Link>
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <ArrowLeft className="h-4 w-4" /> Home
            </Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
        {/* Intro */}
        <div className="flex flex-col gap-6">
          <div>
            <span className="rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground">
              🚀 Launching soon · India-first
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              Get early access
            </h1>
            <p className="mt-3 text-muted-foreground">
              Vespor is your academic second brain — notes, files, deadlines,
              attendance with a bunk calculator, AI study tools, and a WhatsApp
              bot. Join the waitlist and be first in when we launch.
            </p>
          </div>
          <ul className="flex flex-col gap-3 text-sm">
            {perks.map((p) => (
              <li key={p} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-tertiary" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        {/* Form / success */}
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          {done ? (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-tertiary/10 text-tertiary">
                <CheckCircle2 className="h-7 w-7" />
              </span>
              <h2 className="font-display text-2xl font-extrabold">
                You&apos;re on the list! 🎉
              </h2>
              <p className="max-w-xs text-sm text-muted-foreground">
                We&apos;ll email you at <span className="font-medium text-foreground">{email}</span> as
                soon as your access is ready.
              </p>
              <Button asChild variant="secondary" className="mt-2">
                <Link href="/">Back to home</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-sm font-medium"
                >
                  Email
                </label>
                <Input
                  id="email"
                  type="email"
                  required
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div>
                <p className="mb-1.5 text-sm font-medium">
                  What are you studying?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {STREAMS.map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setStream(id)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm transition",
                        stream === id
                          ? "border-primary bg-primary/10 font-medium text-primary"
                          : "border-border text-muted-foreground hover:border-primary/40"
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="college"
                  className="mb-1.5 block text-sm font-medium"
                >
                  College{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <Input
                  id="college"
                  placeholder="e.g. NIT Trichy"
                  value={college}
                  onChange={(e) => setCollege(e.target.value)}
                />
              </div>

              {/* Honeypot — hidden from humans, bots fill it */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="hidden"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />

              <Button type="submit" size="lg" disabled={submitting}>
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    Join the waitlist <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </Button>
              <p className="text-center text-xs text-muted-foreground">
                No spam — one email when we launch.
              </p>
            </form>
          )}
        </div>
      </section>
    </main>
  )
}
