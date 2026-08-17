"use client"

import { useState } from "react"
import { Mail, MessageCircle, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Panel } from "@/components/control/panel"
import { SiteHeader } from "@/components/layout/site-header"
import { SiteFooter } from "@/components/layout/site-footer"
import { Reveal } from "@/features/marketing/components/reveal"
import { fieldClass } from "@/lib/field"

const SUPPORT_EMAIL = "hello@vespor.app"

export default function ContactPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [message, setMessage] = useState("")

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const subject = encodeURIComponent(
      `Vespor enquiry from ${name || "a user"}`
    )
    const body = encodeURIComponent(
      `${message}\n\n— ${name}${email ? ` (${email})` : ""}`
    )
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
  }

  return (
    <main className="relative flex min-h-screen flex-col bg-surface text-foreground">
      <SiteHeader />

      <section className="border-b border-border">
        <div className="safe-top mx-auto max-w-3xl px-4 pb-8 pt-16 text-center sm:px-6">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
            Contact
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
            Get in touch
          </h1>
          <p className="mx-auto mt-3 max-w-md text-muted-foreground">
            Questions, feedback, or found a bug? We&apos;d love to hear from
            you — we usually reply within a day.
          </p>
        </div>
      </section>

      <section>
        <div className="mx-auto grid w-full max-w-5xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
          {/* Channels */}
          <Reveal className="flex flex-col gap-4">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
              Other ways to reach us
            </p>
            <a href={`mailto:${SUPPORT_EMAIL}`}>
              <div className="panel flex items-center gap-3 rounded-xl p-5 transition hover:border-primary/40">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Mail className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-medium text-foreground">Email us</p>
                  <p className="text-sm text-muted-foreground">
                    {SUPPORT_EMAIL}
                  </p>
                </div>
              </div>
            </a>

            <div className="panel flex items-center gap-3 rounded-xl p-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-tertiary/10 text-tertiary">
                <MessageCircle className="h-5 w-5" />
              </span>
              <div>
                <p className="font-medium text-foreground">
                  Telegram &amp; WhatsApp
                </p>
                <p className="text-sm text-muted-foreground">
                  Chat support coming soon with the Vespor bot.
                </p>
              </div>
            </div>
          </Reveal>

          {/* Form */}
          <Reveal delay={0.08}>
            <Panel title="Send a message">
              <form onSubmit={onSubmit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-name"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Your name
                  </label>
                  <Input
                    id="contact-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Nisham"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-email"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Email
                  </label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@college.edu"
                    required
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="contact-message"
                    className="text-xs font-medium text-muted-foreground"
                  >
                    Message
                  </label>
                  <textarea
                    id="contact-message"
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
            </Panel>
          </Reveal>
        </div>
      </section>

      <SiteFooter />
    </main>
  )
}
