import Observation
import SwiftUI

/// Minimal profile fields the Today header needs.
struct MeSummary: Decodable {
  let name: String?
  let plan: String?
}

@MainActor
@Observable
final class TodayModel {
  enum Phase: Equatable {
    case loading
    case loaded(WidgetToday)
    case failed(APIError)
  }

  static let path = "api/widget/today"

  private(set) var phase: Phase = .loading
  private(set) var firstName: String?
  /// Showing cached data because the network is unreachable.
  private(set) var showingCachedOffline = false
  /// Tasks checked off on this screen (applied before the server confirms).
  private(set) var completed: Set<String> = []
  private var etag: String?

  func load(using app: AppModel) async {
    // Cache first: the screen is never blank if we have ever loaded it.
    if case .loading = phase, let cached = await app.cache.get(Self.path),
       let today = try? APIClient.decoder.decode(WidgetToday.self, from: cached.data) {
      etag = cached.etag
      phase = .loaded(today)
    }

    do {
      async let me: MeSummary? = try? app.api.get("api/user/me")
      switch try await app.api.getConditionalRaw(Self.path, etag: etag) {
      case let .fresh(data, newTag):
        let today = try APIClient.decoder.decode(WidgetToday.self, from: data)
        etag = newTag
        phase = .loaded(today)
        await app.cache.put(Self.path, data: data, etag: newTag)
      case .notModified:
        break
      }
      showingCachedOffline = false
      if let name = await me?.name?.split(separator: " ").first { firstName = String(name) }
    } catch {
      app.handle(error)
      let apiError = error as? APIError ?? .decoding
      if case .loaded = phase {
        showingCachedOffline = apiError == .offline
        return
      }
      phase = .failed(apiError)
    }
  }

  func toggle(_ task: WidgetToday.TaskItem, using app: AppModel) async {
    let done = !completed.contains(task.id)
    if done { completed.insert(task.id) } else { completed.remove(task.id) }
    struct Body: Encodable { let completed: Bool }
    await app.enqueue(method: "PUT", path: "api/tasks/\(task.id)", body: Body(completed: done))
  }
}

struct TodayView: View {
  @Environment(AppModel.self) private var app
  @State private var model = TodayModel()

  var body: some View {
    NavigationStack {
      ScrollView {
        VStack(alignment: .leading, spacing: VesporSpace.xxl) {
          header
          if model.showingCachedOffline {
            Banner(tone: .warning, message: "You're offline. This is your last update, and changes will sync when you're back.")
          }
          content
        }
        .padding(.horizontal, VesporSpace.gutter)
        .padding(.bottom, VesporSpace.xxl)
      }
      .background(VesporColor.bg)
      .refreshable { await model.load(using: app) }
      .task { await model.load(using: app) }
      .toolbar(.hidden, for: .navigationBar)
    }
  }

  private var header: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xs) {
      Text(Date.now.formatted(.dateTime.weekday(.wide).day().month(.wide)))
        .vesporFont(.callout)
        .foregroundStyle(VesporColor.inkMuted)
      Text(greeting)
        .vesporFont(.display)
        .foregroundStyle(VesporColor.ink)
        .accessibilityAddTraits(.isHeader)
    }
    .padding(.top, VesporSpace.lg)
  }

  private var greeting: String {
    let hour = Calendar.current.component(.hour, from: .now)
    let part = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening"
    if let name = model.firstName { return "\(part), \(name)" }
    return part
  }

  @ViewBuilder private var content: some View {
    switch model.phase {
    case .loading:
      LoadingView(label: "Getting your day ready")
    case let .failed(error):
      Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage, actionTitle: "Try again") {
        Task { await model.load(using: app) }
      }
    case let .loaded(today):
      if today.isEmpty {
        Card {
          EmptyState(
            pose: .celebrating,
            title: "Nothing on today",
            message: "No classes and nothing due today. Your timetable and tasks show up here as they come."
          )
        }
      } else {
        loaded(today)
      }
    }
  }

  @ViewBuilder private func loaded(_ today: WidgetToday) -> some View {
    if !today.classes.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Classes", trailing: "\(today.classes.count) today")
        ForEach(today.classes) { item in
          ClassRow(
            startTime: item.startTime,
            endTime: item.endTime,
            subject: item.subject,
            room: item.room,
            isNext: item.id == today.nextClass?.id
          )
        }
      }
    }

    if !today.margins.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Attendance")
        Card {
          VStack(alignment: .leading, spacing: VesporSpace.md) {
            ForEach(today.margins) { margin in
              MarginRow(subject: margin.subject, sentence: margin.sentence, state: margin.state)
            }
          }
        }
      }
    }

    if !today.tasks.isEmpty {
      VStack(alignment: .leading, spacing: VesporSpace.md) {
        SectionHeader(title: "Due soon")
        Card {
          VStack(alignment: .leading, spacing: VesporSpace.sm) {
            ForEach(today.tasks) { task in
              TaskRow(
                title: task.title,
                detail: dueText(task),
                isOverdue: task.overdue && !model.completed.contains(task.id),
                isDone: model.completed.contains(task.id)
              ) {
                Task { await model.toggle(task, using: app) }
              }
            }
          }
        }
      }
    }
  }

  private func dueText(_ task: WidgetToday.TaskItem) -> String {
    let time = task.dueAt.formatted(date: .omitted, time: .shortened)
    if task.overdue { return "Was due \(task.dueAt.formatted(.relative(presentation: .named)))" }
    if Calendar.current.isDateInToday(task.dueAt) { return "Due today, \(time)" }
    return "Due \(task.dueAt.formatted(.dateTime.weekday(.abbreviated))), \(time)"
  }
}
