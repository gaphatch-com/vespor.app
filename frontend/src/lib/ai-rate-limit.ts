import { prisma } from "@/lib/prisma"
import type { Plan } from "@prisma/client"

// Free users get 3 AI generations per day (across all AI features). Pro = unlimited.
export const FREE_DAILY_LIMIT = 3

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

export async function logAiUsage(
  userId: string,
  feature: string,
  tokens: number
) {
  await prisma.aiUsageLog.create({ data: { userId, feature, tokens } })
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
