import { NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"
import { sendEmail, taskDigestEmail, emailConfigured } from "@/lib/email"

// Daily task-digest cron. Wire in vercel.json:
//   { "crons": [{ "path": "/api/cron/task-digest", "schedule": "0 3 * * *" }] }
// Protected by CRON_SECRET (Vercel sends it as a Bearer token).

export const runtime = "nodejs"

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  if (!emailConfigured() || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ skipped: "not configured" })
  }

  const now = new Date()
  const soon = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000) // next 3 days

  const tasks = await prisma.task.findMany({
    where: { completed: false, dueAt: { gte: now, lte: soon } },
    select: {
      title: true,
      dueAt: true,
      user: { select: { email: true, name: true } },
    },
    orderBy: { dueAt: "asc" },
  })

  // Group by user email.
  const byUser = new Map<
    string,
    { name: string | null; tasks: { title: string; due: string }[] }
  >()
  for (const t of tasks) {
    if (!t.user?.email || !t.dueAt) continue
    const entry = byUser.get(t.user.email) ?? { name: t.user.name, tasks: [] }
    entry.tasks.push({ title: t.title, due: t.dueAt.toLocaleDateString() })
    byUser.set(t.user.email, entry)
  }

  let sent = 0
  for (const [email, { name, tasks: list }] of Array.from(byUser.entries())) {
    const { subject, html } = taskDigestEmail(name, list)
    await sendEmail({ to: email, subject, html })
    sent++
  }

  return NextResponse.json({ sent })
}
