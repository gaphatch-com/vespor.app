/** @type {import('next').NextConfig} */

// Baseline security headers applied to every response.
// NOTE: a strict Content-Security-Policy is intentionally NOT set yet — it needs
// careful tuning with Clerk, Supabase, Stripe/Razorpay, and Google Fonts so it
// doesn't break them. Add CSP during the security-hardening pass (see docs/DEVOPS.md).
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
]

const nextConfig = {
  // Enables instrumentation.ts (server-side Sentry init) on Next 14.
  experimental: { instrumentationHook: true },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }]
  },
}

export default nextConfig
