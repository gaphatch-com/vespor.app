import SwiftUI
import Observation

@MainActor
@Observable
final class SubjectsViewModel {
  var state: LoadState<[Subject]> = .loading

  struct CreateBody: Encodable {
    var name: String
    var code: String?
    var creditHours: Int?
    var color: String?
  }

  func load() async {
    state = .loading
    do {
      let subjects: [Subject] = try await APIClient.shared.get("/api/subjects")
      state = .loaded(subjects)
    } catch {
      state = .failed(error.localizedDescription)
    }
  }

  @discardableResult
  func create(name: String, code: String?, creditHours: Int?, color: String?) async throws -> Subject {
    let body = CreateBody(
      name: name,
      code: code?.isEmpty == true ? nil : code,
      creditHours: creditHours,
      color: color
    )
    let created: Subject = try await APIClient.shared.post("/api/subjects", body: body)
    await load()
    return created
  }

  func delete(_ subject: Subject) async {
    do {
      try await APIClient.shared.delete("/api/subjects/\(subject.id)")
      await load()
    } catch {
      // Surface via reload; keep it simple.
      await load()
    }
  }
}
