import Stripe from "stripe"

// Stripe client for Student Pro billing. Guarded like the other providers so
// the app builds/runs before keys exist (BUILD_PLAN §5.7). Set STRIPE_SECRET_KEY,
// STRIPE_WEBHOOK_SECRET, and the price IDs in Vercel when billing goes live.

export function stripeConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY)
}

// Price IDs for the two Student Pro billing intervals (₹99/mo · ₹799/yr).
export const STRIPE_PRICES = {
  monthly: process.env.STRIPE_PRICE_MONTHLY,
  yearly: process.env.STRIPE_PRICE_YEARLY,
} as const

export type BillingInterval = keyof typeof STRIPE_PRICES

// Lazily constructed so importing this module never throws when unconfigured.
let client: Stripe | null = null
export function getStripe(): Stripe {
  if (!process.env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY not configured")
  }
  if (!client) {
    client = new Stripe(process.env.STRIPE_SECRET_KEY)
  }
  return client
}
