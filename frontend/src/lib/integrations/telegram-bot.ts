import { prisma } from "@/lib/prisma"
import { aiConfigured, generateJson } from "@/lib/ai/client"
import { calculateBunk, countSessions } from "@/lib/attendance/bunk-calculator"

// Telegram command router. Given a sender chat id + message text, returns the
// reply string. Pure logic + DB — the webhook handles send + logging.

const HELP = [
  "👋 Vespor bot commands:",
  "• save <text> — save a quick note",
  "• ask <question> — ask the AI",
  "• bunk <subject> — can you skip the next class?",
  "• help — show this",
].join("\n")

export async function handleIncoming(
  chatId: string,
  text: string
): Promise<string> {
  const body = text.trim()
  const account = await prisma.telegramAccount.findFirst({
    where: { chatId },
  })

  // --- Linking (not yet verified) ---
  if (!account || !account.verified) {
    // Accept "/start <code>" (the deep-link entry point) or a bare code.
    const startMatch = body.match(/^\/start(?:\s+([A-Za-z0-9]{6,12}))?$/)
    const code = startMatch
      ? (startMatch[1] ?? null)
      : /^[A-Za-z0-9]{6,12}$/.test(body)
        ? body
        : null

    if (code) {
      const pending = await prisma.telegramAccount.findFirst({
        where: {
          verifyCode: code,
          verified: false,
          codeExpiresAt: { gt: new Date() },
        },
      })
      if (pending) {
        // Free up this chat id from any prior link, then attach it here.
        await prisma.telegramAccount.deleteMany({
          where: { chatId, id: { not: pending.id } },
        })
        await prisma.telegramAccount.update({
          where: { id: pending.id },
          data: {
            chatId,
            verified: true,
            linkedAt: new Date(),
            verifyCode: null,
            codeExpiresAt: null,
          },
        })
        return "✅ Linked! Your Telegram is now connected to Vespor. Send help to see what I can do."
      }
      return "That code didn't match or has expired. Get a fresh one in Vespor → Settings → Telegram."
    }

    return "This chat isn't linked yet. In Vespor, go to Settings → Telegram, tap Connect, and send me the code (or open the link it gives you)."
  }

  const userId = account.userId
  const lower = body.toLowerCase()

  if (
    lower === "help" ||
    lower === "/help" ||
    lower === "hi" ||
    lower === "hello" ||
    lower === "/start" ||
    lower === ""
  ) {
    return HELP
  }

  // --- save <text> ---
  if (lower.startsWith("save ")) {
    const content = body.slice(5).trim()
    if (!content) return "Nothing to save. Try: save <your note>"
    const title = content.split("\n")[0].slice(0, 60)
    await prisma.note.create({
      data: {
        userId,
        title,
        content: {
          type: "doc",
          content: [
            { type: "paragraph", content: [{ type: "text", text: content }] },
          ],
        },
        tags: ["telegram"],
      },
    })
    return `📝 Saved "${title}" to your notes.`
  }

  // --- ask <question> ---
  if (lower.startsWith("ask ")) {
    const question = body.slice(4).trim()
    if (!question) return "Ask me something: ask <your question>"
    if (!aiConfigured())
      return "AI isn't available right now — try again later."
    try {
      const { data } = await generateJson<{ answer: string }>(
        'You are Vespor, a concise study helper. Answer in under 120 words. Reply as JSON: {"answer": "..."}.',
        question,
        512
      )
      return data.answer?.slice(0, 3000) || "I couldn't come up with an answer."
    } catch {
      return "Something went wrong asking the AI. Try again."
    }
  }

  // --- bunk <subject> ---
  if (lower.startsWith("bunk")) {
    const query = body.slice(4).trim().toLowerCase()
    const subjects = await prisma.subject.findMany({ where: { userId } })
    if (subjects.length === 0)
      return "You have no subjects yet. Add some in Vespor first."

    const subject = query
      ? subjects.find((s) => s.name.toLowerCase().includes(query))
      : undefined
    if (query && !subject) {
      return `No subject matches "${query}". You have: ${subjects
        .map((s) => s.name)
        .join(", ")}`
    }
    if (!subject) {
      return `Which subject? Try bunk <name>. You have: ${subjects
        .map((s) => s.name)
        .join(", ")}`
    }

    const [records, setting] = await Promise.all([
      prisma.attendanceRecord.findMany({
        where: { userId, subjectId: subject.id },
        select: { status: true, sessionStatus: true },
      }),
      prisma.attendanceSetting.findUnique({ where: { subjectId: subject.id } }),
    ])
    // Cancelled and unmarked classes count toward neither side — the same
    // counting rules the web app uses, so the bot never disagrees with it.
    const { attended, total } = countSessions(records)
    const threshold = setting?.minThreshold ?? 75
    const r = calculateBunk(attended, total, threshold)

    if (total === 0) return `No attendance recorded for ${subject.name} yet.`
    const head = `📊 ${subject.name}: ${r.percentage.toFixed(1)}% (${attended}/${total}, need ${threshold}%)`
    const verdict =
      r.percentage >= threshold
        ? r.canBunk > 0
          ? `✅ You can skip ${r.canBunk} more and stay safe.`
          : "⚠️ You're right at the line — don't skip the next one."
        : `❌ Below threshold. Attend ${r.mustAttend} in a row to recover.`
    return `${head}\n${verdict}`
  }

  return `I didn't get that.\n\n${HELP}`
}
