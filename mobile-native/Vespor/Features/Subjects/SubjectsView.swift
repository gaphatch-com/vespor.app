import SwiftUI

struct SubjectsView: View {
  @Environment(DataStore.self) private var store
  @State private var showingCreate = false

  var body: some View {
    NavigationStack {
      Group {
        switch store.subjectsState {
        case .loading:
          ProgressView().tint(.vesporPrimary)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
        case let .failed(message):
          ErrorStateView(message: message) { Task { await store.refreshSubjects() } }
        case let .loaded(subjects):
          if subjects.isEmpty {
            EmptyStateView(
              systemImage: "books.vertical",
              title: "No subjects yet",
              message: "Add your first subject to start tracking notes, tasks and attendance.",
              actionLabel: "Add subject"
            ) { showingCreate = true }
          } else {
            list(subjects)
          }
        }
      }
      .vesporBackground()
      .navigationTitle("Subjects")
      .toolbar {
        ToolbarItem(placement: .topBarTrailing) {
          Button { showingCreate = true } label: { Image(systemName: "plus") }
        }
      }
      .sheet(isPresented: $showingCreate) {
        SubjectEditorView { name, code, credits, color in
          try await store.createSubject(name: name, code: code, creditHours: credits, color: color)
        }
      }
      .task { await store.refreshSubjects() }
      .refreshable { await store.refreshSubjects() }
    }
  }

  private func list(_ subjects: [Subject]) -> some View {
    ScrollView {
      LazyVStack(spacing: Metric.gap) {
        ForEach(subjects) { subject in
          NavigationLink(value: subject) {
            SubjectRow(subject: subject)
          }
          .buttonStyle(.plain)
        }
      }
      .padding(16)
    }
    .navigationDestination(for: Subject.self) { SubjectDetailView(subject: $0) }
  }
}

struct SubjectRow: View {
  let subject: Subject

  var body: some View {
    VesporCard {
      HStack(spacing: 14) {
        RoundedRectangle(cornerRadius: Metric.radiusSmall, style: .continuous)
          .fill(subject.accent.opacity(0.18))
          .frame(width: 46, height: 46)
          .overlay(
            Text(subject.initials)
              .font(.display(16, .heavy))
              .foregroundStyle(subject.accent)
          )
        VStack(alignment: .leading, spacing: 3) {
          Text(subject.name)
            .font(.vesporHeadline)
            .foregroundStyle(Color.vesporForeground)
          HStack(spacing: 8) {
            if let code = subject.code, !code.isEmpty {
              Text(code).font(.vesporCaption).foregroundStyle(Color.vesporMutedForeground)
            }
            if let credits = subject.creditHours {
              Text("\(credits) cr").font(.vesporCaption).foregroundStyle(Color.vesporMutedForeground)
            }
          }
        }
        Spacer()
        Image(systemName: "chevron.right")
          .font(.system(size: 13, weight: .semibold))
          .foregroundStyle(Color.vesporMutedForeground)
      }
    }
  }
}

/// Create-subject sheet. `onSave` performs the API call.
struct SubjectEditorView: View {
  var onSave: (_ name: String, _ code: String?, _ credits: Int?, _ color: String?) async throws -> Void

  @Environment(\.dismiss) private var dismiss
  static let palette = ["#3525CD", "#9D4300", "#005338", "#B5179E", "#2563EB", "#DC2626"]

  @State private var name = ""
  @State private var code = ""
  @State private var credits = ""
  @State private var color = SubjectEditorView.palette[0]
  @State private var saving = false
  @State private var error: String?

  var body: some View {
    NavigationStack {
      Form {
        Section("Subject") {
          TextField("Name (e.g. Data Structures)", text: $name)
          TextField("Code (optional, e.g. CS201)", text: $code)
            .textInputAutocapitalization(.characters)
          TextField("Credit hours (optional)", text: $credits)
            .keyboardType(.numberPad)
        }
        Section("Colour") {
          LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 6), spacing: 12) {
            ForEach(Self.palette, id: \.self) { hex in
              Circle()
                .fill(Color(hex: hex))
                .frame(width: 32, height: 32)
                .overlay(
                  Circle().stroke(Color.vesporForeground, lineWidth: color == hex ? 2 : 0)
                )
                .onTapGesture { color = hex }
            }
          }
          .padding(.vertical, 4)
        }
        if let error {
          Text(error).font(.vesporCaption).foregroundStyle(Color.vesporDestructive)
        }
      }
      .navigationTitle("New subject")
      .navigationBarTitleDisplayMode(.inline)
      .toolbar {
        ToolbarItem(placement: .cancellationAction) {
          Button("Cancel") { dismiss() }
        }
        ToolbarItem(placement: .confirmationAction) {
          Button("Save") { save() }
            .disabled(name.trimmingCharacters(in: .whitespaces).isEmpty || saving)
        }
      }
    }
  }

  private func save() {
    saving = true
    error = nil
    Task {
      do {
        try await onSave(
          name.trimmingCharacters(in: .whitespaces),
          code.trimmingCharacters(in: .whitespaces),
          Int(credits),
          color
        )
        dismiss()
      } catch {
        self.error = error.localizedDescription
        saving = false
      }
    }
  }
}
