import type { Instrumentation } from "next"
import { sentryConfigured, sentryOptions } from "@/lib/integrations/sentry"

// Server and edge error reporting. Guarded: does nothing without a DSN.
export async function register() {
  if (!sentryConfigured()) return
  const Sentry = await import("@sentry/nextjs")
  Sentry.init(sentryOptions())
}

export const onRequestError: Instrumentation.onRequestError = async (
  ...args
) => {
  if (!sentryConfigured()) return
  const Sentry = await import("@sentry/nextjs")
  Sentry.captureRequestError(...args)
}
