import type { init } from "@sentry/nextjs"

type SentryOptions = NonNullable<Parameters<typeof init>[0]>

export function sentryConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN)
}

// One set of options for browser, server and edge. The SDK collects request
// bodies, cookies, headers and local variables by default; students' notes and
// session tokens must not leave the app inside an error report.
export function sentryOptions(): SentryOptions {
  return {
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    environment:
      process.env.VERCEL_ENV ||
      process.env.NEXT_PUBLIC_VERCEL_ENV ||
      "development",
    tracesSampleRate: 0.1,
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      graphQL: { document: false, variables: false },
      genAI: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
      stackFrameVariables: false,
    },
  }
}
