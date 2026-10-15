package com.vespor.android

import com.vespor.android.domain.GradeEntry
import com.vespor.android.domain.GradeScale
import com.vespor.android.domain.Gpa
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class MarksTest {
  private val tenPoint = GradeScale(
    id = "sc1", key = "10-point", name = "10 point", maxValue = 10.0,
    entries = listOf(
      GradeEntry("O", 10.0, 90.0, 100.0, false, 0),
      GradeEntry("A+", 9.0, 80.0, 89.99, false, 1),
      GradeEntry("A", 8.0, 70.0, 79.99, false, 2),
      GradeEntry("F", 0.0, 0.0, 39.99, true, 9),
    ),
  )

  @Test fun gpaWeighsByFrozenCreditsAndSkipsUncounted() {
    assertEquals(
      8.57,
      Gpa.compute(
        listOf(
          Gpa.Input(4.0, 9.0, true),
          Gpa.Input(3.0, 8.0, true),
          Gpa.Input(2.0, 4.0, false),
          Gpa.Input(2.0, null, true),
        )
      )
    )
    assertNull(Gpa.compute(listOf(Gpa.Input(0.0, 9.0, true))))
    assertNull(Gpa.compute(emptyList()))
  }

  @Test fun suggestsTheHighestBandWhoseFloorIsReached() {
    assertEquals("A+", tenPoint.suggest(84.0)?.letter)
    assertEquals("O", tenPoint.suggest(90.0)?.letter)
    assertEquals("F", tenPoint.suggest(12.0)?.letter)
    assertNull(tenPoint.suggest(null))
  }

  @Test fun scaleWithoutPercentBandsSuggestsNothing() {
    val us = GradeScale(
      "sc2", "us-4", "US 4.0", 4.0,
      listOf(
        GradeEntry("A", 4.0, null, null, false, 0),
        GradeEntry("F", 0.0, null, null, true, 1),
      ),
    )
    assertNull(us.suggest(95.0))
  }
}
