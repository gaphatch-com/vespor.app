import type { Plan } from "@prisma/client"

// Central free-vs-Pro entitlement rules. AI generation limits live in
// ai-rate-limit.ts (per-day counts); this covers the structural caps.

export const PLAN_LIMITS = {
  FREE: {
    maxSubjects: 5,
    storageBytes: 1 * 1024 * 1024 * 1024, // 1 GB
    communityUpload: false,
    // Telegram bot is available to everyone; WhatsApp is Pro-only.
    telegramBot: true,
    whatsappBot: false,
  },
  PRO: {
    maxSubjects: Infinity,
    storageBytes: 10 * 1024 * 1024 * 1024, // 10 GB
    communityUpload: true,
    telegramBot: true,
    whatsappBot: true,
  },
} as const

export function isPro(plan?: Plan | string | null) {
  return String(plan).toUpperCase() === "PRO"
}

export function limitsFor(plan?: Plan | string | null) {
  return isPro(plan) ? PLAN_LIMITS.PRO : PLAN_LIMITS.FREE
}

// True when a user on `plan` may create another subject given their current count.
export function canCreateSubject(
  plan: Plan | string | null,
  currentCount: number
) {
  return currentCount < limitsFor(plan).maxSubjects
}

// True when an upload of `addedBytes` keeps the user within their storage cap.
export function canStore(
  plan: Plan | string | null,
  currentBytes: number,
  addedBytes: number
) {
  return currentBytes + addedBytes <= limitsFor(plan).storageBytes
}
