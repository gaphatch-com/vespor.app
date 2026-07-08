package com.scholr.android.core

import com.clerk.api.Clerk
import com.clerk.api.network.serialization.ClerkResult
import com.clerk.api.session.fetchToken
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.util.concurrent.TimeUnit

/** Shared JSON codec. Unknown keys ignored, nulls omitted on encode — matches
 *  mobile-native's Codable behaviour. */
internal val scholrJson = Json {
  ignoreUnknownKeys = true
  explicitNulls = false
  encodeDefaults = false
  isLenient = true
}

/** Thrown for non-2xx responses, carrying a user-facing message. */
class ApiException(val status: Int, message: String) : Exception(message)

/**
 * Thin async HTTP client for the Scholr backend. Every request carries the
 * current Clerk session JWT as `Authorization: Bearer <jwt>` — the same token
 * the Next.js middleware verifies for the web app, so all the server-side auth +
 * Supabase RLS rules apply unchanged. Mirrors mobile-native's APIClient.swift.
 */
object ApiClient {
  private val jsonMedia = "application/json; charset=utf-8".toMediaType()
  private val client = OkHttpClient.Builder()
    .connectTimeout(10, TimeUnit.SECONDS) // per-request: fast feedback
    .readTimeout(10, TimeUnit.SECONDS)
    .callTimeout(30, TimeUnit.SECONDS)    // total: hard cap
    .build()

  internal suspend inline fun <reified T> get(
    path: String,
    query: Map<String, String> = emptyMap(),
  ): T = scholrJson.decodeFromString(raw("GET", path, query, null))

  internal suspend inline fun <reified B, reified T> post(path: String, body: B): T =
    scholrJson.decodeFromString(raw("POST", path, emptyMap(), scholrJson.encodeToString(body)))

  internal suspend inline fun <reified B, reified T> put(path: String, body: B): T =
    scholrJson.decodeFromString(raw("PUT", path, emptyMap(), scholrJson.encodeToString(body)))

  suspend fun delete(path: String) {
    raw("DELETE", path, emptyMap(), null)
  }

  /** Executes the request off the main thread and returns the raw body text. */
  suspend fun raw(
    method: String,
    path: String,
    query: Map<String, String>,
    jsonBody: String?,
  ): String = withContext(Dispatchers.IO) {
    val urlBuilder = (Config.apiBaseUrl + path).toHttpUrl().newBuilder()
    query.forEach { (k, v) -> urlBuilder.addQueryParameter(k, v) }

    val builder = Request.Builder()
      .url(urlBuilder.build())
      .header("Accept", "application/json")

    bearer()?.let { builder.header("Authorization", "Bearer $it") }

    when (method) {
      "GET" -> builder.get()
      "DELETE" -> builder.delete()
      else -> {
        builder.header("Content-Type", "application/json")
        builder.method(method, (jsonBody ?: "").toRequestBody(jsonMedia))
      }
    }

    client.newCall(builder.build()).execute().use { resp ->
      val text = resp.body?.string().orEmpty()
      if (!resp.isSuccessful) throw ApiException(resp.code, errorMessage(text, resp.code))
      text
    }
  }

  /** Current Clerk session JWT, or null when signed out / unconfigured. */
  private suspend fun bearer(): String? {
    if (!Config.clerkConfigured) return null
    val session = Clerk.session ?: return null
    return when (val result = session.fetchToken()) {
      is ClerkResult.Success -> result.value.jwt
      is ClerkResult.Failure -> null
    }
  }

  private fun errorMessage(body: String, status: Int): String {
    val parsed = runCatching { scholrJson.decodeFromString<ErrorBody>(body).error }.getOrNull()
    if (!parsed.isNullOrEmpty()) return parsed
    return when (status) {
      401 -> "You're signed out. Please sign in again."
      503 -> "The service isn't configured yet."
      else -> "Request failed ($status)."
    }
  }

  @Serializable
  private data class ErrorBody(val error: String? = null)
}

/** Convenience: a throwable's message or a generic fallback. */
fun Throwable.displayMessage(): String =
  message?.takeUnless { it.isBlank() } ?: "Something went wrong."
