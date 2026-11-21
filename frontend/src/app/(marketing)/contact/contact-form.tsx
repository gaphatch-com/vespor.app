"use client"

import { useState } from "react"
import { Send } from "lucide-react"
import { SUPPORT_EMAIL } from "@/features/marketing/marketing"

const field =
  "w-full rounded-2xl border-2 border-m-line bg-m-surface px-4 py-3 text-base text-m-ink placeholder:text-m-ink-muted outline-none focus:border-m-mint"

/** Opens the student's own email app with the message filled in. Nothing is
 *  sent to our servers from this form. */
export function ContactForm() {
  const [name, setName] = useState("")
  const [message, setMessage] = useState("")

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const subject = encodeURIComponent(
      `Vespor: message from ${name.trim() || "a student"}`
    )
    const body = encodeURIComponent(`${message}\n\n— ${name.trim()}`)
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div>
        <label htmlFor="contact-name" className="text-sm font-bold text-m-ink">
          Your name
        </label>
        <input
          id="contact-name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`mt-1 h-12 ${field}`}
        />
      </div>
      <div>
        <label
          htmlFor="contact-message"
          className="text-sm font-bold text-m-ink"
        >
          Message
        </label>
        <textarea
          id="contact-message"
          required
          rows={6}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className={`mt-1 ${field}`}
        />
      </div>
      <button
        type="submit"
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-black px-6 font-extrabold text-white hover:bg-neutral-800 active:scale-[0.97]"
      >
        <Send className="h-4 w-4" aria-hidden /> Open in my email app
      </button>
      <p className="text-sm text-m-ink-muted">
        This opens your email app. We don&rsquo;t store what you type here.
      </p>
    </form>
  )
}
