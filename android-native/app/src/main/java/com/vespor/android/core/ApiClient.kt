package com.vespor.android.core

import com.clerk.api.Clerk
import com.clerk.api.network.serialization.ClerkResult
import com.clerk.api.session.fetchToken
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.decodeFromString
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.MultipartBody
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.asRequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.File
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.TimeUnit

/** Shared JSON codec. Unknown keys ignored, nulls omitted on encode — matches
 *  the API's Zod .strict() expectations (extra fields are a 400). */
@PublishedApi
internal val vesporJson = Json {
  ignoreUnknownKeys = true
  explicitNulls = false
  encodeDefaults = false
  isLenient = true
}

/** Thrown for non-2xx responses, carrying a user-facing message. */
class ApiException(
  val status: Int,
  message: String,
  val retryAfterSeconds: Int? = null,
  val planLimited: Boolean = false,
) : Exception(message)

/**
 * Thin async HTTP client for the Vespor backend. Every request carries the
 * current Clerk session JWT as `Authorization: Bearer <jwt>` — the same token
 * the Next.js middleware verifies for the web app, so all server-side auth
 * rules apply unchanged.
 *
 * Caches are scoped per account (cache keys include the Clerk user id) and
 * wiped on sign-out / identity change so a shared device never serves one
 * user's data to the next.
 */
object ApiClient {
  private val jsonMedia = "application/json; charset=utf-8".toMediaType()
  private val client = OkHttpClient.Builder()
    .connectTimeout(10, TimeUnit.SECONDS) // per-request: fast feedback
    .readTimeout(10, TimeUnit.SECONDS)
    .callTimeout(300, TimeUnit.SECONDS)   // total: uploads up to 50 MB need minutes
    .build()

  /** In-memory GET cache keyed account|path?query, 30 s TTL. */
  @PublishedApi
  internal data class Entry(val value: String, val expiresAt: Long)
  @PublishedApi
  internal val memoryCache = ConcurrentHashMap<String, Entry>()

  @Volatile
  @PublishedApi
  internal var lastUserId: String? = null

  fun resetCaches() {
    memoryCache.clear()
    // OkHttp's internal HTTP cache isn't enabled here; memory is the layer.
  }

  @PublishedApi
  internal suspend fun cachedGet(key: String): String? =
    memoryCache[key]?.takeIf { System.currentTimeMillis() < it.expiresAt }?.value

  @PublishedApi
  internal fun cacheKey(path: String, query: Map<String, String>): String {
    val qs = query.toSortedMap().entries.joinToString("&") { "${it.key}=${it.value}" }
    return "${lastUserId ?: "anon"}|$path${if (qs.isEmpty()) "" else "?$qs"}"
  }

  suspend inline fun <reified T> get(path: String, query: Map<String, String> = emptyMap()): T {
    val key = cacheKey(path, query)
    cachedGet(key)?.let { return vesporJson.decodeFromString(it) }
    val body = raw("GET", path, query, null)
    memoryCache[key] = Entry(body, System.currentTimeMillis() + 30_000)
    return vesporJson.decodeFromString(body)
  }

  suspend inline fun <reified B, reified T> post(path: String, body: B): T {
    val result = vesporJson.decodeFromString<T>(raw("POST", path, emptyMap(), vesporJson.encodeToString(body)))
    memoryCache.keys.removeIf { it.startsWith("${lastUserId ?: "anon"}|$path") }
    return result
  }

  suspend inline fun <reified B, reified T> put(path: String, body: B): T {
    val result = vesporJson.decodeFromString<T>(raw("PUT", path, emptyMap(), vesporJson.encodeToString(body)))
    memoryCache.keys.removeIf { it.startsWith("${lastUserId ?: "anon"}|$path") }
    return result
  }

  suspend inline fun <reified B, reified T> patch(path: String, body: B): T {
    val result = vesporJson.decodeFromString<T>(raw("PATCH", path, emptyMap(), vesporJson.encodeToString(body)))
    memoryCache.keys.removeIf { it.startsWith("${lastUserId ?: "anon"}|$path") }
    return result
  }

  suspend fun delete(path: String) {
    raw("DELETE", path, emptyMap(), null)
    memoryCache.keys.removeIf { it.startsWith("${lastUserId ?: "anon"}|$path") }
  }

