package com.vespor.android

import android.app.Application
import com.clerk.api.Clerk
import com.vespor.android.core.Config

/**
 * Application entry point. Guard until keys exist (same convention as the web
 * app): only initialize Clerk when a real publishable key is present; otherwise
 * the setup screen is shown and Clerk is never touched.
 */
class VesporApp : Application() {
  override fun onCreate() {
    super.onCreate()
    if (Config.clerkConfigured) {
      Clerk.initialize(this, publishableKey = Config.clerkPublishableKey)
    }
  }
}
