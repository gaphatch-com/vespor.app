import XCTest
@testable import Vespor

final class OnboardingDraftTests: XCTestCase {
  private func day(_ s: String) -> Date {
    let f = DateFormatter()
    f.calendar = Calendar(identifier: .gregorian)
    f.timeZone = .current
    f.dateFormat = "yyyy-MM-dd"
    return f.date(from: s)!
  }

  private func filled() -> OnboardingDraft {
    var d = OnboardingDraft()
    d.stream = .engineering
    d.college = "  IIT Madras "
    d.branch = "CSE"
    d.year = 2
    d.gradeScaleId = "scale_10"
    d.hasAttendanceRule = true
    d.minAttendancePct = 75
    d.termNumber = 3
    d.termStart = day("2026-07-15")
    d.termEnd = day("2026-11-30")
    d.subjects = [
      .init(name: "Data Structures"),
      .init(name: "   "),
      .init(name: "DBMS", code: "CS301"),
    ]
    d.slots = [
      .init(subjectID: d.subjects[0].id, day: .mon, start: "09:00", end: "10:00", room: "B204"),
      .init(subjectID: d.subjects[2].id, day: .wed, start: "11:15", end: "12:15"),
    ]
    return d
  }

  func testBuildsTheServerBody() throws {
    let body = filled().makeRequest()
    let json = try JSONSerialization.jsonObject(
      with: APIClient.encoder.encode(body)
    ) as! [String: Any]

    XCTAssertEqual(json["mode"] as? String, "student")
    XCTAssertEqual(json["stream"] as? String, "ENGINEERING")
    XCTAssertEqual(json["universityName"] as? String, "IIT Madras")
    XCTAssertEqual(json["branch"] as? String, "CSE")
    XCTAssertEqual(json["year"] as? Int, 2)
    XCTAssertEqual(json["gradeScaleId"] as? String, "scale_10")
    XCTAssertEqual(json["minAttendancePct"] as? Double, 75)

    let term = json["term"] as! [String: Any]
    XCTAssertEqual(term["name"] as? String, "Semester 3")
    XCTAssertEqual(term["number"] as? Int, 3)
    XCTAssertEqual(term["labelType"] as? String, "semester")
    XCTAssertEqual(term["startDate"] as? String, "2026-07-15")
    XCTAssertEqual(term["endDate"] as? String, "2026-11-30")

    let subjects = json["subjects"] as! [[String: Any]]
    XCTAssertEqual(subjects.map { $0["name"] as? String }, ["Data Structures", "DBMS"])
    XCTAssertEqual(subjects[1]["code"] as? String, "CS301")

    let slots = json["slots"] as! [[String: Any]]
    XCTAssertEqual(slots.count, 2)
    XCTAssertEqual(slots[0]["subjectIndex"] as? Int, 0)
    XCTAssertEqual(slots[0]["day"] as? String, "MON")
    XCTAssertEqual(slots[0]["startTime"] as? String, "09:00")
    XCTAssertEqual(slots[0]["room"] as? String, "B204")
    XCTAssertEqual(slots[1]["subjectIndex"] as? Int, 1, "index remapped after the blank subject is dropped")
  }

  func testOnlySchemaKeysAreSent() throws {
    let json = try JSONSerialization.jsonObject(
      with: APIClient.encoder.encode(filled().makeRequest())
    ) as! [String: Any]
    let allowed: Set<String> = [
      "mode", "stream", "universityId", "universityName", "branch", "year", "batch",
      "gradeScaleId", "minAttendancePct", "term", "subjects", "slots",
    ]
    XCTAssertTrue(Set(json.keys).isSubset(of: allowed), "\(Set(json.keys).subtracting(allowed))")
  }

  func testNoAttendanceRuleSendsNull() throws {
    var d = filled()
    d.hasAttendanceRule = false
    let data = try APIClient.encoder.encode(d.makeRequest())
    let json = try JSONSerialization.jsonObject(with: data) as! [String: Any]
    XCTAssertTrue(json["minAttendancePct"] is NSNull)
  }

  func testSlotsForRemovedSubjectsAreDropped() {
    var d = filled()
    d.subjects.remove(at: 0)
    XCTAssertEqual(d.makeRequest().slots?.count, 1)
  }

  func testStepValidation() {
    var d = OnboardingDraft()
    XCTAssertTrue(d.isValid(.welcome))
    XCTAssertFalse(d.isValid(.stream))
    d.stream = .medical
    XCTAssertTrue(d.isValid(.stream))

    XCTAssertFalse(d.isValid(.college))
    d.college = "AIIMS"
    XCTAssertTrue(d.isValid(.college))

    XCTAssertFalse(d.isValid(.subjects))
    d.subjects = [.init(name: "   ")]
    XCTAssertFalse(d.isValid(.subjects))
    d.subjects = [.init(name: "Anatomy")]
    XCTAssertTrue(d.isValid(.subjects))

    d.termStart = day("2026-08-01")
    d.termEnd = day("2026-07-01")
    XCTAssertFalse(d.isValid(.term), "term ends before it starts")

    XCTAssertTrue(d.isValid(.timetable), "timetable is optional")
    d.slots = [.init(subjectID: d.subjects[0].id, day: .tue, start: "10:00", end: "09:00")]
    XCTAssertFalse(d.isValid(.timetable), "class ends before it starts")
  }

  func testDraftRoundTripsThroughCodable() throws {
    let d = filled()
    let copy = try JSONDecoder().decode(OnboardingDraft.self, from: JSONEncoder().encode(d))
    XCTAssertEqual(copy, d)
  }
}
