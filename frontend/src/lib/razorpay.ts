import Razorpay from "razorpay"

// Razorpay client for Student Pro billing in India (UPI/netbanking/cards).
// Guarded like Stripe so the app builds/runs before keys exist (BUILD_PLAN §5.6).
// Set RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, RAZORPAY_WEBHOOK_SECRET, and the
// plan IDs in Vercel when billing goes live.

export function razorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET)
}

// Razorpay plan IDs for the two Student Pro intervals (₹99/mo · ₹799/yr).
export const RAZORPAY_PLANS = {
  monthly: process.env.RAZORPAY_PLAN_MONTHLY,
  yearly: process.env.RAZORPAY_PLAN_YEARLY,
} as const

export type RazorpayInterval = keyof typeof RAZORPAY_PLANS

// total_count = number of billing cycles the subscription runs for.
export const RAZORPAY_TOTAL_COUNT = { monthly: 120, yearly: 10 } as const

let client: Razorpay | null = null
export function getRazorpay(): Razorpay {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("Razorpay not configured")
  }
  if (!client) {
    client = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })
  }
  return client
}
