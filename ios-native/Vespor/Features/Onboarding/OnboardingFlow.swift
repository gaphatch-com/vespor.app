import SwiftUI

struct GradeScaleSummary: Decodable, Identifiable, Equatable {
  let id: String
  let key: String
  let name: String
  let regionHint: String?
}

/// Saves the draft after every change, per account, so a killed app resumes.
enum OnboardingDraftStore {
  private static func key(_ account: String) -> String { "vespor.onboarding.draft.\(account)" }

  static func load(account: String) -> OnboardingDraft {
    guard let data = UserDefaults.standard.data(forKey: key(account)),
          let draft = try? JSONDecoder().decode(OnboardingDraft.self, from: data)
    else { return OnboardingDraft() }
    return draft
  }

  static func save(_ draft: OnboardingDraft, account: String) {
    if let data = try? JSONEncoder().encode(draft) {
      UserDefaults.standard.set(data, forKey: key(account))
    }
  }

  static func clear(account: String) {
    UserDefaults.standard.removeObject(forKey: key(account))
  }
}

/// Eight short steps that set up a working semester in one request
/// (POST /api/onboarding/complete).
struct OnboardingFlow: View {
  let account: String
  let onFinish: () -> Void

  @Environment(AppModel.self) private var app
  @State private var draft: OnboardingDraft
  @State private var scales: [GradeScaleSummary] = []
  @State private var scalesFailed = false
  @State private var submitting = false
  @State private var error: APIError?

  init(account: String, onFinish: @escaping () -> Void) {
    self.account = account
    self.onFinish = onFinish
    _draft = State(initialValue: OnboardingDraftStore.load(account: account))
  }

  private var steps: [OnboardingDraft.Step] { OnboardingDraft.Step.allCases }
  private var index: Int { steps.firstIndex(of: draft.step) ?? 0 }

  var body: some View {
    VStack(spacing: 0) {
      if draft.step != .welcome { progressHeader }
      ScrollView {
        VStack(alignment: .leading, spacing: VesporSpace.xl) {
          stepContent
        }
        .padding(VesporSpace.gutter)
        .frame(maxWidth: .infinity, alignment: .leading)
      }
      .scrollDismissesKeyboard(.interactively)
      footer
    }
    .background(VesporColor.bg.ignoresSafeArea())
    .onChange(of: draft) { _, new in OnboardingDraftStore.save(new, account: account) }
    .task { await loadScales() }
  }

  // MARK: Chrome

  private var progressHeader: some View {
    VStack(alignment: .leading, spacing: VesporSpace.sm) {
      HStack {
        Button {
          withAnimation { draft.step = steps[max(index - 1, 0)] }
        } label: {
          Image(systemName: "chevron.left").font(.title3).frame(width: 44, height: 44)
        }
        .foregroundStyle(VesporColor.ink)
        .accessibilityLabel("Back")
        Spacer()
        Text("Step \(index) of \(steps.count - 1)")
          .vesporFont(.callout)
          .foregroundStyle(VesporColor.inkMuted)
      }
      // One segment per step: how many are left is seen, not worked out.
      HStack(spacing: VesporSpace.xs) {
        ForEach(1..<steps.count, id: \.self) { step in
          Capsule().fill(step < index ? VesporColor.ink : step == index ? VesporColor.accent : VesporColor.raised)
            .frame(height: 5)
        }
      }
      .accessibilityHidden(true)
    }
    .padding(.horizontal, VesporSpace.gutter)
    .padding(.top, VesporSpace.sm)
  }

  private var footer: some View {
    VStack(spacing: VesporSpace.sm) {
      if let error {
        Banner(tone: error == .offline ? .warning : .danger, message: error.userMessage)
      }
      switch draft.step {
      case .welcome:
        PillButton(title: "Let's go", fullWidth: true) { advance() }
      case .review:
        PillButton(title: "Finish setup", isLoading: submitting, fullWidth: true) {
          Task { await submit() }
        }
        .disabled(!draft.isValid(.review))
      case .timetable:
        PillButton(title: draft.slots.isEmpty ? "Skip for now" : "Continue", fullWidth: true) { advance() }
          .disabled(!draft.isValid(.timetable))
      default:
        PillButton(title: "Continue", fullWidth: true) { advance() }
          .disabled(!draft.isValid(draft.step))
      }
    }
    .padding(VesporSpace.gutter)
    .background(VesporColor.bg)
  }

