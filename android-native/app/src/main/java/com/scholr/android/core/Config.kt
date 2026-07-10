package com.scholr.android.core

import com.scholr.android.BuildConfig

/**
 * App configuration, injected at build time from gradle.properties via
 * [BuildConfig] (see app/build.gradle.kts). Mirrors mobile-native's Config +
 * the web app's "guard until keys exist" convention: the app builds and runs
 * before Clerk is wired up, showing a setup screen instead of crashing.
 */
object Config {
  /** Base URL of the Scholr backend — the same Next.js API the web app uses. */
  val apiBaseUrl: String = BuildConfig.API_BASE_URL.trimEnd('/')

  /** Clerk publishable key. Empty until provided ⇒ auth stays gated. */
  val clerkPublishableKey: String = BuildConfig.CLERK_PUBLISHABLE_KEY.trim()

  /** Whether Clerk has a usable key configured. */
  val clerkConfigured: Boolean = clerkPublishableKey.startsWith("pk_")

  /** Host portion of the backend URL, for display (e.g. "scholr-in.vercel.app"). */
  val apiHost: String =
    apiBaseUrl.substringAfter("://").substringBefore('/')
}
