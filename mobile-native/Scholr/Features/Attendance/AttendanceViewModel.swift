import SwiftUI
import Observation

@MainActor
@Observable
final class AttendanceViewModel {
  let subject: Subject
  var state: LoadState<AttendanceResponse> = .loading
  var marking = false
  var actionError: String?

  init(subject: Subject) { self.subject = subject }

  struct MarkBody: Encodable {
    var subjectId: String
    var status: String
    var date: String
  }

  var response: AttendanceResponse? {
    if case let .loaded(value) = state { return value }
    return nil
  }

  var bunk: BunkResult? {
    guard let response else { return nil }
    return BunkCalculator.from(records: response.records, threshold: response.threshold)
  }

  func load() async {
    // Fast path: skip the spinner if we already have cached data.
    if case .loaded = state { /* refresh silently */ }
    else { state = .loading }
    do {
      let value: AttendanceResponse = try await APIClient.shared.get(
        "/api/attendance", query: ["subjectId": subject.id]
      )
      state = .loaded(value)
    } catch {
      if case .loaded = state { return } // keep stale data
      state = .failed(error.localizedDescription)
    }
  }

  func mark(_ status: AttendanceStatus, on date: Date = Date()) async {
    marking = true
    actionError = nil
    do {
      let body = MarkBody(subjectId: subject.id, status: status.rawValue, date: Fmt.ymdString(date))
      let _: AttendanceRecord = try await APIClient.shared.post("/api/attendance", body: body)
      await load()
    } catch {
      actionError = error.localizedDescription
    }
    marking = false
  }
}
