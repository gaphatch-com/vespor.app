package com.vespor.android

import com.vespor.android.domain.ApiError
import com.vespor.android.sync.InMemoryOutboxStore
import com.vespor.android.sync.OutboxItem
import com.vespor.android.sync.OutboxTransport
import com.vespor.android.sync.SyncEngine
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

/** Scripted transport: each send pops the next result for that item's path. */
private class FakeTransport : OutboxTransport {
  val results = mutableMapOf<String, ArrayDeque<ApiError?>>()
  val sent = mutableListOf<Pair<String, String>>()

  override suspend fun send(item: OutboxItem) {
    sent.add(item.path to item.idempotencyKey)
    val next = results[item.path]?.removeFirstOrNull()
    if (next != null) throw next
  }

  fun fail(path: String, vararg errors: ApiError) {
    results[path] = ArrayDeque(errors.toList())
  }
}

class SyncEngineTest {
  private lateinit var store: InMemoryOutboxStore
  private lateinit var transport: FakeTransport
  private var now = 1_000_000L
  private lateinit var engine: SyncEngine

  @Before fun setUp() {
    store = InMemoryOutboxStore()
    transport = FakeTransport()
    now = 1_000_000L
    engine = SyncEngine(store, transport) { now }
  }

  private suspend fun enqueue(path: String) =
    engine.enqueue("PUT", path, "{}", drain = false)

  @Test fun drainsInOrderAndDeletesSent() = runBlocking {
    enqueue("a"); enqueue("b"); enqueue("c")
    val summary = engine.drain()
    assertEquals(listOf("a", "b", "c"), transport.sent.map { it.first })
    assertEquals(3, summary.sent)
    assertTrue(store.all().isEmpty())
  }

  @Test fun transientFailureStopsTheDrainToKeepOrder() = runBlocking {
    transport.fail("a", ApiError.Offline)
    enqueue("a"); enqueue("b")
    val summary = engine.drain()
    assertEquals("b must not overtake a", listOf("a"), transport.sent.map { it.first })
    assertEquals(0, summary.sent)
    val items = store.all()
    assertEquals(listOf("a", "b"), items.map { it.path })
    assertEquals(1, items[0].attempts)
    assertEquals(OutboxItem.State.PENDING, items[0].state)
    assertEquals(now + 2_000, items[0].nextAttemptAtMillis)
  }

  @Test fun backoffDoublesAndIsCapped() {
    assertEquals(2.0, SyncEngine.backoffSeconds(1), 0.0)
    assertEquals(4.0, SyncEngine.backoffSeconds(2), 0.0)
    assertEquals(32.0, SyncEngine.backoffSeconds(5), 0.0)
    assertEquals(300.0, SyncEngine.backoffSeconds(30), 0.0)
  }

  @Test fun waitsUntilTheNextAttemptTime() = runBlocking {
    transport.fail("a", ApiError.Server(503, null))
    enqueue("a")
    engine.drain()
    engine.drain() // too soon: nothing sent
    assertEquals(1, transport.sent.size)
    now += 3_000
    val summary = engine.drain()
    assertEquals(1, summary.sent)
    assertEquals(2, transport.sent.size)
  }

  @Test fun permanentFailureIsParkedAndTheDrainContinues() = runBlocking {
    transport.fail("bad", ApiError.Server(404, "Task not found"))
    enqueue("bad"); enqueue("good")
    val summary = engine.drain()
    assertEquals(1, summary.failed)
    assertEquals(1, summary.sent)
    val items = store.all()
    assertEquals(listOf("bad"), items.map { it.path })
    assertEquals(OutboxItem.State.FAILED, items[0].state)
    assertEquals("Task not found", items[0].lastError)
  }

  @Test fun classifiesErrors() {
    assertTrue(SyncEngine.isTransient(ApiError.Offline))
    assertTrue(SyncEngine.isTransient(ApiError.Unauthorized))
    assertTrue(SyncEngine.isTransient(ApiError.LaunchGate))
    assertTrue(SyncEngine.isTransient(ApiError.RateLimited(3)))
    assertTrue(SyncEngine.isTransient(ApiError.Server(500, null)))
    assertTrue(SyncEngine.isTransient(ApiError.NotConfigured))
    assertFalse(SyncEngine.isTransient(ApiError.Server(400, null)))
    assertFalse(SyncEngine.isTransient(ApiError.ProRequired))
    assertFalse(SyncEngine.isTransient(ApiError.Decoding))
  }

  @Test fun retryAfterIsHonoured() = runBlocking {
    transport.fail("a", ApiError.RateLimited(30))
    enqueue("a")
    engine.drain()
    assertEquals(now + 30_000, store.all()[0].nextAttemptAtMillis)
  }

  @Test fun idempotencyKeyIsStableAcrossRetries() = runBlocking {
    transport.fail("a", ApiError.Offline)
    enqueue("a")
    engine.drain()
    now += 10_000
    engine.drain()
    assertEquals(2, transport.sent.size)
    assertEquals(transport.sent[0].second, transport.sent[1].second)
    assertFalse(transport.sent[0].second.isEmpty())
  }

  @Test fun retryRequeuesAFailedItemAndDiscardRemovesIt() = runBlocking {
    transport.fail("bad", ApiError.Server(422, null))
    enqueue("bad")
    engine.drain()
    var item = store.all()[0]
    assertEquals(OutboxItem.State.FAILED, item.state)

    engine.retry(item.id)
    item = store.all()[0]
    assertEquals(OutboxItem.State.PENDING, item.state)
    assertEquals(0, item.attempts)
    assertEquals(1, engine.drain().sent)

    transport.fail("x", ApiError.Server(400, null))
    enqueue("x")
    engine.drain()
    val failed = store.all()[0]
    engine.discard(failed.id)
    assertTrue(store.all().isEmpty())
  }

  @Test fun statusCounts() = runBlocking {
    transport.fail("bad", ApiError.Server(400, null))
    transport.fail("slow", ApiError.Offline)
    enqueue("bad"); enqueue("slow")
    engine.drain()
    val status = engine.status()
    assertEquals(1, status.pending)
    assertEquals(1, status.failed)
  }

  @Test fun wipeClearsEverything() = runBlocking {
    enqueue("a")
    engine.wipe()
    assertTrue(store.all().isEmpty())
  }
}
