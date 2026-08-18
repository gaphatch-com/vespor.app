import { escapeHtml, shell } from "@/lib/notifications/email"
import type { Digest } from "@/lib/notifications/digest"

// Three renders, one payload. The in-app /digest screen reads the same object,
// so what a student sees on the site is exactly what landed in their inbox —
// no second implementation to drift.
//
// Every interpolated string below is user-authored (subject names, task
// titles). The HTML renderer escapes all of them; the text and push renderers
// are plain strings and need no escaping.

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  })
}

export function renderDigestHtml(d: Digest): { subject: string; html: string } {
  const parts: string[] = []

  if (d.classes.length > 0) {
    parts.push(
      `<h2 style="font-size:14px;margin:20px 0 6px">Today</h2><ul style="margin:0;padding-left:18px">` +
        d.classes
          .map(
            (c) =>
              `<li>${c.time ? `<strong>${escapeHtml(c.time)}</strong> ` : ""}${escapeHtml(c.subject)}${
                c.room
                  ? ` <span style="color:#888">· ${escapeHtml(c.room)}</span>`
                  : ""
              }</li>`
          )
          .join("") +
        `</ul>`
    )
  }

  if (d.warnings.length > 0) {
    parts.push(
      `<h2 style="font-size:14px;margin:20px 0 6px">Attendance</h2><ul style="margin:0;padding-left:18px">` +
        d.warnings
          .map(
            (w) =>
              `<li>${escapeHtml(w.subject)} — ${escapeHtml(w.sentence)}</li>`
          )
          .join("") +
        `</ul>`
    )
  }

  if (d.exams.length > 0) {
    parts.push(
      `<h2 style="font-size:14px;margin:20px 0 6px">Coming up</h2><ul style="margin:0;padding-left:18px">` +
        d.exams
          .map(
            (e) =>
              `<li>${escapeHtml(e.subject)} · ${escapeHtml(e.title)} in ${e.inDays} day${
                e.inDays === 1 ? "" : "s"
              }</li>`
          )
          .join("") +
        `</ul>`
    )
  }

  if (d.tasks.length > 0) {
    parts.push(
      `<h2 style="font-size:14px;margin:20px 0 6px">Due soon</h2><ul style="margin:0;padding-left:18px">` +
        d.tasks
          .map(
            (t) =>
              `<li>${escapeHtml(t.title)} <span style="color:#888">— ${
                t.overdue ? "overdue" : timeLabel(t.dueAt)
              }</span></li>`
          )
          .join("") +
        `</ul>`
    )
  }

  if (d.undoneHabits.length > 0) {
    parts.push(
      `<h2 style="font-size:14px;margin:20px 0 6px">Habits</h2><ul style="margin:0;padding-left:18px">` +
        d.undoneHabits
          .map(
            (h) =>
              `<li>${h.icon ? `${escapeHtml(h.icon)} ` : ""}${escapeHtml(h.title)} <span style="color:#888">— ${escapeHtml(
                h.cadence
              )}</span></li>`
          )
          .join("") +
        `</ul>`
    )
  }

  if (d.unmarkedCount > 0) {
    parts.push(
      `<p style="color:#888;font-size:13px;margin-top:16px">${d.unmarkedCount} class${
        d.unmarkedCount === 1 ? "" : "es"
      } still unmarked — they aren't counted in your attendance until you say.</p>`
    )
  }

  return {
    subject: d.headline,
    html: shell(
      `Good morning${d.name ? `, ${escapeHtml(d.name)}` : ""}`,
      parts.join(""),
      "You're receiving this because your daily briefing is on. Turn it off in Settings."
    ),
  }
}

export function renderDigestText(d: Digest): string {
  const lines: string[] = [d.headline, ""]

  if (d.classes.length > 0) {
    lines.push("Today")
    for (const c of d.classes) {
      lines.push(
        `  ${c.time ? `${c.time} ` : ""}${c.subject}${c.room ? ` · ${c.room}` : ""}`
      )
    }
    lines.push("")
  }
  if (d.warnings.length > 0) {
    lines.push("Attendance")
    for (const w of d.warnings) lines.push(`  ${w.subject} — ${w.sentence}`)
    lines.push("")
  }
  if (d.exams.length > 0) {
    lines.push("Coming up")
    for (const e of d.exams) {
      lines.push(
        `  ${e.subject} · ${e.title} in ${e.inDays} day${e.inDays === 1 ? "" : "s"}`
      )
    }
    lines.push("")
  }
  if (d.tasks.length > 0) {
    lines.push("Due soon")
    for (const t of d.tasks) {
      lines.push(`  ${t.title} — ${t.overdue ? "overdue" : timeLabel(t.dueAt)}`)
    }
    lines.push("")
  }
  if (d.undoneHabits.length > 0) {
    lines.push("Habits")
    for (const h of d.undoneHabits) {
      lines.push(`  ${h.icon ? `${h.icon} ` : ""}${h.title} — ${h.cadence}`)
    }
    lines.push("")
  }
  if (d.unmarkedCount > 0) {
    lines.push(`${d.unmarkedCount} class(es) still unmarked.`)
  }
  return lines.join("\n").trim()
}

/** A push notification is one line and a subtitle; anything longer is truncated
 *  by the OS anyway, so the ladder in `headline` does the prioritising. */
export function renderDigestPush(d: Digest): { title: string; body: string } {
  const bits: string[] = []
  if (d.classes.length > 0) {
    bits.push(`${d.classes.length} class${d.classes.length === 1 ? "" : "es"}`)
  }
  if (d.tasks.length > 0) bits.push(`${d.tasks.length} due`)
  if (d.warnings.length > 0) {
    bits.push(
      `${d.warnings.length} attendance warning${d.warnings.length === 1 ? "" : "s"}`
    )
  }
  if (d.undoneHabits.length > 0) {
    bits.push(
      `${d.undoneHabits.length} habit${d.undoneHabits.length === 1 ? "" : "s"}`
    )
  }
  return {
    title: d.headline,
    body: bits.length > 0 ? bits.join(" · ") : "Nothing scheduled today.",
  }
}
