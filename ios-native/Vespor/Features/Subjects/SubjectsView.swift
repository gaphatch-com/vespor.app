import SwiftUI

/// Subject list — grid of colored cards, tap through to detail (attendance /
/// marks / notes / files live there). Create is capped by the server at 5 for
/// FREE (403 PLAN_LIMIT) — mirror the cap in the UI with upsell copy.
struct SubjectsView: View {
  @State private var subjects: [Subject] = []
  @State private var plan: String = "FREE"
  @State private var loading = true
  @State private var errorMessage: String?
  @State private var showingCreate = false

  var body: some View {
    NavigationStack {
      ScrollView {
        LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
          ForEach(subjects) { subject in
            NavigationLink {
              SubjectDetailView(subjectId: subject.id, subjectName: subject.name)
            } label: {
              VStack(alignment: .leading, spacing: 6) {
                HStack {
                  RoundedRectangle(cornerRadius: 4, style: .continuous)
                    .fill(Color.subjectColor(subject.color ?? "subject-1"))
                    .frame(width: 10, height: 28)
                  Spacer()
                  if let code = subject.code {
                    Text(code)
                      .font(.vesporLabelMono(10))
                      .foregroundStyle(Color.vesporMutedForeground)
                  }
                }
                Text(subject.name)
                  .font(.vesporHeadline)
                  .foregroundStyle(Color.vesporForeground)
                  .lineLimit(2, reservesSpace: true)
                if let credits = subject.creditHours {
                  Text("\(Int(credits)) credits")
                    .font(.vesporLabelMono(10))
                    .foregroundStyle(Color.vesporMutedForeground)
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
            .buttonStyle(.plain)
          }
        }
        .padding(16)

        if let errorMessage {
          ErrorBanner(message: errorMessage) {
            Task { await load() }
          }
          .padding(.horizontal, 16)
        }
      }
      .vesporBackground()
      .navigationTitle("Subjects")
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          Button {
            showingCreate = true
          } label: {
            Image(systemName: "plus")
          }
          .tint(.vesporPrimary)
          .disabled(subjects.count >= maxSubjects)
        }
      }
      .sheet(isPresented: $showingCreate) {
        CreateSubjectSheet { created in
          subjects.insert(created, at: 0)
        }
      }
      .refreshable { await load() }
    }
    .task { await load() }
  }

  private var maxSubjects: Int { plan == "PRO" ? 30 : 5 }

  private func load() async {
    loading = true
    defer { loading = false }
    do {
      async let subs: [Subject] = APIClient.shared.get("api/subjects")
      async let me: UserMe = APIClient.shared.get("api/user/me")
      (subjects, plan) = try await (subs, me.plan)
      errorMessage = nil
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}

// MARK: - Create sheet

private struct CreateSubjectSheet: View {
  let onCreated: (Subject) -> Void
  @Environment(\.dismiss) private var dismiss
  @State private var name = ""
  @State private var code = ""
  @State private var credits = ""
  @State private var colorKey = "subject-1"
  @State private var errorMessage: String?
  @State private var saving = false

  private let colorKeys = ["subject-1", "subject-2", "subject-3", "subject-4", "subject-5", "subject-6"]

  var body: some View {
    NavigationStack {
      Form {
        Section("Subject") {
          TextField("Name", text: $name)
          TextField("Code (optional)", text: $code)
          TextField("Credit hours (optional)", text: $credits)
            .keyboardType(.decimalPad)
        }
        Section("Color") {
          HStack(spacing: 12) {
            ForEach(colorKeys, id: \.self) { key in
              Circle()
                .fill(Color.subjectColor(key))
                .frame(width: 28, height: 28)
                .overlay(
                  Circle().stroke(Color.vesporPrimary, lineWidth: colorKey == key ? 3 : 0)
                )
                .onTapGesture { colorKey = key }
            }
          }
          .padding(.vertical, 4)
        }
        if let errorMessage {
          Text(errorMessage)
            .font(.vesporCaption)
            .foregroundStyle(Color.vesporDestructive)
        }
      }
      .navigationTitle("New subject")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Add") { Task { await save() } }
            .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty || saving)
        }
      }
    }
  }

  private func save() async {
    saving = true
    defer { saving = false }
    do {
      let created: Subject = try await APIClient.shared.post(
        "api/subjects",
        body: SubjectCreate(
          name: name.trimmingCharacters(in: .whitespaces),
          code: code.isEmpty ? nil : code,
          color: colorKey,
          creditHours: Double(credits)
        )
      )
      onCreated(created)
      dismiss()
    } catch {
      errorMessage = (error as? APIError)?.errorDescription ?? error.localizedDescription
    }
  }
}
