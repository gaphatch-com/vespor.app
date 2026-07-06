import type { CapacitorConfig } from "@capacitor/cli"

// Scholr native shell (iOS / iPad / Android) via Capacitor.
// See docs/PLATFORMS.md — one web codebase (frontend/) wrapped per platform.
//
// Scholr uses SSR + API routes, so the app is NOT a fully static export. The
// recommended setup is to point the native shell at the hosted web app via
// `server.url` (below). `webDir` is only used as a fallback bundle location.
const config: CapacitorConfig = {
  appId: "com.scholr.app",
  appName: "Scholr",
  // Fallback local web assets. Populate this by exporting/copying a web build
  // here, or rely on server.url to load the hosted app.
  webDir: "www",
  server: {
    // Load the live web app inside the native shell (works with SSR + APIs).
    // Override with the local dev URL (e.g. http://192.168.x.x:3000) during
    // live-reload development: `cap run ios --live-reload`.
    url:
      process.env.SCHOLR_MOBILE_URL ||
      "https://scholr-in.vercel.app",
    cleartext: false,
    // Keep cross-domain redirects INSIDE the WebView instead of kicking to
    // Safari. Clerk's auth handshake redirects to its own domain (dev:
    // *.clerk.accounts.dev; prod: clerk.<domain>), and its CAPTCHA uses
    // Cloudflare Turnstile — without these the app WebView goes blank.
    allowNavigation: [
      "*.clerk.accounts.dev",
      "*.clerk.com",
      "clerk.scholr.ed.co",
      "*.vercel.app",
      "challenges.cloudflare.com",
      "accounts.google.com",
    ],
  },
  ios: {
    contentInset: "always",
  },
  android: {
    // Allow only https (no cleartext) in production shells.
    allowMixedContent: false,
  },
}

export default config
