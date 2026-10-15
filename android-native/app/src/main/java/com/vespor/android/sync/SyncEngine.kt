package com.vespor.android.sync

import com.vespor.android.domain.ApiError
import kotlinx.coroutines.sync.Mutex
import java.util.UUID
import kotlin.math.min
import kotlin.math.pow

/**
 * One queued write. A value snapshot, so the engine's logic never touches
 * Room objects directly and can be tested with an in-memory store.
 */
data class OutboxItem(
  val id: String,
  /** Insertion order; the drain is strictly FIFO on this. */
  val seq: Int,
  val createdAtMillis: Long,
  val method: String,
  val path: String,
  val body: String,
  /**
   * Created when the write is queued and reused on every retry, so the server
   * can recognise a replay (Phase 2 idempotency).
   */
  val idempotencyKey: String,
  val state: State,
  val attempts: Int,
  val nextAttemptAtMillis: Long,
  val lastError: String?,
) {
  enum class State { PENDING, FAILED }
}

interface OutboxStore {
  /** All items in FIFO order. */
  suspend fun all(): List<OutboxItem>

  /** Stores the item and returns it with its assigned sequence number. */
  suspend fun insert(item: OutboxItem): OutboxItem
  suspend fun update(item: OutboxItem)
  suspend fun delete(id: String)
  suspend fun deleteAll()
}

interface OutboxTransport {
  /** Throws [ApiError] on failure. */
  suspend fun send(item: OutboxItem)
}

/**
 * Sends queued writes in order once the network allows (native apps spec §3).
 *
 * Rules: strictly FIFO. A transient failure stops the drain (later writes must
 * not overtake an earlier one) and schedules a retry with exponential backoff.
 * A permanent failure parks the item as failed for the user to retry or
 * discard, and the drain moves on.
 */
class SyncEngine(
  private val store: OutboxStore,
  private val transport: OutboxTransport,
  private val clock: () -> Long = System::currentTimeMillis,
) {
  data class Summary(val sent: Int = 0, val failed: Int = 0, val stopped: Boolean = false)
  data class Status(val pending: Int = 0, val failed: Int = 0)

  private val drainLock = Mutex()

  suspend fun enqueue(method: String, path: String, body: String, drain: Boolean = true) {
    val now = clock()
    store.insert(
      OutboxItem(
        id = UUID.randomUUID().toString(), seq = 0, createdAtMillis = now,
        method = method, path = path, body = body,
        idempotencyKey = UUID.randomUUID().toString(),
        state = OutboxItem.State.PENDING, attempts = 0, nextAttemptAtMillis = now, lastError = null,
      )
    )
    if (drain) drain()
  }

  suspend fun drain(): Summary {
    // One drain at a time; a second caller returns at once with nothing done.
    if (!drainLock.tryLock()) return Summary()
    try {
      var sent = 0
      var failed = 0
      var stopped = false
      for (original in store.all()) {
        if (original.state != OutboxItem.State.PENDING) continue
        val now = clock()
        if (original.nextAttemptAtMillis > now) {
          stopped = true
          break
        }
        try {
          transport.send(original)
          store.delete(original.id)
          sent++
        } catch (e: Exception) {
          val error = e as? ApiError ?: ApiError.Server(0, null)
          val withMessage = original.copy(lastError = error.userMessage)
          if (isTransient(error)) {
            val attempts = original.attempts + 1
            var waitSeconds = backoffSeconds(attempts)
            if (error is ApiError.RateLimited && error.retryAfter != null) {
              waitSeconds = error.retryAfter.toDouble()
            }
            store.update(
              withMessage.copy(
                attempts = attempts,
                nextAttemptAtMillis = now + (waitSeconds * 1000).toLong(),
              )
            )
            stopped = true
            break
          } else {
            store.update(withMessage.copy(state = OutboxItem.State.FAILED))
            failed++
          }
        }
      }
      return Summary(sent, failed, stopped)
    } finally {
      drainLock.unlock()
    }
  }

  suspend fun retry(id: String) {
    val item = store.all().firstOrNull { it.id == id } ?: return
    store.update(
      item.copy(
        state = OutboxItem.State.PENDING, attempts = 0,
        nextAttemptAtMillis = clock(), lastError = null,
      )
    )
  }

  suspend fun discard(id: String) = store.delete(id)

  suspend fun status(): Status {
    val items = store.all()
    return Status(
      pending = items.count { it.state == OutboxItem.State.PENDING },
      failed = items.count { it.state == OutboxItem.State.FAILED },
    )
  }

  suspend fun failedItems(): List<OutboxItem> =
    store.all().filter { it.state == OutboxItem.State.FAILED }

  /** Account changed or signed out: nothing queued may leak to another user. */
  suspend fun wipe() = store.deleteAll()

  companion object {
    /** Seconds before retry number `attempts`: 2, 4, 8 … capped at 5 minutes. */
    fun backoffSeconds(attempts: Int): Double = min(2.0.pow(min(attempts, 20)), 300.0)

    /** Worth retrying later, as opposed to a request the server will never accept. */
    fun isTransient(error: ApiError): Boolean = when (error) {
      ApiError.Offline, ApiError.Unauthorized, ApiError.LaunchGate,
      is ApiError.RateLimited, ApiError.NotConfigured, ApiError.NotModified -> true
      is ApiError.Server -> error.status == 0 || error.status == 408 || error.status >= 500
      ApiError.ProRequired, ApiError.Decoding -> false
    }
  }
}

/** Test and preview store. */
class InMemoryOutboxStore : OutboxStore {
  private val items = mutableListOf<OutboxItem>()
  private var nextSeq = 1

  override suspend fun all(): List<OutboxItem> = items.sortedBy { it.seq }

  override suspend fun insert(item: OutboxItem): OutboxItem {
    val stored = item.copy(seq = nextSeq++)
    items.add(stored)
    return stored
  }

  override suspend fun update(item: OutboxItem) {
    val i = items.indexOfFirst { it.id == item.id }
    if (i >= 0) items[i] = item
  }

  override suspend fun delete(id: String) {
    items.removeAll { it.id == id }
  }

  override suspend fun deleteAll() = items.clear()
}
