import { webBetaEnabled } from "@/lib/auth/web-beta"
/**
 * Public-site configuration — the one place the call to action is decided.
 *
 * Vespor is an iPhone and Android app; the website sells it. Before the apps
 * are in the stores every CTA leads to the waitlist. Flip
 * NEXT_PUBLIC_LAUNCH_STAGE to `beta` or `live` and set the store URLs, and every
 * page retargets at once. (NEXT_PUBLIC_ vars are inlined at build time, so
 * they are read with static property access below, never process.env[key].)
 */

export type LaunchStage = "waitlist" | "beta" | "live"

export type PrimaryCta = {
  label: string
  href: string
  /** A store link: opens outside the site. */
  external: boolean
}

export type StoreLinks = { ios?: string; android?: string }

export function parseStage(raw: string | undefined): LaunchStage {
  return raw === "beta" || raw === "live" ? raw : "waitlist"
}

const WAITLIST_CTA: PrimaryCta = {
  label: "Sign up",
  href: "/waitlist",
  external: false,
}

export function ctaFor(stage: LaunchStage, stores: StoreLinks): PrimaryCta {
  if (stage === "waitlist") return WAITLIST_CTA
  if (stage === "live" && stores.ios && stores.android) {
    return { label: "Get the app", href: "/waitlist#download", external: false }
  }
  const href = stores.ios || stores.android
  return href ? { label: "Get the app", href, external: true } : WAITLIST_CTA
}

export const LAUNCH_STAGE = parseStage(process.env.NEXT_PUBLIC_LAUNCH_STAGE)

export const STORE_LINKS: StoreLinks = {
  ios: process.env.NEXT_PUBLIC_IOS_URL || undefined,
  android: process.env.NEXT_PUBLIC_ANDROID_URL || undefined,
}

/** The CTA every public surface renders. No page hardcodes its own. */
export function getPrimaryCta(): PrimaryCta {
  if (webBetaEnabled())
    return { label: "Sign up", href: "/sign-up", external: false }
  return ctaFor(LAUNCH_STAGE, STORE_LINKS)
}

/**
 * A launch date, when one is announced ("2026-11-15"). Null shows no date
 * anywhere; the site never renders a countdown.
 */
export const LAUNCH_DATE: string | null = null

export const WAITLIST_CONFIRMATION = {
  title: "You’re on the list.",
  description: "We’ll email you when your Vespor invite is ready.",
}

export const SUPPORT_EMAIL = "hello@vespor.app"

export const PRO_MONTHLY_PRICE_INR = 499
export const PRO_PRICE = `₹${PRO_MONTHLY_PRICE_INR}`

/**
 * How much of the product the public site shows.
 *   teaser (default): what Vespor is, that it's in development, and the
 *     waitlist. No screens, no feature list; /features and /pricing
 *     redirect home.
 *   full: the whole product site. Set NEXT_PUBLIC_SITE_MODE=full to reveal.
 */
export type SiteMode = "teaser" | "full"

export function parseSiteMode(raw: string | undefined): SiteMode {
  return raw === "full" ? "full" : "teaser"
}

export const SITE_MODE = parseSiteMode(process.env.NEXT_PUBLIC_SITE_MODE)

/** Pages that exist only in the full site. */
export const FULL_SITE_PATHS = ["/#features", "/#pricing"]
