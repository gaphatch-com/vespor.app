import XCTest
@testable import Vespor

final class AccountTests: XCTestCase {
  private func decode<T: Decodable>(_ type: T.Type, _ json: String) throws -> T {
    try APIClient.decoder.decode(T.self, from: Data(json.utf8))
  }

  /// Shape copied from the local server (2026-10-02), trimmed.
  func testDecodesMeWithProfileAndStorage() throws {
    let me = try decode(UserMe.self, #"{"id":"u","clerkId":"c","email":"dev@vespor.local","name":"Arsheya","avatarUrl":null,"mode":"STUDENT","plan":"FREE","streak":0,"storageUsed":536870912,"createdAt":"2026-10-01T06:08:05.505Z","studentProfile":{"id":"p","stream":"ENGINEERING","branch":"Computer Engineering","year":2}}"#)
    XCTAssertEqual(me.name, "Arsheya")
    XCTAssertFalse(me.isPro)
    XCTAssertEqual(me.studentProfile?.stream, .engineering)
    XCTAssertEqual(me.storageFraction, 0.5)
    XCTAssertEqual(me.storageText, "512 MB of 1 GB")
  }

  func testAProfileWithNoStreamYetDecodes() throws {
    let me = try decode(UserMe.self, #"{"email":"a@b.c","name":null,"plan":"PRO","storageUsed":0,"studentProfile":{"stream":null,"branch":null,"year":null}}"#)
    XCTAssertTrue(me.isPro)
    XCTAssertNil(me.studentProfile?.stream)
    XCTAssertEqual(me.storageText, "0 KB of 10 GB", "zero is a number, not a word")
  }

  func testDecodesPrefsAndWritesOnlyAcceptedFields() throws {
    let prefs = try decode(NotificationPrefs.self, #"{"id":"x","userId":"u","digestEnabled":true,"digestTime":"07:00","emailEnabled":false,"pushEnabled":true,"attendanceAlerts":true,"taskReminders":true,"reminderLeadMinutes":60,"lastSentOn":null}"#)
    let body = try XCTUnwrap(JSONSerialization.jsonObject(with: JSONEncoder().encode(prefs.write)) as? [String: Any])
    XCTAssertEqual(Set(body.keys), ["digestEnabled", "digestTime", "emailEnabled", "pushEnabled", "attendanceAlerts", "taskReminders", "reminderLeadMinutes"])
  }

  func testLeadLabelsReadNaturally() {
    XCTAssertEqual(NotificationPrefs.leadLabel(15), "15 minutes before")
    XCTAssertEqual(NotificationPrefs.leadLabel(60), "1 hour before")
    XCTAssertEqual(NotificationPrefs.leadLabel(120), "2 hours before")
    XCTAssertEqual(NotificationPrefs.leadLabel(1440), "A day before")
  }

  func testDeletionNeedsTheExactWord() {
    XCTAssertTrue(AccountDeletion.isConfirmed("DELETE"))
    XCTAssertTrue(AccountDeletion.isConfirmed(" DELETE "))
    XCTAssertFalse(AccountDeletion.isConfirmed("delete"))
    XCTAssertFalse(AccountDeletion.isConfirmed(""))
  }
}
