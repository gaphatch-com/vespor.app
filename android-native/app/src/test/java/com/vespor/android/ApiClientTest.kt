package com.vespor.android

import com.vespor.android.domain.ApiError
import com.vespor.android.network.ApiClient
import com.vespor.android.network.Conditional
import com.vespor.android.network.HttpRequest
import com.vespor.android.network.HttpResponse
import com.vespor.android.network.HttpTransport
import com.vespor.android.network.TokenProvider
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Assert.fail
import org.junit.Test

class ApiErrorTest {
  private fun map(status: Int, body: String, retryAfter: String? = null) =
    ApiError.from(status, body, retryAfter)

  @Test fun mapsTheServerContract() {
    assertEquals(ApiError.Unauthorized, map(401, """{"error":"Unauthorized"}"""))
    assertEquals(ApiError.LaunchGate, map(403, """{"error":"launch_gate"}"""))
    assertEquals(ApiError.ProRequired, map(403, """{"error":"pro_required","message":"x"}"""))
    assertEquals(ApiError.RateLimited(5), map(429, """{"error":"slow"}""", "5"))
    assertEquals(ApiError.NotConfigured, map(503, """{"error":"Service not configured"}"""))
    assertEquals(
      ApiError.Server(404, "Subject not found"),
      map(404, """{"error":"Subject not found"}"""),
    )
    assertEquals(ApiError.Server(500, null), map(500, "<html>"))
  }

  @Test fun otherForbiddenIsAPlainServerError() {
    assertEquals(ApiError.Server(403, "nope"), map(403, """{"error":"nope"}"""))
  }

  @Test fun messagesAreHumanAndNeverEmpty() {
    val all = listOf(
      ApiError.Unauthorized, ApiError.LaunchGate, ApiError.ProRequired,
      ApiError.RateLimited(5), ApiError.RateLimited(null), ApiError.NotConfigured,
      ApiError.Offline, ApiError.Server(500, null), ApiError.Server(404, "Subject not found"),
      ApiError.Decoding, ApiError.NotModified,
    )
    for (e in all) {
      assertFalse("$e", e.userMessage.isEmpty())
      assertFalse("$e", e.userMessage.lowercase().startsWith("error"))
    }
    assertEquals("Subject not found", ApiError.Server(404, "Subject not found").userMessage)
  }
}

/** Behaviour of the client against a scripted wire. */
class ApiClientTest {
  private class FakeTokens(private var next: Int = 0) : TokenProvider {
    val calls = mutableListOf<Boolean>()
    override suspend fun token(forceRefresh: Boolean): String? {
      calls.add(forceRefresh)
      return "tok${next++}"
    }
  }

  private class NoToken : TokenProvider {
    override suspend fun token(forceRefresh: Boolean): String? = null
  }

  private class FakeWire(val handler: (HttpRequest) -> HttpResponse) : HttpTransport {
    val requests = mutableListOf<HttpRequest>()
    override suspend fun execute(request: HttpRequest): HttpResponse {
      requests.add(request)
      return handler(request)
    }
  }

  private fun ok(body: String, headers: Map<String, String> = emptyMap()) =
    HttpResponse(200, headers, body)

  private fun client(tokens: TokenProvider, wire: HttpTransport) =
    ApiClient("https://vespor.app/", tokens, wire)

  @Test fun sendsBearerTokenAndReturnsTheBody() = runBlocking {
    val wire = FakeWire { ok("""{"a":1}""") }
    val body = client(FakeTokens(), wire).get("api/subjects", mapOf("b" to "2 x", "a" to "1"))
    assertEquals("""{"a":1}""", body)
    val r = wire.requests.single()
    assertEquals("Bearer tok0", r.headers["Authorization"])
    assertEquals("https://vespor.app/api/subjects?a=1&b=2%20x", r.url)
  }

  @Test fun refreshesTheTokenOnceOn401() = runBlocking {
    val tokens = FakeTokens()
    var n = 0
    val wire = FakeWire {
      if (n++ == 0) HttpResponse(401, emptyMap(), """{"error":"Unauthorized"}""") else ok("{}")
    }
    client(tokens, wire).get("api/user/me")
    assertEquals(listOf(false, true), tokens.calls)
    assertEquals("Bearer tok1", wire.requests[1].headers["Authorization"])
  }

  @Test fun givesUpAfterOneRefresh() = runBlocking {
    val wire = FakeWire { HttpResponse(401, emptyMap(), "{}") }
    try {
      client(FakeTokens(), wire).get("api/user/me")
      fail("expected Unauthorized")
    } catch (e: ApiError.Unauthorized) {
      assertEquals(2, wire.requests.size)
    }
  }

  @Test fun surfacesLaunchGate() = runBlocking {
    val wire = FakeWire { HttpResponse(403, emptyMap(), """{"error":"launch_gate"}""") }
    try {
      client(FakeTokens(), wire).get("api/subjects")
      fail("expected LaunchGate")
    } catch (e: ApiError.LaunchGate) {
      assertEquals(1, wire.requests.size)
    }
  }

  @Test fun conditionalGetSendsETagAndHandles304() = runBlocking {
    val wire = FakeWire { req ->
      if (req.headers["If-None-Match"] == "\"v1\"") HttpResponse(304, emptyMap(), "")
      else ok("""{"d":1}""", mapOf("etag" to "\"v2\""))
    }
    val c = client(FakeTokens(), wire)
    assertEquals(Conditional.NotModified, c.getConditional("api/widget/today", etag = "\"v1\""))
    assertEquals(
      Conditional.Fresh("""{"d":1}""", "\"v2\""),
      c.getConditional("api/widget/today", etag = null),
    )
  }

  @Test fun sendForwardsBodyAndIdempotencyKey() = runBlocking {
    val wire = FakeWire { ok("{}") }
    client(FakeTokens(), wire).send("POST", "api/tasks", """{"title":"x"}""", "key-123")
    val r = wire.requests.single()
    assertEquals("POST", r.method)
    assertEquals("""{"title":"x"}""", r.body)
    assertEquals("key-123", r.headers["Idempotency-Key"])
    assertEquals("application/json", r.headers["Content-Type"])
  }

  @Test fun noTokenMeansNoAuthorizationHeader() = runBlocking {
    val wire = FakeWire { ok("{}") }
    client(NoToken(), wire).get("api/universities")
    assertNull(wire.requests.single().headers["Authorization"])
  }

  @Test fun honoursRetryAfter() = runBlocking {
    val wire = FakeWire { HttpResponse(429, mapOf("retry-after" to "12"), """{"error":"slow"}""") }
    try {
      client(FakeTokens(), wire).get("api/ai/explain")
      fail("expected RateLimited")
    } catch (e: ApiError.RateLimited) {
      assertEquals(12, e.retryAfter)
      assertTrue(e.userMessage.contains("12 s"))
    }
  }
}
