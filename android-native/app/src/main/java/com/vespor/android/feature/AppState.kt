package com.vespor.android.feature

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import com.vespor.android.core.ApiClient
import com.vespor.android.core.CurrentUser
import com.vespor.android.core.Subject

/**
 * Loads and caches the signed-in user's profile for screens that need it
 * (dashboard greeting, settings). Mirrors mobile-native's SessionStore.
 */
class SessionStore {
  var user by mutableStateOf<CurrentUser?>(null)
    private set
  var loadFailed by mutableStateOf(false)
    private set

  suspend fun loadIfNeeded() {
    if (user == null) reload()
  }

  suspend fun reload() {
    try {
      user = ApiClient.get<CurrentUser>("/api/user/me")
      loadFailed = false
    } catch (_: Exception) {
      loadFailed = true
    }
  }
}

val LocalSession = staticCompositionLocalOf<SessionStore> {
  error("SessionStore not provided")
}

/**
 * In-memory cache of loaded subjects so detail screens (opened by id from the
 * nav graph) can render a subject's name/colour/credits without re-fetching the
 * whole list. Populated whenever a subject list loads.
 */
object SubjectCache {
  private val map = LinkedHashMap<String, Subject>()

  fun put(subjects: List<Subject>) {
    subjects.forEach { map[it.id] = it }
  }

  fun get(id: String): Subject? = map[id]
}
