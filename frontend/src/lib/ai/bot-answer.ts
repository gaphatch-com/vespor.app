import { aiConfigured, generateJson } from "@/lib/ai/client"
import {
  checkGlobalAiBudget,
  logAiUsage,
  recordAiTokens,
  releaseAiUsage,
} from "@/lib/ai/ai-rate-limit"
import { checkRateLimit, RATE_LIMITS } from "@/lib/auth/rate-limit"

// Messaging must not be an unmetered alternative to the authenticated chat API.
export async function answerBotQuestion(
  userId: string,
  question: string
): Promise<string> {
  if (!aiConfigured()) return "AI isn't available right now — try again later."
  const rate = checkRateLimit(
    `${userId}:bot-ai`,
    RATE_LIMITS.write.limit,
    RATE_LIMITS.write.windowMs
  )
  if (!rate.allowed) return "Too many requests. Please try again shortly."
  if (!(await checkGlobalAiBudget()).allowed)
    return "AI isn't available right now — try again later."
  const usage = await logAiUsage(userId, "chat", 0)
  if (!usage)
    return "You've reached your daily AI chat limit. Try again tomorrow."
  try {
    const { data, tokens } = await generateJson<{ answer: unknown }>(
      'You are Vespor, a concise study helper. Answer in under 120 words. Reply as JSON: {"answer": "..."}.',
      question.slice(0, 4000),
      512
    )
    await recordAiTokens(usage.id, tokens)
    return typeof data.answer === "string"
      ? data.answer.slice(0, 3000)
      : "I couldn't come up with an answer."
  } catch {
    await releaseAiUsage(usage.id)
    return "Something went wrong asking the AI. Try again."
  }
}
