import SwiftUI

/// Marks & GPA — reads the server-computed columns from /api/marks (the
/// published-result rule: GPA reads `creditsSnapshot`, never live arithmetic).
/// Local MarksCalculator is used only for optimistic recalculation while
/// typing marks into an assessment.
struct MarksView: View {
  @State private var rows: [MarksRow] = []
  @State private var cgpa: Double?
  @State private var gradedCredits: Double?
  @State private var loading = true
  @State private var errorMessage: String?

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(spacing: 14) {
          // CGPA hero.
          VesporCard {
            HStack(spacing: 16) {
              VStack(alignment: .leading, spacing: 2) {
                Text("CGPA")
                  .font(.vesporLabelMono())
                  .foregroundStyle(Color.vesporMutedForeground)
                Text(cgpa.map { String(format: "%.2f", $0) } ?? "—")
                  .font(.display(34, .heavy))
                  .foregroundStyle(Color.vesporPrimary)
              }
              Spacer()
              VStack(alignment: .trailing, spacing: 2) {
                Text("GRADED CREDITS")
                  .font(.vesporLabelMono(9))
                  .foregroundStyle(Color.vesporMutedForeground)
                Text(gradedCredits.map { String(format: "%.1f", $0) } ?? "—")
                  .font(.display(20, .bold))
                  .foregroundStyle(Color.vesporForeground)
              }
            }
          }

          if let errorMessage {
            ErrorBanner(message: errorMessage) {
              Task { await load() }
            }
          }

          ForEach(rows) { row in
            NavigationLink {
              MarksSubjectView(row: row)
            } label: {
              MarksRowCard(row: row)
            }
            .buttonStyle(.plain)
          }
        }
        .padding(16)
      }
      .vesporBackground()
      .navigationTitle("Marks")
      .refreshable { await load() }
    }
    .task { await load() }
  }

  private func load() async {
    loading = true
    defer { loading = false }
    do {
      let response: MarksResponse = try await APIClient.shared.get("api/marks")
      rows = response.subjects
      cgpa = response.cgpa
      gradedCredits = response.gradedCredits
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Row card

struct MarksRowCard: View {
  let row: MarksRow

  var body: some View {
    VStack(alignment: .leading, spacing: 8) {
      HStack {
        RoundedRectangle(cornerRadius: 3, style: .continuous)
          .fill(Color.subjectColor(row.subject.color ?? "subject-1"))
          .frame(width: 8, height: 20)
        Text(row.subject.name)
          .font(.vesporHeadline)
          .foregroundStyle(Color.vesporForeground)
        Spacer()
        if let total = row.totalMarks, let max = row.totalMax {
          Text("\(format(total))/\(format(max))")
            .font(.display(16, .bold))
            .foregroundStyle(percentColor(row.totalPercent))
        } else {
          Text("In progress")
            .font(.vesporLabelMono(10))
            .foregroundStyle(Color.vesporMutedForeground)
        }
      }
      if row.splitEnabled {
        HStack(spacing: 12) {
          columnLabel("Internal", marks: row.internalColumn.marks, max: row.internalColumn.max)
          columnLabel("External", marks: row.externalColumn.marks, max: row.externalColumn.max)
          Spacer()
        }
      } else if let pct = row.basisPercent {
        Text("\(String(format: "%.1f", pct))% overall")
          .font(.vesporCaption)
          .foregroundStyle(percentColor(pct))
      }
      if let result = row.result, let grade = result.gradeLetter {
        HStack {
          Text("Published grade: \(grade)")
            .font(.vesporLabelMono(10))
            .foregroundStyle(Color.vesporTertiary)
          if let value = result.gradeValue {
            Text(String(format: "· %.1f pts", value))
              .font(.vesporLabelMono(10))
              .foregroundStyle(Color.vesporMutedForeground)
          }
        }
      }
    }
    .padding(14)
    .frame(maxWidth: .infinity, alignment: .leading)
    .background(Color.vesporCard)
    .clipShape(RoundedRectangle(cornerRadius: Metric.radius, style: .continuous))
    .overlay(
      RoundedRectangle(cornerRadius: Metric.radius, style: .continuous)
        .stroke(Color.vesporBorder, lineWidth: 1)
    )
  }

  private func columnLabel(_ name: String, marks: Double?, max: Double?) -> some View {
    VStack(alignment: .leading, spacing: 1) {
      Text(name.uppercased())
        .font(.vesporLabelMono(9))
        .foregroundStyle(Color.vesporMutedForeground)
      Text(marks.map { format($0) } ?? "—")
        .font(.mono(14, .semibold))
        .foregroundStyle(Color.vesporForeground)
        + Text(max.map { "/\(format($0))" } ?? "")
        .font(.mono(11))
        .foregroundStyle(Color.vesporMutedForeground)
    }
  }

  private func format(_ v: Double) -> String {
    v.truncatingRemainder(dividingBy: 1) == 0 ? String(Int(v)) : String(format: "%.1f", v)
  }

  private func percentColor(_ pct: Double?) -> Color {
    guard let pct else { return .vesporMutedForeground }
    if pct < 40 { return .vesporCritical }
    if pct < 60 { return .vesporCaution }
    return .vesporTertiary
  }
}

// MARK: - Subject detail (assessments)

struct MarksSubjectView: View {
  let row: MarksRow
  @State private var assessments: [Assessment] = []
  @State private var showAdd = false
  @State private var errorMessage: String?

  var body: some View {
    ScrollView {
      VStack(spacing: 14) {
        MarksRowCard(row: row)

        VesporCard {
          VStack(alignment: .leading, spacing: 8) {
            HStack {
              Text("Assessments")
                .font(.vesporHeadline)
                .foregroundStyle(Color.vesporForeground)
              Spacer()
              Button {
                showAdd = true
              } label: {
                Image(systemName: "plus.circle.fill")
                  .foregroundStyle(Color.vesporPrimary)
              }
              .buttonStyle(.plain)
            }
            if assessments.isEmpty {
              Text("No assessments yet. Add quizzes, tests, labs…")
                .font(.vesporCaption)
                .foregroundStyle(Color.vesporMutedForeground)
            } else {
              ForEach(assessments) { a in
                HStack {
                  VStack(alignment: .leading, spacing: 2) {
                    Text(a.title)
                      .font(.vesporBody)
                      .foregroundStyle(Color.vesporForeground)
                    Text(a.category)
                      .font(.vesporLabelMono(9))
                      .foregroundStyle(Color.vesporMutedForeground)
                  }
                  Spacer()
                  if let marks = a.marksObtained {
                    Text("\(format(marks))/\(format(a.maxMarks))")
                      .font(.mono(14, .semibold))
                      .foregroundStyle(Color.vesporForeground)
                  } else {
                    Text("—/\(format(a.maxMarks))")
                      .font(.mono(14))
                      .foregroundStyle(Color.vesporMutedForeground)
                  }
                }
                .padding(.vertical, 2)
              }
            }
          }
        }

        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            Task { await load() }
          }
        }
      }
      .padding(16)
    }
    .vesporBackground()
    .navigationTitle(row.subject.name)
    .navigationBarTitleDisplayMode(.inline)
    .sheet(isPresented: $showAdd) {
      AddAssessmentSheet(subject: row.subject) {
        Task { await load() }
      }
    }
    .task { await load() }
  }

  private func load() async {
    do {
      let response: MarksResponse = try await APIClient.shared.get("api/marks")
      assessments = response.subjects.first { $0.subject.id == row.subject.id }?.assessments ?? []
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }

  private func format(_ v: Double) -> String {
    v.truncatingRemainder(dividingBy: 1) == 0 ? String(Int(v)) : String(format: "%.1f", v)
  }
}

// MARK: - Add assessment

private struct AddAssessmentSheet: View {
  let subject: MarksSubject
  let onSaved: () -> Void
  @Environment(\.dismiss) private var dismiss
  @State private var title = ""
  @State private var type = "QUIZ"
  @State private var category = "INTERNAL"
  @State private var maxMarks = "25"
  @State private var marksObtained = ""
  @State private var errorMessage: String?
  @State private var saving = false

  private let types = ["ASSIGNMENT", "QUIZ", "TEST", "MIDTERM", "FINAL_EXAM", "LAB", "PROJECT", "PRESENTATION"]

  var body: some View {
    NavigationStack {
      Form {
        Section("Assessment") {
          TextField("Title", text: $title)
          Picker("Type", selection: $type) {
            ForEach(types, id: \.self) { Text($0.replacingOccurrences(of: "_", with: " ").capitalized).tag($0) }
          }
          Picker("Category", selection: $category) {
            Text("Internal").tag("INTERNAL")
            Text("External").tag("EXTERNAL")
          }
          TextField("Max marks", text: $maxMarks)
            .keyboardType(.decimalPad)
          TextField("Marks obtained (blank = not yet)", text: $marksObtained)
            .keyboardType(.decimalPad)
        }
        if let errorMessage {
          Text(errorMessage)
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporDestructive)
        }
      }
      .navigationTitle("New assessment")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") { Task { await save() } }
            .disabled(title.trimmingCharacters(in: .whitespaces).isEmpty || saving)
        }
      }
    }
  }

  private func save() async {
    saving = true
    defer { saving = false }
    do {
      let _: Assessment = try await APIClient.shared.post(
        "api/assessments",
        body: AssessmentCreate(
          subjectId: subject.id,
          title: title.trimmingCharacters(in: .whitespaces),
          type: type,
          category: category,
          maxMarks: Double(maxMarks) ?? 0,
          marksObtained: marksObtained.isEmpty ? nil : Double(marksObtained),
          syllabus: nil,
          when: nil
        )
      )
      onSaved()
      dismiss()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
