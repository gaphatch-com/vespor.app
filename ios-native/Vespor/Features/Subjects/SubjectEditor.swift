import SwiftUI

/// Add a subject, or change its name, code, attendance rule and the classes
/// from before the student joined. Sent directly, not queued: the server may
/// refuse (the Free plan has a subject limit), and the student should see why.
struct SubjectEditor: View {
  /// nil for a new subject.
  let subject: SubjectAttendance?
  let onSaved: () async -> Void

  @Environment(AppModel.self) private var app
  @Environment(\.dismiss) private var dismiss
  @State private var name: String
  @State private var code: String
  @State private var hasRule: Bool
  @State private var required: Double
  @State private var attended: String
  @State private var held: String
  @State private var saving = false
  @State private var error: String?
  /// Set once a new subject exists, so a retry after a partial failure
  /// finishes that one instead of creating a second.
  @State private var createdId: String?

  init(subject: SubjectAttendance?, onSaved: @escaping () async -> Void) {
    self.subject = subject
    self.onSaved = onSaved
    _name = State(initialValue: subject?.subjectName ?? "")
    _code = State(initialValue: subject?.subjectCode ?? "")
    _hasRule = State(initialValue: subject?.threshold != nil)
    _required = State(initialValue: subject?.threshold ?? 75)
    let carried = (subject?.carriedTotal ?? 0) > 0
    _attended = State(initialValue: carried ? String(subject?.carriedAttended ?? 0) : "")
    _held = State(initialValue: carried ? String(subject?.carriedTotal ?? 0) : "")
  }

  private var earlier: EarlierClasses { EarlierClasses(attended: attended, held: held) }
  private var valid: Bool { !name.trimmed.isEmpty && earlier.isValid }

  var body: some View {
    NavigationStack {
      Form {
        Group {
          Section {
            TextField("Name, for example Data Structures", text: $name)
            TextField("Code (optional)", text: $code)
              .textInputAutocapitalization(.characters)
              .autocorrectionDisabled()
          }
          if let subject {
            Section {
              // The server can set a rule but not remove one.
              if subject.threshold == nil { Toggle("Attendance rule", isOn: $hasRule.animation()) }
              if hasRule {
                Stepper("Minimum \(BunkWhatIf.percentText(required))", value: $required, in: 5...100, step: 5)
              }
            }
          }
          Section {
            LabeledContent("Classes held") {
              TextField("0", text: $held).keyboardType(.numberPad).multilineTextAlignment(.trailing)
            }
            LabeledContent("You attended") {
              TextField("0", text: $attended).keyboardType(.numberPad).multilineTextAlignment(.trailing)
            }
            if !earlier.isValid {
              Text("Attended can't be more than held, up to 1000 classes.")
                .vesporFont(.caption).foregroundStyle(VesporColor.critical)
            }
          } header: {
            Text("Before you joined Vespor")
          } footer: {
            Text("Started mid-semester? Add the classes so far and your percentage will match your college's.")
          }
          if let error {
            Section { Text(error).vesporFont(.callout).foregroundStyle(VesporColor.critical) }
          } else if !app.isOnline {
            Section { Text("Saving a subject needs a connection.").vesporFont(.callout).foregroundStyle(VesporColor.inkMuted) }
          }
        }
        .listRowBackground(VesporColor.surface)
      }
      .scrollContentBackground(.hidden)
      .background(VesporColor.bg)
      .navigationTitle(subject == nil ? "New subject" : "Edit subject")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() }.disabled(saving) }
        ToolbarItem(placement: .confirmationAction) {
          if saving {
            ProgressView()
          } else {
            Button(subject == nil ? "Add" : "Save") { Task { await save() } }
              .disabled(!valid || !app.isOnline)
          }
        }
      }
      .interactiveDismissDisabled(saving)
    }
  }

  private func save() async {
    saving = true
    error = nil
    defer { saving = false }
    do {
      let id = try await saveSubject()
      try await saveAttendance(id)
      await onSaved()
      app.remindersChanged()
      dismiss()
    } catch {
      app.handle(error)
      self.error = (error as? APIError)?.userMessage ?? APIError.offline.userMessage
    }
  }

  private struct Saved: Decodable { let id: String }

  private func saveSubject() async throws -> String {
    struct Body: Encodable {
      let name: String
      let code: String?
      enum CodingKeys: String, CodingKey { case name, code }
      func encode(to encoder: Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(name, forKey: .name)
        try c.encode(code, forKey: .code) // null clears it
      }
    }
    let body = Body(name: name.trimmed, code: code.trimmed.nilIfEmpty)
    if let id = subject?.id ?? createdId {
      let saved: Saved = try await app.api.send("PUT", "api/subjects/\(id)", body: body)
      return saved.id
    }
    let saved: Saved = try await app.api.send("POST", "api/subjects", body: body)
    createdId = saved.id
    return saved.id
  }

  private func saveAttendance(_ id: String) async throws {
    struct Body: Encodable {
      let subjectId: String
      let minThreshold: Double?
      let manualAttendedAdjust: Int?
      let manualTotalAdjust: Int?
    }
    struct Ok: Decodable {}
    let rule = subject != nil && hasRule && required != subject?.threshold ? required : nil
    let carriedChanged = earlier.attendedCount != (subject?.carriedAttended ?? 0)
      || earlier.heldCount != (subject?.carriedTotal ?? 0)
    guard rule != nil || carriedChanged else { return }
    let _: Ok = try await app.api.send("POST", "api/attendance/settings", body: Body(
      subjectId: id, minThreshold: rule,
      manualAttendedAdjust: carriedChanged ? earlier.attendedCount : nil,
      manualTotalAdjust: carriedChanged ? earlier.heldCount : nil
    ))
  }
}

/// The two "before you joined" fields; empty means none.
struct EarlierClasses: Equatable {
  let attended: String
  let held: String

  private static func count(_ text: String) -> Int? {
    let t = text.trimmed
    return t.isEmpty ? 0 : Int(t)
  }

  var attendedCount: Int { Self.count(attended) ?? 0 }
  var heldCount: Int { Self.count(held) ?? 0 }

  var isValid: Bool {
    guard let a = Self.count(attended), let h = Self.count(held) else { return false }
    return a >= 0 && a <= h && h <= 1000
  }
}
