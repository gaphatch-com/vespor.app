package com.vespor.android

import com.vespor.android.domain.Attendance
import com.vespor.android.domain.Attendance.State
import com.vespor.android.domain.AttendanceCounting
import com.vespor.android.domain.AttendanceCounting.Mark
import com.vespor.android.domain.AttendanceCounting.SessionStatus
import com.vespor.android.domain.BunkWhatIf
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** Same vectors as the server's lib/attendance tests and ios-native AttendanceTests. */
class AttendanceTest {
  @Test fun safeSubjectHasClassesToSpare() {
    val s = Attendance.summarize(attended = 9, total = 10, requiredPct = 75.0)
    assertEquals(State.SAFE, s.state)
    assertEquals(2, s.canBunk)
    assertEquals(90.0, s.percentage)
    assertEquals("2 classes to spare", Attendance.marginSentence(s))
  }

  @Test fun criticalSubjectGivesRecoveryCount() {
    val s = Attendance.summarize(6, 10, 75.0)
    assertEquals(State.CRITICAL, s.state)
    assertEquals(6, s.mustAttend)
    assertEquals("Below requirement — attend 6 in a row to recover", Attendance.marginSentence(s))
  }

  @Test fun cautionBandIsFivePointsAboveTheRequirement() {
    assertEquals(State.CAUTION, Attendance.summarize(79, 100, 75.0).state)
    assertEquals(State.SAFE, Attendance.summarize(80, 100, 75.0).state)
    assertEquals(State.CAUTION, Attendance.summarize(75, 100, 75.0).state)
  }

  @Test fun nothingCountedIsUnknownNotZero() {
    val s = Attendance.summarize(0, 0, 75.0)
    assertNull(s.percentage)
    assertEquals(State.NEUTRAL, s.state)
    assertEquals("Requirement 75% — nothing counted yet", Attendance.marginSentence(s))
  }

  @Test fun noRequirement() {
    val s = Attendance.summarize(3, 4, null)
    assertEquals(State.NEUTRAL, s.state)
    assertEquals("No attendance requirement set", Attendance.marginSentence(s))
  }

  @Test fun oneClassSpareIsSingular() {
    // 6 of 7 at 75%: 6 / 0.75 - 7 = 1 class to spare.
    val s = Attendance.summarize(6, 7, 75.0)
    assertEquals("1 class to spare", Attendance.marginSentence(s))
  }

  @Test fun zeroToSpareWarns() {
    val s = Attendance.summarize(3, 4, 75.0)
    assertEquals("0 classes to spare — next absence drops you below", Attendance.marginSentence(s))
  }

  @Test fun fullRequirementCannotBeRecovered() {
    val s = Attendance.summarize(9, 10, 100.0)
    assertNull(s.mustAttend)
    assertEquals("Below requirement", Attendance.marginSentence(s))
  }

  @Test fun unknownWireStateReadsAsNeutral() {
    assertEquals(State.NEUTRAL, State.fromWire("brand-new"))
    assertEquals(State.NEUTRAL, State.fromWire(null))
    assertEquals(State.CAUTION, State.fromWire("caution"))
  }

  @Test fun roundsPercentageToTwoPlaces() {
    assertEquals(69.23, Attendance.summarize(9, 13, 75.0).percentage)
  }
}

class AttendanceCountingTest {
  private fun s(mark: Mark?, status: SessionStatus = SessionStatus.HELD) = mark to status

  @Test fun countsPerTheServerRules() {
    val c = AttendanceCounting.count(
      listOf(
        s(Mark.PRESENT), s(Mark.LATE), s(Mark.EXCUSED), s(Mark.ABSENT),
        s(null), // unmarked: unknown, never an absence
        s(Mark.PRESENT, SessionStatus.CANCELLED), // the class did not happen
      )
    )
    assertEquals(3, c.attended)
    assertEquals(4, c.total)
  }

  @Test fun addsCarriedOverCounts() {
    val c = AttendanceCounting.count(listOf(s(Mark.PRESENT)), carriedAttended = 8, carriedTotal = 10)
    assertEquals(9, c.attended)
    assertEquals(11, c.total)
  }

  @Test fun recountsASubjectAfterALocalMark() {
    val c = AttendanceCounting.count(listOf(s(Mark.PRESENT), s(Mark.ABSENT)))
    val summary = Attendance.summarize(c.attended, c.total, 75.0)
    assertEquals(50.0, summary.percentage)
    assertEquals(State.CRITICAL, summary.state)
    assertEquals(
      "Below requirement — attend 2 in a row to recover",
      Attendance.marginSentence(summary),
    )
  }
}

class BunkWhatIfTest {
  @Test fun projectsSkippingMoreClasses() {
    // 9 of 10 at 75%.
    assertEquals(State.SAFE, BunkWhatIf.project(9, 10, 75.0, 0).state)
    val two = BunkWhatIf.project(9, 10, 75.0, 2)
    assertEquals(75.0, two.percentage)
    assertEquals(State.CAUTION, two.state)
    val three = BunkWhatIf.project(9, 10, 75.0, 3)
    assertEquals(State.CRITICAL, three.state)
    assertEquals(
      "Skip 3 more and you're at 69.23%, below your requirement.",
      BunkWhatIf.sentence(3, three),
    )
    assertEquals(
      "Skip 2 more and you're at 75%, right on the edge.",
      BunkWhatIf.sentence(2, two),
    )
    assertEquals(
      "Skip 1 more and you're at 81.82%, still safe.",
      BunkWhatIf.sentence(1, BunkWhatIf.project(9, 10, 75.0, 1)),
    )
  }

  @Test fun percentTextFormats() {
    assertEquals("—", BunkWhatIf.percentText(null))
    assertEquals("75%", BunkWhatIf.percentText(75.0))
    assertEquals("69.23%", BunkWhatIf.percentText(69.23))
  }

  @Test fun negativeSkipsAreIgnored() {
    assertEquals(90.0, BunkWhatIf.project(9, 10, 75.0, -4).percentage)
  }
}
