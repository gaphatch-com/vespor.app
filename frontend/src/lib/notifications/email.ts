import { Resend } from "resend"

// Transactional email via Resend. Guarded so the app builds/runs before the
// domain is verified (BUILD_PLAN §5.8). Env: RESEND_API_KEY, EMAIL_FROM.

export function emailConfigured() {
  return Boolean(process.env.RESEND_API_KEY)
}

const FROM = process.env.EMAIL_FROM || "Vespor <hello@vespor.app>"

let client: Resend | null = null
function getResend(): Resend {
  if (!process.env.RESEND_API_KEY)
    throw new Error("RESEND_API_KEY not configured")
  if (!client) client = new Resend(process.env.RESEND_API_KEY)
  return client
}

// Send an email. No-op (logs) when unconfigured so callers stay safe.
export async function sendEmail(opts: {
  to: string
  subject: string
  html: string
}) {
  if (!emailConfigured()) {
    console.warn("Resend not configured — skipping email to", opts.to)
    return
  }
  try {
    await getResend().emails.send({ from: FROM, ...opts })
  } catch (err) {
    console.error("Email send failed:", err)
  }
}

// ── Templates ──────────────────────────────────────────────────────────────

/**
 * Escape user-authored text before it goes into an email body.
 *
 * Every string a student typed — a task title, a subject name — is untrusted
 * here. Interpolating it raw lets stored markup ride out to their inbox, where
 * some clients will render it and the sender is us.
 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function shell(title: string, body: string, footer?: string) {
  return `<div style="font-family:-apple-system,Segoe UI,Roboto,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111">
    <div style="font-weight:800;font-size:20px;color:#C4501F;margin-bottom:16px">Vespor</div>
    <h1 style="font-size:20px;margin:0 0 12px">${title}</h1>
    ${body}
    <p style="color:#888;font-size:12px;margin-top:24px">${footer || "You're receiving this because you have a Vespor account."}</p>
  </div>`
}

export function welcomeEmail(name?: string | null) {
  return {
    subject: "Welcome to Vespor 🎓",
    html: shell(
      // `name` is Clerk-supplied and therefore user-authored — escape it, per
      // this module's own rule. Escaped here rather than inside shell() so the
      // callers that already pass escaped titles (digest-render) don't
      // double-escape into visible &amp;.
      `Welcome${name ? `, ${escapeHtml(name)}` : ""}!`,
      `<p>Your academic second brain is ready. Add your subjects, save your notes and files, track attendance with the bunk calculator, and study with AI.</p>
       <p><a href="${process.env.NEXT_PUBLIC_APP_URL || "https://vespor.app"}/dashboard" style="color:#C4501F">Open your dashboard →</a></p>`
    ),
  }
}

export function waitlistEmail() {
  return {
    subject: "You're on the Vespor waitlist 🎓",
    html: shell(
      "You're on the list!",
      `<p>Thanks for signing up — Vespor is your academic second brain: subjects, notes, attendance with a bunk calculator, AI study tools, and a Telegram bot.</p>
       <p>We're launching soon for Indian college students. You'll be among the first to get access.</p>`,
      "You're receiving this because you joined the Vespor waitlist."
    ),
  }
}

export function upgradeEmail(name?: string | null) {
  return {
    subject: "You're on Student Pro ⭐",
    html: shell(
      "Welcome to Student Pro",
      `<p>Thanks${name ? `, ${escapeHtml(name)}` : ""}! You now have unlimited AI, 10 GB storage, community uploads, and the Telegram bot.</p>
       <p>Happy studying.</p>`
    ),
  }
}

export function taskDigestEmail(
  name: string | null,
  tasks: { title: string; due: string }[]
) {
  const items = tasks
    .map(
      (t) =>
        `<li>${escapeHtml(t.title)} <span style="color:#888">— ${escapeHtml(t.due)}</span></li>`
    )
    .join("")
  return {
    subject: `Your upcoming deadlines (${tasks.length})`,
    html: shell(
      "Upcoming deadlines",
      `<p>Hi${name ? `, ${escapeHtml(name)}` : ""} — here's what's due soon:</p>
       <ul>${items}</ul>`
    ),
  }
}
