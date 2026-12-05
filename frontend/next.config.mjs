import { fileURLToPath } from "node:url"

/** @type {import('next').NextConfig} */

// Next's dev server (react-refresh/HMR) and ClerkJS's dev build both evaluate
// strings as JavaScript, so `next dev` needs 'unsafe-eval' or the sign-in widget
// never mounts (EvalError, blank form). Production builds need no eval — keep it
// out of the deployed policy.
const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""

const firebaseAuthDomain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
const firebasePreviewOrigin = /^[a-z0-9-]+\.firebaseapp\.com$/.test(
  firebaseAuthDomain ?? ""
)
  ? ` https://${firebaseAuthDomain}`
  : ""

// Baseline security headers applied to every response.
// Content-Security-Policy — defense-in-depth. This CSP is deliberately
// practical (not lock-tight) so Clerk, Next.js inline scripts, and all
// integrated services keep working. If you add a new service that loads
// scripts/images or fetches from a CDN, update the relevant directive (or
// add a new one) and also add the origin to the relevant .env.example var.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    // Join array to avoid literal newline bytes that Node 25+ rejects in headers.
    value: [
      "default-src 'self'",
      // NOTE: 'strict-dynamic' + a static empty 'nonce-' was previously here and
      // silently broke ALL client JS (Clerk, hydration) in real browsers:
      // 'strict-dynamic' makes browsers ignore 'unsafe-inline', 'self', and the
      // host allowlist, while the empty nonce matched no script. Since this CSP
      // is served as a static header (no per-request nonce), the practical policy
      // below — 'self' 'unsafe-inline' + explicit host allowlist — is the correct
      // one. (A proper nonce-based CSP would require generating a per-request
      // nonce in middleware and is a separate hardening task.)
      // Clerk hosts: *.clerk.accounts.dev = DEV instance (localhost); clerk.vespor.app
      // = PROD instance Frontend API (loads ClerkJS + all /v1 calls) — required once
      // pk_live is live or sign-in is CSP-blocked (blank widget). challenges.cloudflare.com
      // = Clerk's bot-protection (Turnstile) widget on sign-up.
      // *.protect.clerk.com = Clerk's abuse and fraud protection. connect-src needs
      // ":*" because those hosts are also served on ports other than 443.
      "script-src 'self' 'unsafe-inline'" +
        devEval +
        " https://*.clerk.accounts.dev https://*.clerk.dev https://clerk.vespor.app https://challenges.cloudflare.com https://*.protect.clerk.com https://*.supabase.co https://*.stripe.com https://js.stripe.com https://*.razorpay.com https://api.razorpay.com https://api.groq.com https://fonts.googleapis.com https://*.posthog.com https://*.sentry.io https://graph.facebook.com https://*.fbcdn.net https://api.resend.com https://*.vercel.app" +
        " https://www.googletagmanager.com" +
        (firebasePreviewOrigin ? " https://apis.google.com" : ""),
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      // ClerkJS spins up web workers from blob: URLs.
      "worker-src 'self' blob:",
      // img.clerk.com serves Clerk's social-provider logos (Google, etc.) and
      // user avatars — without it those images are CSP-blocked and render broken.
      "img-src 'self' data: blob: https://*.clerk.accounts.dev https://clerk.vespor.app https://img.clerk.com https://*.supabase.co https://*.stripe.com https://*.razorpay.com https://*.posthog.com https://*.sentry.io https://graph.facebook.com https://*.fbcdn.net https://*.vercel.app https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
      "connect-src 'self' https://*.clerk.accounts.dev https://*.clerk.dev https://clerk.vespor.app https://*.protect.clerk.com:* https://*.supabase.co https://*.stripe.com https://api.razorpay.com https://api.groq.com https://*.posthog.com https://*.sentry.io https://graph.facebook.com https://api.resend.com https://*.vercel.app https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com ws: wss:" +
        (process.env.NODE_ENV === "development"
          ? " http://127.0.0.1:9099"
          : "") +
        (firebasePreviewOrigin
          ? " https://identitytoolkit.googleapis.com https://securetoken.googleapis.com" +
            firebasePreviewOrigin
          : ""),
      "frame-src 'self' https://*.clerk.accounts.dev https://*.clerk.dev https://clerk.vespor.app https://challenges.cloudflare.com https://*.protect.clerk.com https://*.stripe.com https://js.stripe.com https://*.razorpay.com" +
        firebasePreviewOrigin,
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
]

// Routes of the retired web dashboard and onboarding. /workspace is not one of
// them: middleware sends signed-out visitors to sign-in and applies the launch
// gate (ADMIN_EMAILS / BETA_EMAILS) to everyone else.
const RETIRED_APP_ROUTES = [
  ...(process.env.NODE_ENV === "development" ? [] : ["onboarding"]),
  "dashboard",
  "ai",
  "attendance",
  "community",
  "digest",
  "expenses",
  "files",
  "focus",
  "forum",
  "friends",
  "library",
  "life",
  "marks",
  "notes",
  "placements",
  "planner",
  "resume",
  "review",
  "schedule",
  "settings",
  "shared-notes",
  "skills",
  "study",
  "subjects",
  "tasks",
  "timetable",
  "toolbox",
]

const nextConfig = {
  outputFileTracingRoot: fileURLToPath(new URL("../", import.meta.url)),
  // A separate build folder for local preview builds, so they don't collide
  // with a `next dev` running in the same checkout. Unset (".next") on Vercel.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
  // Redirects run before middleware, so signed-out visitors following an old
  // link never bounce through sign-in first.
  async redirects() {
    return [
      // Retired marketing pages (Phase 4).
      ...["/news", "/about", "/landing"].flatMap((p) => [
        { source: p, destination: "/", permanent: true },
        { source: `${p}/:path*`, destination: "/", permanent: true },
      ]),
      // Help pages are temporarily hidden. Keep their source for when they return.
      ...["/faq", "/support", "/contact"].map((source) => ({
        source,
        destination: "/",
        permanent: false,
      })),
      // Web sign-up retired: students sign up in the apps.
      ...(process.env.NODE_ENV === "development" &&
      process.env.NEXT_PUBLIC_WEB_BETA === "true"
        ? []
        : [
            {
              source: "/sign-up/:path*",
              destination: "/waitlist",
              permanent: false,
            },
            { source: "/sign-up", destination: "/waitlist", permanent: false },
          ]),
      // The web app moved to iPhone and Android (Phase 5). Old bookmarks land
      // on the invite page instead of a 404. Temporary, in case paths are reused.
      ...["features", "pricing"].map((section) => ({
        source: `/${section}`,
        destination:
          process.env.NEXT_PUBLIC_SITE_MODE === "full" ? `/#${section}` : "/",
        permanent: false,
      })),
      ...RETIRED_APP_ROUTES.flatMap((p) => [
        { source: `/${p}`, destination: "/launching-soon", permanent: false },
        {
          source: `/${p}/:path*`,
          destination: "/launching-soon",
          permanent: false,
        },
      ]),
    ]
  },
}

export default nextConfig
