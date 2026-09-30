import XCTest
@testable import Vespor

/// Same vectors as the server's lib/attendance tests, so the two
/// implementations cannot drift apart silently.
final class AttendanceTests: XCTestCase {
  func testSafeSubjectHasClassesToSpare() {
    let s = Attendance.summarize(attended: 9, total: 10, requiredPct: 75)
    XCTAssertEqual(s.state, .safe)
    XCTAssertEqual(s.canBunk, 2)
    XCTAssertEqual(s.percentage, 90)
    XCTAssertEqual(Attendance.marginSentence(s), "2 classes to spare")
  }

  func testCriticalSubjectGivesRecoveryCount() {
    let s = Attendance.summarize(attended: 6, total: 10, requiredPct: 75)
    XCTAssertEqual(s.state, .critical)
    XCTAssertEqual(s.mustAttend, 6)
    XCTAssertEqual(
      Attendance.marginSentence(s),
      "Below requirement — attend 6 in a row to recover"
    )
  }

  func testCautionBandIsFivePointsAboveTheRequirement() {
    XCTAssertEqual(Attendance.summarize(attended: 79, total: 100, requiredPct: 75).state, .caution)
    XCTAssertEqual(Attendance.summarize(attended: 80, total: 100, requiredPct: 75).state, .safe)
    XCTAssertEqual(Attendance.summarize(attended: 75, total: 100, requiredPct: 75).state, .caution)
  }

  func testNothingCountedIsUnknownNotZero() {
    let s = Attendance.summarize(attended: 0, total: 0, requiredPct: 75)
    XCTAssertNil(s.percentage)
    XCTAssertEqual(s.state, .neutral)
    XCTAssertEqual(Attendance.marginSentence(s), "Requirement 75% — nothing counted yet")
  }

  func testNoRequirement() {
    let s = Attendance.summarize(attended: 3, total: 4, requiredPct: nil)
    XCTAssertEqual(s.state, .neutral)
    XCTAssertEqual(Attendance.marginSentence(s), "No attendance requirement set")
  }

  func testOneClassSpareIsSingular() {
    // 6 of 7 at 75%: 6 / 0.75 - 7 = 1 class to spare.
    let s = Attendance.summarize(attended: 6, total: 7, requiredPct: 75)
    XCTAssertEqual(Attendance.marginSentence(s), "1 class to spare")
  }

  func testZeroToSpareWarns() {
    let s = Attendance.summarize(attended: 3, total: 4, requiredPct: 75)
    XCTAssertEqual(
      Attendance.marginSentence(s),
      "0 classes to spare — next absence drops you below"
    )
  }

  func testFullRequirementCannotBeRecovered() {
    let s = Attendance.summarize(attended: 9, total: 10, requiredPct: 100)
    XCTAssertNil(s.mustAttend)
    XCTAssertEqual(Attendance.marginSentence(s), "Below requirement")
  }
}