  private func advance() {
    error = nil
    withAnimation { draft.step = steps[min(index + 1, steps.count - 1)] }
  }

  // MARK: Steps

  @ViewBuilder private var stepContent: some View {
    switch draft.step {
    case .welcome: welcome
    case .stream: streamStep
    case .college: collegeStep
    case .grading: gradingStep
    case .term: termStep
    case .subjects: subjectsStep
    case .timetable: timetableStep
    case .review: reviewStep
    }
  }

  private func title(_ text: String, _ detail: String) -> some View {
    VStack(alignment: .leading, spacing: VesporSpace.sm) {
      Text(text).vesporFont(.number).foregroundStyle(VesporColor.ink).accessibilityAddTraits(.isHeader)
      Text(detail).vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
    }
  }

  private var welcome: some View {
    VStack(alignment: .leading, spacing: VesporSpace.xxl) {
      Text("Set up your semester")
        .font(.system(.largeTitle, weight: .bold))
        .foregroundStyle(VesporColor.ink)
        .accessibilityAddTraits(.isHeader)
        .padding(.top, VesporSpace.xxxl)
      Text("Four things, once. Vespor does the counting after that.")
        .vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      VStack(alignment: .leading, spacing: VesporSpace.lg) {
        NavRow(title: "Your college", systemImage: "building.columns", detail: "And its attendance rule", chevron: false)
        NavRow(title: "This semester", systemImage: "calendar", detail: "When it starts and ends", chevron: false)
        NavRow(title: "Your subjects", systemImage: "books.vertical", detail: "Just the names", chevron: false)
        NavRow(title: "Your timetable", systemImage: "clock", detail: "You can leave this for later", chevron: false)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }

  private var streamStep: some View {
    VStack(alignment: .leading, spacing: VesporSpace.md) {
      title("What are you studying?", "This tunes your study tools and the community library.")
      ForEach(OnboardingDraft.Stream.offered, id: \.self) { stream in
        ChoiceCard(
          title: stream.title, systemImage: stream.icon, isSelected: draft.stream == stream
        ) { draft.stream = stream }
      }
    }
  }

  private var collegeStep: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      title("Where do you study?", "Type your college the way you'd say it.")
      VesporTextField(label: "College", text: $draft.college, placeholder: "e.g. NIT Trichy")
      VesporTextField(label: "Branch or course (optional)", text: $draft.branch, placeholder: "e.g. Computer Science")
      VStack(alignment: .leading, spacing: VesporSpace.xs) {
        Text("Year").vesporFont(.callout, weight: .bold).foregroundStyle(VesporColor.ink)
        Picker("Year", selection: $draft.year) {
          Text("Not set").tag(Int?.none)
          ForEach(1...6, id: \.self) { Text("Year \($0)").tag(Int?.some($0)) }
        }
        .pickerStyle(.menu)
        .tint(VesporColor.ink)
      }
    }
  }

