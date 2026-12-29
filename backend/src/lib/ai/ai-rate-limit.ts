import { prisma } from "@/lib/prisma"
import type { Plan } from "@prisma/client"

// Free users get 3 AI generations per day (across all AI features). Pro = unlimited.
export const FREE_DAILY_LIMIT = 3

// Global safety cap on total AI token spend across ALL users (a cost guard while
// we trial DeepSeek). Retune via the AI_TOKEN_BUDGET env var (in tokens); a value
// <= 0 or non-numeric disables the cap. Default 100M (~$1-2 on DeepSeek at
// observed blended rates). Enforced by summing the tokens column of every
// ai_usage_logs row — which only works because routes now backfill the real
// token count via recordAiTokens() after each call (see logAiUsage below).
export const AI_TOKEN_BUDGET = Number(
  process.env.AI_TOKEN_BUDGET ?? 100_000_000
)

export async function checkGlobalAiBudget() {
  if (!Number.isFinite(AI_TOKEN_BUDGET) || AI_TOKEN_BUDGET <= 0) {
    return { allowed: true, used: 0, budget: Infinity }
  }
  const agg = await prisma.aiUsageLog.aggregate({ _sum: { tokens: true } })
  const used = agg._sum.tokens ?? 0
  return { allowed: used < AI_TOKEN_BUDGET, used, budget: AI_TOKEN_BUDGET }
}

export async function checkAiLimit(userId: string, plan: Plan) {
  if (plan === "PRO") {
    return { allowed: true, used: 0, limit: Infinity, pro: true }
  }
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const used = await prisma.aiUsageLog.count({
    where: { userId, createdAt: { gte: start } },
  })
  return {
    allowed: used < FREE_DAILY_LIMIT,
    used,
    limit: FREE_DAILY_LIMIT,
    pro: false,
  }
}

// Serialize the quota check and reservation on the student's database row.
// A count before a separate insert can be raced across serverless instances.
// Re-read the plan here so a stale auth cache cannot extend revoked Pro access.
// Null means exhausted/missing account; callers must stop before contacting AI.
export async function logAiUsage(
  userId: string,
  feature: string,
  tokens: number
) {
  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "users" WHERE "id" = ${userId} FOR UPDATE`
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { plan: true },
    })
    if (!user) return null
    if (user.plan !== "PRO") {
      const start = new Date()
      start.setHours(0, 0, 0, 0)
      const used = await tx.aiUsageLog.count({
        where: {
          userId,
          ...(feature === "chat" ? { feature: "chat" } : {}),
          createdAt: { gte: start },
        },
      })
      const limit =
        feature === "chat" ? FREE_CHAT_DAILY_LIMIT : FREE_DAILY_LIMIT
      if (used >= limit) return null
    }
    return tx.aiUsageLog.create({ data: { userId, feature, tokens } })
  })
}

// Gives a reserved row back when the request fails (bad input, upstream error,
// nothing usable generated), so a student doesn't lose one of their daily
// generations to an error they didn't cause.
export async function releaseAiUsage(id: string) {
  await prisma.aiUsageLog.deleteMany({ where: { id } }).catch(() => {})
}

// Backfills the real token count onto a reserved row after the model responds.
// Best-effort: never throws (esp. important for the chat route, where it runs
// after the response has already begun streaming to the client).
export async function recordAiTokens(id: string, tokens: number) {
  if (!tokens || tokens <= 0) return
  // Increment, not overwrite: a route may record several spends against
  // the same reserved row (e.g. OCR + follow-on flashcard generation).
  await prisma.aiUsageLog
    .update({ where: { id }, data: { tokens: { increment: tokens } } })
    .catch(() => {})
}

// Chat gets its own, higher daily allowance (a conversation burns many turns).
export const FREE_CHAT_DAILY_LIMIT = 25

export async function checkChatLimit(userId: string, plan: Plan) {
  if (plan === "PRO") {
    return { allowed: true, used: 0, limit: Infinity, pro: true }
  }
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  const used = await prisma.aiUsageLog.count({
    where: { userId, feature: "chat", createdAt: { gte: start } },
  })
  return {
    allowed: used < FREE_CHAT_DAILY_LIMIT,
    used,
    limit: FREE_CHAT_DAILY_LIMIT,
    pro: false,
  }
}
