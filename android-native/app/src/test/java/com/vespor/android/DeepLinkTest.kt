package com.vespor.android

import com.vespor.android.domain.AppTab
import com.vespor.android.domain.DeepLink
import com.vespor.android.domain.LinkRouter
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class DeepLinkTest {
  @Test fun parsesKnownRoutes() {
    assertEquals(DeepLink.Today, DeepLink.parse("vespor://today"))
    assertEquals(DeepLink.Plan, DeepLink.parse("vespor://plan"))
    assertEquals(DeepLink.Subject("abc123"), DeepLink.parse("vespor://subject/abc123"))
    assertEquals(DeepLink.Task("t1"), DeepLink.parse("vespor://task/t1"))
  }

  @Test fun rejectsUnknownOrForeignLinks() {
    assertNull(DeepLink.parse("vespor://nope"))
    assertNull(DeepLink.parse("vespor://subject/"))
    assertNull(DeepLink.parse("https://vespor.app/today"))
  }

  @Test fun mapsToTabs() {
    assertEquals(AppTab.TODAY, DeepLink.Today.tab)
    assertEquals(AppTab.PLAN, DeepLink.Plan.tab)
    assertEquals(AppTab.SUBJECTS, DeepLink.Subject("x").tab)
    assertEquals(AppTab.TODAY, DeepLink.Task("x").tab)
  }

  @Test fun payloadLinksAreReadFromLinkOrAWebUrl() {
    assertEquals(DeepLink.Task("t9"), DeepLink.fromPayload(mapOf("link" to "vespor://task/t9")))
    assertEquals(DeepLink.Subject("s2"), DeepLink.fromPayload(mapOf("url" to "/subjects/s2")))
    assertEquals(DeepLink.Today, DeepLink.fromPayload(mapOf("url" to "/digest")))
    assertNull(DeepLink.fromPayload(emptyMap()))
  }

  @Test fun aLinkTappedBeforeTheHandlerExistsIsDeliveredOnceItDoes() {
    val router = LinkRouter()
    router.deliver(DeepLink.Subject("s1"))
    val opened = mutableListOf<DeepLink>()
    router.setHandler { opened.add(it) }
    assertEquals(listOf<DeepLink>(DeepLink.Subject("s1")), opened)
    router.setHandler { opened.add(it) }
    assertEquals("delivered once, not again on rewiring", 1, opened.size)
  }

  @Test fun aLinkAfterTheHandlerExistsGoesStraightThrough() {
    val router = LinkRouter()
    val opened = mutableListOf<DeepLink>()
    router.setHandler { opened.add(it) }
    router.deliver(DeepLink.Plan)
    assertEquals(listOf<DeepLink>(DeepLink.Plan), opened)
  }
}
