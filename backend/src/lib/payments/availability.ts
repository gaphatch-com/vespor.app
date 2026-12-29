import { razorpayConfigured } from "@/lib/payments/razorpay"
import { stripeConfigured } from "@/lib/payments/stripe"

/**
 * Can a student actually buy Student Pro right now? True once either checkout
 * gateway has keys. Beta V1 launches free-only (DEC-054): until this is true,
 * every upgrade surface says "coming soon" instead of offering a button that
 * bounces between /settings and /pricing without ever reaching a checkout.
 *
 * Server-only (reads secret env). Clients get it as `paymentsAvailable` on
 * GET /api/user/me.
 */
export function paymentsConfigured(): boolean {
  return razorpayConfigured() || stripeConfigured()
}