  private var gradingStep: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      title("How are you graded?", "Used for your GPA. You can change it later.")
      if scales.isEmpty, scalesFailed {
        Banner(
          tone: .warning, message: "Couldn't load the grading scales. You can continue without one.",
          actionTitle: "Try again"
        ) { Task { await loadScales() } }
      } else if scales.isEmpty {
        LoadingView(label: "Loading grading scales")
      }
      ForEach(scales) { scale in
        ChoiceCard(
          title: scale.name, isSelected: draft.gradeScaleId == scale.id
        ) { draft.gradeScaleId = scale.id }
      }
      Divider().overlay(VesporColor.line)
      Toggle(isOn: $draft.hasAttendanceRule) {
        Text("My college has an attendance rule").vesporFont(.body, weight: .bold)
          .foregroundStyle(VesporColor.ink)
      }
      if draft.hasAttendanceRule {
        Stepper(value: $draft.minAttendancePct, in: 50...100, step: 5) {
          Text("Minimum \(Int(draft.minAttendancePct))%").vesporFont(.body).foregroundStyle(VesporColor.ink)
        }
      }
    }
  }

  private var termStep: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      title("Which semester is this?", "We'll track attendance and marks inside these dates.")
      Stepper(value: $draft.termNumber, in: 1...20) {
        Text("Semester \(draft.termNumber)").vesporFont(.heading).foregroundStyle(VesporColor.ink)
      }
      DatePicker("Starts", selection: $draft.termStart, displayedComponents: .date)
        .vesporFont(.body)
        .onChange(of: draft.termStart) { _, start in
          // Keep the end after the start, or Continue greys out unexplained.
          if draft.termEnd <= start {
            draft.termEnd = Calendar.current.date(byAdding: .day, value: 120, to: start) ?? start
          }
        }
      DatePicker("Ends", selection: $draft.termEnd, in: (Calendar.current.date(byAdding: .day, value: 1, to: draft.termStart) ?? draft.termStart)..., displayedComponents: .date)
        .vesporFont(.body)
    }
    .tint(VesporColor.ink)
  }

  private var subjectsStep: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      title("Add your subjects", "Just the names for now. Codes are optional.")
      ForEach($draft.subjects) { $subject in
        HStack(alignment: .bottom, spacing: VesporSpace.sm) {
          VesporTextField(label: "Subject", text: $subject.name, placeholder: "e.g. Data Structures")
          Button {
            draft.subjects.removeAll { $0.id == subject.id }
            draft.slots.removeAll { $0.subjectID == subject.id }
          } label: {
            Image(systemName: "minus.circle.fill").font(.title2).frame(width: 44, height: 50)
          }
          .foregroundStyle(VesporColor.critical)
          .accessibilityLabel("Remove \(subject.name.isEmpty ? "subject" : subject.name)")
        }
      }
      PillButton(title: "Add a subject", systemImage: "plus", style: .secondary) {
        draft.subjects.append(.init(name: ""))
      }
      .disabled(draft.subjects.count >= OnboardingDraft.maxSubjects)
    }
    .onAppear { if draft.subjects.isEmpty { draft.subjects.append(.init(name: "")) } }
  }

  private var timetableStep: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      title("When are your classes?", "Add each weekly class. You can skip this and do it later.")
      ForEach(draft.subjects.filter { !$0.name.trimmed.isEmpty }) { subject in
        Card {
          VStack(alignment: .leading, spacing: VesporSpace.md) {
            Text(subject.name.trimmed).vesporFont(.heading).foregroundStyle(VesporColor.ink)
            ForEach($draft.slots.filter { $0.wrappedValue.subjectID == subject.id }) { $slot in
              SlotEditor(slot: $slot) {
                draft.slots.removeAll { $0.id == slot.id }
              }
            }
            PillButton(title: "Add a class", systemImage: "plus", style: .ghost) {
              draft.slots.append(.init(subjectID: subject.id, day: .mon, start: "09:00", end: "10:00"))
            }
            .disabled(draft.slots.count >= OnboardingDraft.maxSlots)
          }
        }
      }
    }
  }

  private var reviewStep: some View {
    VStack(alignment: .leading, spacing: VesporSpace.lg) {
      title("Looks good?", "You can change any of this later.")
      Group {
        VStack(alignment: .leading, spacing: VesporSpace.lg) {
          reviewRow("College", draft.college.trimmed)
          reviewRow("Semester", "Semester \(draft.termNumber)")
          reviewRow(
            "Attendance rule",
            draft.hasAttendanceRule ? "\(Int(draft.minAttendancePct))% minimum" : "None"
          )
          reviewRow("Subjects", "\(draft.subjects.filter { !$0.name.trimmed.isEmpty }.count)")
          reviewRow("Weekly classes", "\(draft.slots.count)")
        }
      }
    }
  }

  private func reviewRow(_ label: String, _ value: String) -> some View {
    HStack {
      Text(label).vesporFont(.body).foregroundStyle(VesporColor.inkMuted)
      Spacer()
      Text(value).vesporFont(.body, weight: .bold).foregroundStyle(VesporColor.ink)
    }
    .accessibilityElement(children: .combine)
  }

  // MARK: Actions

  private func loadScales() async {
    guard scales.isEmpty else { return }
    scalesFailed = false
    if let list: [GradeScaleSummary] = try? await app.api.get("api/grade-scales") {
      scales = list
      if draft.gradeScaleId == nil {
        draft.gradeScaleId = (list.first { $0.key == "10-point" } ?? list.first)?.id
      }
    } else {
      scalesFailed = true
    }
  }

  private func submit() async {
    submitting = true
    error = nil
    defer { submitting = false }
    struct Ok: Decodable { let ok: Bool? }
    do {
      let _: Ok = try await app.api.send("POST", "api/onboarding/complete", body: draft.makeRequest())
      OnboardingDraftStore.clear(account: account)
      onFinish()
    } catch {
      app.handle(error)
      self.error = error as? APIError ?? .server(status: 0, message: nil)
    }
  }
}