  /** Multipart upload (files, community, AI extras). `fields` map to the
   *  route's expected form field names — Zod .strict() applies on the server,
   *  so send exactly the documented fields. */
  suspend inline fun <reified T> upload(
    path: String,
    fileField: String,
    file: File,
    mimeType: String,
    fields: Map<String, String> = emptyMap(),
  ): T {
    val url = Config.apiBaseUrl.toString().trimEnd('/') + "/" + path.trimStart('/')
    val multipart = MultipartBody.Builder().setType(MultipartBody.FORM)
    for ((name, value) in fields) {
      multipart.addFormDataPart(sanitize(name), sanitize(value))
    }
    multipart.addFormDataPart(
      sanitize(fileField),
      sanitize(file.name),
      file.asRequestBody(mimeType.toMediaType()),
    )
    val request = authRequest(url).post(multipart.build()).build()
    val body = executeWithRetry(request)
    return vesporJson.decodeFromString(body)
  }

  /** CR/LF or boundary characters in field values could smuggle extra parts —
   *  strip them from everything that goes into the multipart body. */
  @PublishedApi
  internal fun sanitize(value: String): String =
    value.replace("\r", " ").replace("\n", " ")

  /** Executes the request off the main thread and returns the raw body text. */
  @PublishedApi
  internal suspend fun raw(
    method: String,
    path: String,
    query: Map<String, String>,
    jsonBody: String?,
  ): String {
    val builder = (Config.apiBaseUrl.toString().trimEnd('/') + "/" + path.trimStart('/'))
      .toHttpUrl().newBuilder()
    for ((k, v) in query) builder.addQueryParameter(k, v)
    val request = authRequest(builder.build().toString())
      .method(method, jsonBody?.toRequestBody(jsonMedia))
      .build()
    return executeWithRetry(request)
  }

  @PublishedApi
  internal suspend fun authRequest(url: String): Request.Builder {
    val builder = Request.Builder().url(url).header("Accept", "application/json")
    val token = token()
    lastUserId = Clerk.user?.id
    if (token != null) builder.header("Authorization", "Bearer $token")
    return builder
  }

  /** Fresh token for ~45 s of the ~60 s JWT lifetime. */
  private var cachedToken: String? = null
  private var tokenExpiresAt = 0L

  private suspend fun token(): String? {
    if (!Config.clerkConfigured) {
      cachedToken = null
      return null
    }
    val now = System.currentTimeMillis()
    if (cachedToken != null && now < tokenExpiresAt) return cachedToken
    val fresh = withContext(Dispatchers.Main) {
      val session = Clerk.session ?: return@withContext null
      when (val result = session.fetchToken()) {
        is ClerkResult.Success -> result.value.jwt
        else -> null
      }
    }
    cachedToken = fresh
    tokenExpiresAt = now + 45_000
    return fresh
  }

  @PublishedApi
  /** One retry on 401: the cached JWT may have crossed its ~60 s lifetime —
   *  fetch a fresh token and replay once instead of surfacing a spurious
   *  "signed out". */
  internal suspend fun executeWithRetry(request: Request): String {
    try {
      return execute(request)
    } catch (e: ApiException) {
      if (e.status == 401) {
        cachedToken = null // force a fresh fetch
        val builder = request.newBuilder()
        token()?.let { builder.header("Authorization", "Bearer $it") }
        return execute(builder.build())
      }
      throw e
    }
  }

  internal suspend fun execute(request: Request): String = withContext(Dispatchers.IO) {
    client.newCall(request).execute().use { response ->
      val body = response.body?.string().orEmpty()
      if (!response.isSuccessful) {
        val message = runCatching {
          vesporJson.decodeFromString<ErrorBody>(body).error
        }.getOrNull() ?: when (response.code) {
          401 -> "You're signed out. Please sign in again."
          503 -> "The service isn't configured yet."
          else -> "Request failed (${response.code})."
        }
        val retryAfter = response.header("Retry-After")?.toIntOrNull()
        val planLimited = runCatching {
          vesporJson.decodeFromString<PlanErrorBody>(body).code == "PLAN_LIMIT"
        }.getOrDefault(false)
        if (planLimited) throw ApiException(response.code, "This needs Student Pro.", retryAfter, true)
        throw ApiException(response.code, message, retryAfter)
      }
      body
    }
  }

  @kotlinx.serialization.Serializable
  private data class ErrorBody(val error: String? = null)

  @kotlinx.serialization.Serializable
  private data class PlanErrorBody(val code: String? = null)
}
