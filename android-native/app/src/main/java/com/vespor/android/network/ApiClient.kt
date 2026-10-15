package com.vespor.android.network

import com.vespor.android.domain.ApiError
import java.net.URLEncoder

/**
 * Supplies the bearer token for API calls. `forceRefresh` is set on the single
 * retry after a 401, when the cached session JWT has probably expired. Kept
 * behind an interface so the auth vendor can be swapped (native apps spec §10).
 */
interface TokenProvider {
  suspend fun token(forceRefresh: Boolean): String?
}

data class HttpRequest(
  val method: String,
  val url: String,
  val headers: Map<String, String>,
  val body: String?,
)

/** Header names are lowercase. */
data class HttpResponse(
  val status: Int,
  val headers: Map<String, String>,
  val body: String,
)

/**
 * The wire. Implementations throw [ApiError.Offline] when there is no network
 * and [ApiError.Server] with status 0 for any other transport failure.
 */
interface HttpTransport {
  suspend fun execute(request: HttpRequest): HttpResponse
}

/** The result of a conditional GET. */
sealed class Conditional {
  data class Fresh(val body: String, val etag: String?) : Conditional()
  data object NotModified : Conditional()
}

/**
 * JSON-over-HTTP client for the Vespor API: Bearer Clerk JWT, one
 * refresh-and-retry on 401, server error contract mapped to [ApiError].
 * Bodies travel as JSON text; screens decode with kotlinx.serialization.
 * Stateless apart from its injected dependencies, so tests swap both.
 */
class ApiClient(
  baseUrl: String,
  private val tokens: TokenProvider,
  private val transport: HttpTransport,
) {
  private val base = baseUrl.trimEnd('/')

  suspend fun get(path: String, query: Map<String, String> = emptyMap()): String =
    perform(request("GET", path, query)).body

  /** GET with an ETag. Returns [Conditional.NotModified] on 304 so callers keep what they have. */
  suspend fun getConditional(
    path: String,
    query: Map<String, String> = emptyMap(),
    etag: String?,
  ): Conditional {
    var req = request("GET", path, query)
    if (etag != null) req = req.copy(headers = req.headers + ("If-None-Match" to etag))
    return try {
      val response = perform(req)
      Conditional.Fresh(response.body, response.headers["etag"])
    } catch (e: ApiError.NotModified) {
      Conditional.NotModified
    }
  }

  /** Sends pre-encoded JSON and returns the response text (also used for outbox replay). */
  suspend fun send(
    method: String,
    path: String,
    body: String,
    idempotencyKey: String? = null,
  ): String {
    var headers = mapOf("Accept" to "application/json", "Content-Type" to "application/json")
    if (idempotencyKey != null) headers = headers + ("Idempotency-Key" to idempotencyKey)
    return perform(HttpRequest(method, url(path, emptyMap()), headers, body)).body
  }

  private fun request(method: String, path: String, query: Map<String, String>) =
    HttpRequest(method, url(path, query), mapOf("Accept" to "application/json"), null)

  private fun url(path: String, query: Map<String, String>): String {
    val joined = base + "/" + path.trimStart('/')
    if (query.isEmpty()) return joined
    val qs = query.toSortedMap().entries.joinToString("&") { (k, v) -> "${enc(k)}=${enc(v)}" }
    return "$joined?$qs"
  }

  private fun enc(value: String) = URLEncoder.encode(value, "UTF-8").replace("+", "%20")

  private suspend fun perform(request: HttpRequest): HttpResponse =
    try {
      attempt(request, forceRefresh = false)
    } catch (e: ApiError.Unauthorized) {
      // One retry with a fresh token: the cached session JWT lives ~60 s.
      attempt(request, forceRefresh = true)
    }

  private suspend fun attempt(original: HttpRequest, forceRefresh: Boolean): HttpResponse {
    val token = tokens.token(forceRefresh)
    val request =
      if (token != null) original.copy(headers = original.headers + ("Authorization" to "Bearer $token"))
      else original
    val response = transport.execute(request)
    if (response.status == 304) throw ApiError.NotModified
    if (response.status !in 200..299) {
      throw ApiError.from(response.status, response.body, response.headers["retry-after"])
    }
    return response
  }
}