/// One weekly class: day, start, end, room.
private struct SlotEditor: View {
  @Binding var slot: OnboardingDraft.SlotDraft
  let onRemove: () -> Void

  var body: some View {
    VStack(alignment: .leading, spacing: VesporSpace.sm) {
      HStack {
        Picker("Day", selection: $slot.day) {
          ForEach(OnboardingDraft.Weekday.allCases, id: \.self) { Text($0.title).tag($0) }
        }
        .pickerStyle(.menu)
        Spacer()
        Button(action: onRemove) {
          Image(systemName: "trash").frame(width: 44, height: 44)
        }
        .foregroundStyle(VesporColor.critical)
        .accessibilityLabel("Remove class")
      }
      DatePicker("Starts", selection: time($slot.start), displayedComponents: .hourAndMinute)
      DatePicker("Ends", selection: time($slot.end), displayedComponents: .hourAndMinute)
      VesporTextField(label: "Room (optional)", text: $slot.room, placeholder: "e.g. B204", capitalization: .characters)
      if slot.start >= slot.end {
        Text("The class has to end after it starts.")
          .vesporFont(.callout)
          .foregroundStyle(VesporColor.critical)
      }
    }
    .vesporFont(.body)
    .tint(VesporColor.ink)
    .padding(.vertical, VesporSpace.xs)
  }

  /// Bridges an "HH:MM" string to a DatePicker.
  private func time(_ text: Binding<String>) -> Binding<Date> {
    Binding(
      get: {
        let parts = text.wrappedValue.split(separator: ":").compactMap { Int($0) }
        return Calendar.current.date(
          bySettingHour: parts.first ?? 9, minute: parts.last ?? 0, second: 0, of: .now
        ) ?? .now
      },
      set: { date in
        let c = Calendar.current.dateComponents([.hour, .minute], from: date)
        text.wrappedValue = String(format: "%02d:%02d", c.hour ?? 0, c.minute ?? 0)
      }
    )
  }
}

extension OnboardingDraft.Stream {
  var title: String {
    switch self {
    case .engineering: return "Engineering"
    case .medical: return "Medical"
    case .commerce: return "Commerce"
    case .other: return "Something else"
    }
  }

  var icon: String {
    switch self {
    case .engineering: return "gearshape.2"
    case .medical: return "stethoscope"
    case .commerce: return "chart.line.uptrend.xyaxis"
    case .other: return "ellipsis.circle"
    }
  }
}

extension OnboardingDraft.Weekday {
  var title: String {
    switch self {
    case .mon: return "Monday"
    case .tue: return "Tuesday"
    case .wed: return "Wednesday"
    case .thu: return "Thursday"
    case .fri: return "Friday"
    case .sat: return "Saturday"
    case .sun: return "Sunday"
    }
  }
}
