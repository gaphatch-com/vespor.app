// Server-side observability init. Runs once at server startup (enabled via
// experimental.instrumentationHook in next.config). Sentry is only initialised
// when SENTRY_DSN is set, so the app runs fine before monitoring is wired up.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.SENTRY_DSN) {
    const Sentry = await import("@sentry/nextjs")
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      tracesSampleRate: 0.1,
      environment: process.env.VERCEL_ENV || "development",
    })
  }
}
