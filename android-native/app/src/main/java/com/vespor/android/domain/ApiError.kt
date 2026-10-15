package com.vespor.android.domain

/**
 * Every way a request can fail, mapped from the server's error contract
 * (docs/api/v1-contract.md). Screens switch on these instead of status codes.
 * Mirrors `APIError` in ios-native.
 */
sealed class ApiError : Exception() {
  data object Unauthorized : ApiError()

  /** Signed in, but the launch gate is still closed for this account. */
  data object LaunchGate : ApiError()

  /** A Student Pro feature. */
  data object ProRequired : ApiError()

  data class RateLimited(val retryAfter: Int?) : ApiError()

  /** An optional server-side service is not set up yet. */
  data object NotConfigured : ApiError()

  data object Offline : ApiError()

  data class Server(val status: Int, val serverMessage: String?) : ApiError()

  data object Decoding : ApiError()

  /** A conditional GET whose ETag still matches (callers usually never see it). */
  data object NotModified : ApiError()

  /** Short, human, never "Error: …" (Phase 1 voice rules). */
  val userMessage: String
    get() = when (this) {
      Unauthorized -> "You've been signed out. Sign in again to continue."
      LaunchGate -> "Vespor isn't open to everyone yet."
      ProRequired -> "This is part of Student Pro."
      is RateLimited ->
        if (retryAfter != null) "Too many requests. Try again in $retryAfter s."
        else "Too many requests. Try again in a moment."
      NotConfigured -> "This isn't available yet."
      Offline -> "You're offline. We'll catch up when you're back."
      is Server -> serverMessage ?: "Something went wrong on our side. Try again."
      Decoding -> "Couldn't read the server's reply. Try again."
      NotModified -> "Already up to date."
    }

  override val message: String get() = userMessage

  companion object {
    /** Maps an HTTP failure. `body` is the raw response text, `{"error":"…"}` when well formed. */
    fun from(status: Int, body: String, retryAfter: String?): ApiError {
      val error = errorField(body)
      return when {
        status == 401 -> Unauthorized
        status == 403 && error == "launch_gate" -> LaunchGate
        status == 403 && error == "pro_required" -> ProRequired
        status == 429 -> RateLimited(retryAfter?.trim()?.toIntOrNull())
        status == 503 -> NotConfigured
        else -> Server(status, error)
      }
    }

    /**
     * The top-level string "error" member, or null. A small scanner, not a
     * JSON library, so this layer stays free of dependencies; the server's
     * error bodies are flat objects.
     */
    internal fun errorField(body: String): String? {
      val match = Regex("\"error\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"").find(body) ?: return null
      return match.groupValues[1]
        .replace("\\\"", "\"")
        .replace("\\\\", "\\")
        .replace("\\n", "\n")
    }
  }
}
