package com.vespor.android.domain

enum class AppTab { TODAY, PLAN, SUBJECTS, STUDY, ME }

/**
 * `vespor://` links used by push notifications and widgets
 * (docs/api/v1-contract.md): today, plan, subject/{id}, task/{id}.
 */
sealed class DeepLink {
  data object Today : DeepLink()
  data object Plan : DeepLink()
  data class Subject(val id: String) : DeepLink()
  data class Task(val id: String) : DeepLink()

  val tab: AppTab
    get() = when (this) {
      Today, is Task -> AppTab.TODAY
      Plan -> AppTab.PLAN
      is Subject -> AppTab.SUBJECTS
    }

  companion object {
    private const val SCHEME = "vespor://"

    /** Parses a `vespor://` URL; null for anything else. Plain string work so it runs on the JVM. */
    fun parse(url: String): DeepLink? {
      if (!url.startsWith(SCHEME, ignoreCase = true)) return null
      val rest = url.substring(SCHEME.length).substringBefore('?').substringBefore('#')
      val parts = rest.split('/').filter { it.isNotEmpty() }
      val host = parts.firstOrNull()?.lowercase() ?: return null
      val id = parts.getOrNull(1)
      return when (host) {
        "today" -> Today
        "plan" -> Plan
        "subject" -> id?.let { Subject(it) }
        "task" -> id?.let { Task(it) }
        else -> null
      }
    }

    /**
     * A website path, for pushes written with web URLs (/subjects/{id},
     * /tasks/{id}, /plan). Anything else opens Today.
     */
    fun fromWebPath(path: String): DeepLink {
      val parts = path.split('/').filter { it.isNotEmpty() }
      val id = parts.getOrNull(1)
      return when (parts.firstOrNull()) {
        "plan" -> Plan
        "subjects" -> id?.let { Subject(it) } ?: Today
        "tasks" -> id?.let { Task(it) } ?: Today
        else -> Today
      }
    }

    /**
     * Push payloads carry `link` (a vespor:// URL); a push written for the web
     * may carry only `url`, a site path. Null when neither is present.
     */
    fun fromPayload(data: Map<String, String?>): DeepLink? {
      data["link"]?.let { raw -> parse(raw)?.let { return it } }
      val path = data["url"] ?: return null
      return fromWebPath(path)
    }
  }
}

/**
 * A notification tapped while the app was closed arrives before the app has
 * wired its handler; the link must wait, not vanish.
 */
class LinkRouter {
  private var pending: DeepLink? = null
  private var handler: ((DeepLink) -> Unit)? = null

  fun setHandler(open: ((DeepLink) -> Unit)?) {
    handler = open
    val link = pending
    if (open != null && link != null) {
      pending = null
      open(link)
    }
  }

  fun deliver(link: DeepLink) {
    val open = handler
    if (open != null) open(link) else pending = link
  }
}
