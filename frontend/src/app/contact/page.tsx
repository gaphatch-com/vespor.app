"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowLeft, Mail, MessageCircle, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

const SUPPORT_EMAIL = "hello@scholr.app"

const fieldClass =
  "w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring"

export default function ContactPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const subject = encodeURIComponent(
      `Scholr enquiry from ${name || "a user"}`
    )
    const body = encodeURIComponent(
      `${message}\n\n— ${name}${email ? ` (${email})` : ""}`
    )
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
  }

  return (
    <main className="flex min-h-screen flex-col bg-surface text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-lg font-extrabold text-primary-foreground">
              S
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight">
              Scholr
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
        {/* Intro + channels */}
        <div className="flex flex-col gap-6">
          <div>
            <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              Get in touch
            </h1>
            <p className="mt-3 text-muted-foreground">
              Questions, feedback, or found a bug? We&apos;d love to hear from
              you — we usually reply within a day.
            </p>
          </div>

          <a
            href={`mailto:${SUPPORT_EMAIL}`}
            className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4 transition hover:border-primary/40"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <p className="font-medium text-foreground">Email us</p>
              <p className="text-sm text-muted-foreground">{SUPPORT_EMAIL}</p>
            </div>
          </a>

          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-4">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-tertiary/10 text-tertiary">
              <MessageCircle className="h-5 w-5" />
            </span>
            <div>
              <p className="font-medium text-foreground">WhatsApp</p>
              <p className="text-sm text-muted-foreground">
                Chat support coming soon with the Scholr bot.
              </p>
            </div>
          </div>
        </div>

        {/* Form */}
        <form
          onSubmit={onSubmit}
          className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6"
        >
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Your name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nisham"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Email
            </label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@college.edu"
              required
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can we help?"
              rows={5}
              required
              className={fieldClass}
            />
          </div>
          <Button type="submit" disabled={!message.trim()}>
            <Send className="h-4 w-4" /> Send message
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            This opens your email app to send us a message.
          </p>
        </form>
      </section>

      <footer className="mt-auto border-t border-border">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-8 text-sm text-muted-foreground sm:px-6">
          <span>© {new Date().getFullYear()} Scholr</span>
          <div className="flex gap-4">
            <Link href="/pricing" className="hover:text-foreground">
              Pricing
            </Link>
            <Link href="/sign-up" className="hover:text-foreground">
              Get started
            </Link>
          </div>
        </div>
      </footer>
    </main>
  )
}
